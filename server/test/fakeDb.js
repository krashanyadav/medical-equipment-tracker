// Test ke liye chhota in-memory "database".
// Sandbox mein asli MongoDB nahi chal sakta, isliye tests ke time models ki jagah ye file lagti hai.
// Ye Mongoose ke main rules copy karta hai: schema fields, required, unique, enum, default,
// minlength, lowercase email, password hash, populate. Asli MongoDB par ek baar bhi chalana zaroori hai.
const crypto = require("crypto");
const path = require("path");
const bcrypt = require("bcryptjs");

const REGISTRY = {};

const SCHEMAS = {
  User: {
    fields: ["name", "email", "password", "role", "createdAt", "updatedAt"],
    required: ["name", "email", "password"],
    unique: ["email"],
    enums: { role: ["admin", "technician"] },
    minlength: { password: 6 },
    defaults: { role: "technician" },
    dates: [],
    numbers: [],
    refs: {},
    hashPassword: true,
  },
  Equipment: {
    fields: [
      "assetId", "name", "model", "serialNo", "manufacturer", "department", "location",
      "calibrationFrequencyDays", "lastCalibratedOn", "nextDueDate", "status", "createdAt", "updatedAt",
    ],
    required: ["assetId", "name", "department"],
    unique: ["assetId"],
    enums: { status: ["Active", "Due Soon", "Overdue", "Out of Service"] },
    minlength: {},
    defaults: { status: "Active", calibrationFrequencyDays: 365 },
    dates: ["lastCalibratedOn", "nextDueDate"],
    numbers: ["calibrationFrequencyDays"],
    refs: {},
    hashPassword: false,
  },
  Calibration: {
    fields: [
      "equipment", "calibratedOn", "nextDue", "performedBy", "certificateNo", "result", "remarks",
      "createdBy", "createdAt", "updatedAt",
    ],
    required: ["equipment", "calibratedOn", "nextDue", "performedBy", "result"],
    unique: [],
    enums: { result: ["Pass", "Fail"] },
    minlength: {},
    defaults: {},
    dates: ["calibratedOn", "nextDue"],
    numbers: [],
    refs: { equipment: "Equipment" },
    hashPassword: false,
  },
};

const newId = () => crypto.randomBytes(12).toString("hex");
const isObjectId = (v) => typeof v === "string" && /^[a-f0-9]{24}$/i.test(v);

function fail(name, message, code) {
  const e = new Error(message);
  e.name = name;
  if (code) e.code = code;
  return e;
}

const toTime = (v) => (v instanceof Date ? v.getTime() : v);

function eq(a, b) {
  if (a instanceof Date || b instanceof Date) return toTime(a) === toTime(b);
  if (a == null || b == null) return a == null && b == null;
  return String(a) === String(b);
}

// Query filter ko doc par lagata hai (sirf wo operators jo app use karta hai)
function matches(doc, filter) {
  return Object.entries(filter).every(([key, cond]) => {
    if (key === "$or") return cond.some((sub) => matches(doc, sub));
    const v = doc[key];
    const isOpObject =
      cond && typeof cond === "object" && !(cond instanceof Date) && Object.keys(cond).some((k) => k.startsWith("$"));
    if (!isOpObject) return eq(v, cond);
    return Object.entries(cond).every(([op, arg]) => {
      switch (op) {
        case "$in": return arg.some((x) => eq(v, x));
        case "$regex": return new RegExp(arg, cond.$options || "").test(v == null ? "" : String(v));
        case "$options": return true;
        case "$exists": return (v !== undefined) === Boolean(arg);
        case "$ne": return !eq(v, arg);
        case "$lt": return toTime(v) < toTime(arg);
        case "$lte": return toTime(v) <= toTime(arg);
        case "$gt": return toTime(v) > toTime(arg);
        case "$gte": return toTime(v) >= toTime(arg);
        default: throw new Error(`fakeDb: unsupported operator ${op}`);
      }
    });
  });
}

function sorter(spec) {
  const [[key, dir]] = Object.entries(spec);
  return (a, b) => {
    const va = toTime(a[key]);
    const vb = toTime(b[key]);
    if (va == null && vb == null) return 0;
    if (va == null) return -dir; // null pehle
    if (vb == null) return dir;
    if (va < vb) return -dir;
    if (va > vb) return dir;
    return 0;
  };
}

// select("-password") ya select("a b") jaisa projection
function project(doc, spec) {
  const o = { ...doc };
  if (!spec) return o;
  const tokens = String(spec).split(/\s+/).filter(Boolean);
  const excluded = tokens.filter((t) => t.startsWith("-")).map((t) => t.slice(1));
  if (excluded.length) {
    for (const k of excluded) delete o[k];
    return o;
  }
  const out = { _id: o._id };
  for (const k of tokens) if (k in o) out[k] = o[k];
  return out;
}

class Doc {
  constructor(model, data) {
    Object.defineProperty(this, "_model", { value: model, enumerable: false });
    Object.assign(this, data);
  }

  async save() {
    const m = this._model;
    m.validate(this); // Mongoose ki tarah pehle validation, phir hash
    if (m.schema.hashPassword && this.password && !/^\$2[aby]\$/.test(this.password)) {
      this.password = await bcrypt.hash(this.password, 10);
    }
    this.updatedAt = new Date();
    m.docs.set(String(this._id), this);
    return this;
  }

