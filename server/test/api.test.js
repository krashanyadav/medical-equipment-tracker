// API tests. Chalane ke liye: npm test
// Database: test/fakeDb.js (asli MongoDB ki jagah). Logic, roles aur routes asli code se test hote hain.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const crypto = require("crypto");

process.env.JWT_SECRET = "test-secret";
process.env.JWT_EXPIRES_IN = "1d";

const { installFakeDb } = require("./fakeDb");
installFakeDb(path.join(__dirname, ".."));

const app = require("../src/app");
const calcStatus = require("../src/utils/calcStatus");

let server;
let base;

before(
  () =>
    new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        base = `http://127.0.0.1:${server.address().port}/api`;
        resolve();
      });
    })
);

after(() => new Promise((resolve) => server.close(resolve)));

async function call(method, url, { body, token } = {}) {
  const res = await fetch(base + url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, body: data };
}

const DAY = 864e5;
const todayISO = () => new Date().toISOString().slice(0, 10);
const daysBetween = (from, to) => Math.round((new Date(to) - new Date(from)) / DAY);
const randomId = () => crypto.randomBytes(12).toString("hex");

// Ek test se doosre test tak state
const S = {};

test("calcStatus: Active, Due Soon, Overdue, Out of Service", () => {
  const inDays = (n) => new Date(Date.now() + n * DAY);
  assert.equal(calcStatus(inDays(100), "Active"), "Active");
  assert.equal(calcStatus(inDays(10), "Active"), "Due Soon");
  assert.equal(calcStatus(inDays(-3), "Active"), "Overdue");
  assert.equal(calcStatus(inDays(100), "Out of Service"), "Out of Service");
  assert.equal(calcStatus(null, "Active"), "Active");
});

test("register: first user is admin, next users are technicians", async () => {
  const a = await call("POST", "/auth/register", {
    body: { name: "Admin User", email: "Admin@Hospital.com", password: "admin123" },
  });
  assert.equal(a.status, 201);
  assert.equal(a.body.user.role, "admin");
  assert.equal(a.body.user.email, "admin@hospital.com", "email lowercase hona chahiye");
  assert.equal(a.body.user.password, undefined, "password response me nahi aana chahiye");
  S.adminToken = a.body.token;
  S.adminId = a.body.user.id;

  const t = await call("POST", "/auth/register", {
    body: { name: "Tech User", email: "tech@hospital.com", password: "tech123" },
  });
  assert.equal(t.status, 201);
  assert.equal(t.body.user.role, "technician");
  S.techToken = t.body.token;
  S.techId = t.body.user.id;
});

test("register: validation and duplicate email", async () => {
  assert.equal((await call("POST", "/auth/register", { body: { name: "X", email: "x@x.com" } })).status, 400);
  assert.equal(
    (await call("POST", "/auth/register", { body: { name: "X", email: "y@x.com", password: "123" } })).status,
    400,
    "6 se chhota password nahi chalega"
  );
  const dup = await call("POST", "/auth/register", {
    body: { name: "Again", email: "TECH@hospital.com", password: "whatever" },
  });
  assert.equal(dup.status, 400);
  assert.match(dup.body.message, /already registered/);
});

test("login: wrong password is 401, correct works, email is case-insensitive", async () => {
  const wrong = await call("POST", "/auth/login", { body: { email: "admin@hospital.com", password: "nope" } });
  assert.equal(wrong.status, 401);

  const ok = await call("POST", "/auth/login", { body: { email: "Admin@Hospital.COM", password: "admin123" } });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.user.role, "admin");

  const tech = await call("POST", "/auth/login", { body: { email: "tech@hospital.com", password: "tech123" } });
  assert.equal(tech.status, 200);
  assert.equal(tech.body.user.role, "technician");
});

test("me: needs a valid token", async () => {
  assert.equal((await call("GET", "/auth/me")).status, 401);
  assert.equal((await call("GET", "/auth/me", { token: "garbage" })).status, 401);
  const me = await call("GET", "/auth/me", { token: S.adminToken });
  assert.equal(me.status, 200);
  assert.equal(me.body.email, "admin@hospital.com");
  assert.equal(me.body.password, undefined);
});