  async deleteOne() {
    this._model.docs.delete(String(this._id));
  }

  matchPassword(plain) {
    return bcrypt.compare(plain, this.password);
  }

  toJSON() {
    const o = {};
    for (const k of Object.keys(this)) o[k] = this[k];
    return o;
  }
}

class Query {
  constructor(model, resolver, single) {
    this.model = model;
    this.resolver = resolver;
    this.single = single;
    this.sortSpec = null;
    this.limitN = null;
    this.selectSpec = null;
    this.populates = [];
  }
  sort(s) { this.sortSpec = s; return this; }
  limit(n) { this.limitN = n; return this; }
  select(s) { this.selectSpec = s; return this; }
  populate(path, sel) { this.populates.push({ path, sel }); return this; }

  async exec() {
    let docs = await this.resolver();
    if (this.sortSpec) docs = [...docs].sort(sorter(this.sortSpec));
    if (this.limitN) docs = docs.slice(0, this.limitN);

    let out = docs;
    for (const { path: field, sel } of this.populates) {
      const target = REGISTRY[this.model.schema.refs[field]];
      out = out.map((d) => {
        const o = { ...d };
        const t = target.docs.get(String(o[field]));
        o[field] = t ? project(t, sel) : null;
        return o;
      });
    }
    if (this.selectSpec) out = out.map((d) => project(d, this.selectSpec));

    if (this.single) return out[0] ?? null;
    return out;
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

class FakeModel {
  constructor(name) {
    this.name = name;
    this.schema = SCHEMAS[name];
    this.docs = new Map();
    REGISTRY[name] = this;
  }

  validate(doc) {
    const s = this.schema;
    for (const f of s.required) {
      if (doc[f] === undefined || doc[f] === null || doc[f] === "") {
        throw fail("ValidationError", `${f} is required`);
      }
    }
    for (const [f, allowed] of Object.entries(s.enums)) {
      if (doc[f] !== undefined && !allowed.includes(doc[f])) {
        throw fail("ValidationError", `${f} must be one of: ${allowed.join(", ")}`);
      }
    }
    for (const [f, min] of Object.entries(s.minlength)) {
      if (doc[f] !== undefined && String(doc[f]).length < min) {
        throw fail("ValidationError", `${f} must be at least ${min} characters`);
      }
    }
    for (const f of s.unique) {
      if (doc[f] === undefined) continue;
      for (const other of this.docs.values()) {
        if (other._id !== doc._id && eq(other[f], doc[f])) {
          throw fail("MongoServerError", "E11000 duplicate key error", 11000);
        }
      }
    }
    for (const [f, target] of Object.entries(s.refs)) {
      if (doc[f] !== undefined && !isObjectId(String(doc[f]))) {
        throw fail("CastError", `Cast to ObjectId failed for ${f}`);
      }
      void target;
    }
  }

  cast(data) {
    const s = this.schema;
    const out = {};
    for (const k of s.fields) {
      if (data[k] === undefined) continue;
      let v = data[k];
      if (v !== null && s.dates.includes(k)) v = new Date(v);
      if (v !== null && s.numbers.includes(k)) v = Number(v);
      if (k === "email") v = String(v).toLowerCase();
      out[k] = v;
    }
    return out;
  }

  async create(data) {
    const fields = this.cast(data);
    for (const [k, v] of Object.entries(this.schema.defaults)) {
      if (fields[k] === undefined) fields[k] = v;
    }
    const doc = new Doc(this, { _id: newId(), ...fields, createdAt: new Date() });
    await doc.save();
    return doc;
  }

  _query(resolver, single = false) {
    return new Query(this, resolver, single);
  }

  find(filter = {}) {
    return this._query(() => [...this.docs.values()].filter((d) => matches(d, filter)));
  }

  findOne(filter = {}) {
    return this._query(() => [...this.docs.values()].filter((d) => matches(d, filter)).slice(0, 1), true);
  }

  findById(id) {
    return this._query(() => {
      if (!isObjectId(String(id))) throw fail("CastError", `Cast to ObjectId failed for value "${id}"`);
      const d = this.docs.get(String(id));
      return d ? [d] : [];
    }, true);
  }

  async countDocuments(filter = {}) {
    return [...this.docs.values()].filter((d) => matches(d, filter)).length;
  }

  async deleteMany(filter = {}) {
    for (const d of [...this.docs.values()]) {
      if (matches(d, filter)) this.docs.delete(String(d._id));
    }
    return {};
  }
}

// Models ko ek baar register karo, aur require cache me asli model files ki jagah fake export rakho
function installFakeDb(serverDir) {
  for (const name of Object.keys(SCHEMAS)) new FakeModel(name);
  for (const name of Object.keys(SCHEMAS)) {
    const file = require.resolve(path.join(serverDir, "src", "models", `${name}.js`));
    require.cache[file] = {
      id: file,
      filename: file,
      loaded: true,
      exports: REGISTRY[name],
      children: [],
      paths: [],
    };
  }
  return REGISTRY;
}

module.exports = { installFakeDb };