test("equipment: only admin can create, duplicates and missing fields rejected", async () => {
  const body = {
    assetId: "BME-001",
    name: "Ventilator",
    model: "V60",
    serialNo: "SN-1",
    department: "ICU",
    calibrationFrequencyDays: 365,
  };
  assert.equal((await call("POST", "/equipment", { body, token: S.techToken })).status, 403);

  const ok = await call("POST", "/equipment", { body, token: S.adminToken });
  assert.equal(ok.status, 201);
  assert.equal(ok.body.status, "Active");
  S.eq1 = ok.body._id;

  const dup = await call("POST", "/equipment", { body, token: S.adminToken });
  assert.equal(dup.status, 400);
  assert.match(dup.body.message, /already exists/);

  const bad = await call("POST", "/equipment", { body: { assetId: "BME-X" }, token: S.adminToken });
  assert.equal(bad.status, 400, "name aur department required hain");
});

test("equipment: device with past due date shows Overdue on read (no cron needed)", async () => {
  const eq2 = await call("POST", "/equipment", {
    body: { assetId: "BME-002", name: "ECG Machine", department: "Cardiology", calibrationFrequencyDays: 180 },
    token: S.adminToken,
  });
  assert.equal(eq2.status, 201);
  S.eq2 = eq2.body._id;

  const past = new Date(Date.now() - 5 * DAY).toISOString();
  const eq3 = await call("POST", "/equipment", {
    body: { assetId: "BME-003", name: "Infusion Pump", department: "Ward A", nextDueDate: past, status: "Active" },
    token: S.adminToken,
  });
  S.eq3 = eq3.body._id;

  const list = await call("GET", "/equipment?search=BME-003", { token: S.techToken });
  assert.equal(list.status, 200);
  assert.equal(list.body[0].status, "Overdue");
});

test("calibration: Pass sets next due = date + frequency and status Active", async () => {
  const today = todayISO();
  const add = await call("POST", "/calibrations", {
    body: { equipment: S.eq1, calibratedOn: today, performedBy: "Medi-Cal", certificateNo: "CERT-1", result: "Pass" },
    token: S.techToken,
  });
  assert.equal(add.status, 201, "technician bhi calibration add kar sakta hai");

  const detail = await call("GET", `/equipment/${S.eq1}`, { token: S.adminToken });
  assert.equal(detail.body.equipment.status, "Active");
  assert.equal(daysBetween(today, detail.body.equipment.nextDueDate), 365);
  assert.equal(detail.body.history.length, 1);
  assert.equal(detail.body.history[0].performedBy, "Medi-Cal");
});

test("calibration: Fail makes device Out of Service, later Pass brings it back", async () => {
  const today = todayISO();
  const fail = await call("POST", "/calibrations", {
    body: { equipment: S.eq2, calibratedOn: today, performedBy: "Medi-Cal", result: "Fail" },
    token: S.techToken,
  });
  assert.equal(fail.status, 201);
  let detail = await call("GET", `/equipment/${S.eq2}`, { token: S.adminToken });
  assert.equal(detail.body.equipment.status, "Out of Service");

  await call("POST", "/calibrations", {
    body: { equipment: S.eq2, calibratedOn: today, performedBy: "Medi-Cal", result: "Pass" },
    token: S.techToken,
  });
  detail = await call("GET", `/equipment/${S.eq2}`, { token: S.adminToken });
  assert.equal(detail.body.equipment.status, "Active");
  assert.equal(daysBetween(today, detail.body.equipment.nextDueDate), 180);
});

test("calibration: unknown device, bad id and missing fields", async () => {
  const base = { calibratedOn: todayISO(), performedBy: "Tester", result: "Pass" };
  assert.equal(
    (await call("POST", "/calibrations", { body: { ...base, equipment: randomId() }, token: S.techToken })).status,
    404
  );
  assert.equal(
    (await call("POST", "/calibrations", { body: { ...base, equipment: "abc" }, token: S.techToken })).status,
    400
  );
  assert.equal(
    (await call("POST", "/calibrations", {
      body: { equipment: S.eq1, calibratedOn: todayISO(), result: "Pass" },
      token: S.techToken,
    })).status,
    400,
    "performedBy required hai"
  );
});

test("calibration list shows every record with device details", async () => {
  const list = await call("GET", "/calibrations", { token: S.techToken });
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 3, "BME-001 Pass + BME-002 Fail + BME-002 Pass");
  const row = list.body.find((r) => r.equipment && r.equipment.assetId === "BME-001");
  assert.ok(row);
  assert.equal(row.equipment.department, "ICU");
});

test("edit: technician forbidden; admin can edit only allowed fields", async () => {
  assert.equal(
    (await call("PUT", `/equipment/${S.eq1}`, { body: { name: "Hacked" }, token: S.techToken })).status,
    403
  );

  const ok = await call("PUT", `/equipment/${S.eq1}`, {
    body: { name: "Ventilator Pro", model: "V61", _id: randomId(), status: "Active", createdAt: "2000-01-01" },
    token: S.adminToken,
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.name, "Ventilator Pro");
  assert.equal(ok.body.model, "V61");
  assert.equal(ok.body._id, S.eq1, "_id badalna nahi chahiye");
  assert.notEqual(new Date(ok.body.createdAt).getFullYear(), 2000, "createdAt badalna nahi chahiye");
  assert.equal(ok.body.status, "Active");
});

test("edit: out of service is kept on normal edits, cleared by status Active", async () => {
  const oos = await call("PUT", `/equipment/${S.eq1}`, { body: { status: "Out of Service" }, token: S.adminToken });
  assert.equal(oos.body.status, "Out of Service");

  const edited = await call("PUT", `/equipment/${S.eq1}`, { body: { model: "V62" }, token: S.adminToken });
  assert.equal(edited.body.status, "Out of Service", "sirf naam/model badalne se OOS nahi hatna chahiye");

  const back = await call("PUT", `/equipment/${S.eq1}`, { body: { status: "Active" }, token: S.adminToken });
  assert.equal(back.body.status, "Active");
});

test("edit: duplicate asset ID is rejected", async () => {
  const dup = await call("PUT", `/equipment/${S.eq2}`, { body: { assetId: "BME-001" }, token: S.adminToken });
  assert.equal(dup.status, 400);
  assert.match(dup.body.message, /already exists/);
});

test("delete: technician forbidden; admin removes device and its calibrations", async () => {
  assert.equal((await call("DELETE", `/equipment/${S.eq3}`, { token: S.techToken })).status, 403);
  assert.equal((await call("DELETE", `/equipment/${S.eq3}`, { token: S.adminToken })).status, 200);
  assert.equal((await call("GET", `/equipment/${S.eq3}`, { token: S.adminToken })).status, 404);

  assert.equal((await call("DELETE", `/equipment/${S.eq2}`, { token: S.adminToken })).status, 200);
  const list = await call("GET", "/calibrations", { token: S.adminToken });
  assert.equal(list.body.length, 1, "BME-002 ki dono calibrations bhi hat jani chahiye");
  assert.equal(list.body[0].equipment.assetId, "BME-001");
});

test("dashboard: counts and needs-attention list match the data", async () => {
  let stats = await call("GET", "/dashboard/stats", { token: S.adminToken });
  assert.equal(stats.status, 200);
  assert.equal(stats.body.total, 1);
  assert.equal(stats.body.active, 1);
  assert.equal(stats.body.dueSoon, 0);
  assert.equal(stats.body.overdue, 0);
  assert.equal(stats.body.outOfService, 0);
  assert.equal(stats.body.upcoming.length, 0);

  // 10 din baad due wala device add karo, to Due Soon dikhna chahiye
  const soon = new Date(Date.now() + 10 * DAY).toISOString();
  await call("POST", "/equipment", {
    body: { assetId: "BME-004", name: "Defibrillator", department: "Emergency", nextDueDate: soon },
    token: S.adminToken,
  });
  stats = await call("GET", "/dashboard/stats", { token: S.adminToken });
  assert.equal(stats.body.total, 2);
  assert.equal(stats.body.dueSoon, 1);
  assert.equal(stats.body.upcoming[0].status, "Due Soon");
  assert.equal(stats.body.upcoming[0].assetId, "BME-004");

  assert.equal((await call("GET", "/dashboard/stats")).status, 401);
});

test("profile: update name and email", async () => {
  const res = await call("PUT", "/users/me", {
    body: { name: "Admin Renamed", email: "Admin2@hospital.com" },
    token: S.adminToken,
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.name, "Admin Renamed");
  assert.equal(res.body.email, "admin2@hospital.com");
  assert.equal(res.body.role, "admin");
  assert.equal(res.body.password, undefined);

  const me = await call("GET", "/auth/me", { token: S.adminToken });
  assert.equal(me.body.name, "Admin Renamed");
});

test("profile: email already used by someone else is rejected", async () => {
  const res = await call("PUT", "/users/me", { body: { email: "tech@hospital.com" }, token: S.adminToken });
  assert.equal(res.status, 400);
  assert.match(res.body.message, /already in use/);
});

test("profile: password change needs the correct current password", async () => {
  const wrong = await call("PUT", "/users/me", {
    body: { currentPassword: "not-it", newPassword: "newpass1" },
    token: S.adminToken,
  });
  assert.equal(wrong.status, 400);
  assert.match(wrong.body.message, /Current password is wrong/);

  const short = await call("PUT", "/users/me", {
    body: { currentPassword: "admin123", newPassword: "123" },
    token: S.adminToken,
  });
  assert.equal(short.status, 400);

  const ok = await call("PUT", "/users/me", {
    body: { currentPassword: "admin123", newPassword: "newpass1" },
    token: S.adminToken,
  });
  assert.equal(ok.status, 200);

  const oldLogin = await call("POST", "/auth/login", {
    body: { email: "admin2@hospital.com", password: "admin123" },
  });
  assert.equal(oldLogin.status, 401, "purana password ab kaam nahi karna chahiye");

  const newLogin = await call("POST", "/auth/login", {
    body: { email: "admin2@hospital.com", password: "newpass1" },
  });
  assert.equal(newLogin.status, 200);
  S.adminToken = newLogin.body.token;
});

test("users: list is admin only and never exposes passwords", async () => {
  assert.equal((await call("GET", "/users", { token: S.techToken })).status, 403);

  const list = await call("GET", "/users", { token: S.adminToken });
  assert.equal(list.status, 200);
  assert.equal(list.body.length, 2);
  for (const u of list.body) assert.equal(u.password, undefined);
});

test("users: role change rules", async () => {
  const url = (id) => `/users/${id}/role`;

  assert.equal(
    (await call("PUT", url(S.adminId), { body: { role: "technician" }, token: S.techToken })).status,
    403,
    "technician role nahi badal sakta"
  );
  assert.equal(
    (await call("PUT", url(S.adminId), { body: { role: "technician" }, token: S.adminToken })).status,
    400,
    "apna role khud nahi badal sakte"
  );
  assert.equal(
    (await call("PUT", url(S.techId), { body: { role: "boss" }, token: S.adminToken })).status,
    400
  );
  assert.equal(
    (await call("PUT", url(randomId()), { body: { role: "admin" }, token: S.adminToken })).status,
    404
  );

  const promote = await call("PUT", url(S.techId), { body: { role: "admin" }, token: S.adminToken });
  assert.equal(promote.status, 200);
  assert.equal(promote.body.role, "admin");

  const demote = await call("PUT", url(S.techId), { body: { role: "technician" }, token: S.adminToken });
  assert.equal(demote.body.role, "technician");
});

test("unknown route returns JSON 404", async () => {
  const res = await call("GET", "/nope");
  assert.equal(res.status, 404);
  assert.match(res.body.message, /Route not found/);
});
