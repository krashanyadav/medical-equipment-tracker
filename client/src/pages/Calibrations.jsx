import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/api";

const today = () => new Date().toISOString().slice(0, 10);
const emptyForm = { equipment: "", calibratedOn: today(), performedBy: "", certificateNo: "", result: "Pass", remarks: "" };

export default function Calibrations() {
  const [rows, setRows] = useState([]);
  const [devices, setDevices] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [search, setSearch] = useState("");

  // Device, performed by, certificate ya result se filter (sirf screen par)
  const q = search.trim().toLowerCase();
  const visibleRows = q
    ? rows.filter((r) =>
        [r.equipment?.assetId, r.equipment?.name, r.performedBy, r.certificateNo, r.result]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q))
      )
    : rows;

  const loadData = () => {
    api.get("/calibrations").then((res) => setRows(res.data));
  };

  useEffect(() => {
    loadData();
    api.get("/equipment").then((res) => setDevices(res.data));
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaved("");
    try {
      await api.post("/calibrations", form);
      setSaved("Calibration saved. Device status updated.");
      setForm({ ...emptyForm, equipment: form.equipment });
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save calibration");
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>Calibrations</h2>
          <p className="muted">Add a calibration and see the history of all devices</p>
        </div>
      </div>

      <form className="card" onSubmit={handleSubmit}>
        <h3>Add calibration</h3>
        <div className="form-grid">
          <select name="equipment" value={form.equipment} onChange={handleChange} required>
            <option value="">Select device</option>
            {devices.map((d) => (
              <option key={d._id} value={d._id}>
                {d.assetId} - {d.name}
              </option>
            ))}
          </select>
          <input type="date" name="calibratedOn" value={form.calibratedOn} onChange={handleChange} required />
          <input name="performedBy" placeholder="Performed by" value={form.performedBy} onChange={handleChange} required />
          <input name="certificateNo" placeholder="Certificate No" value={form.certificateNo} onChange={handleChange} />
          <select name="result" value={form.result} onChange={handleChange}>
            <option>Pass</option>
            <option>Fail</option>
          </select>
          <input name="remarks" placeholder="Remarks" value={form.remarks} onChange={handleChange} />
          {error && <p className="error">{error}</p>}
          {saved && <p className="success">{saved}</p>}
          <button className="btn" type="submit">Save calibration</button>
        </div>
      </form>

      <div className="card">
        <div className="row-between">
          <h3>All calibrations</h3>
          <input
            className="search-small"
            placeholder="Search device, person, certificate, result"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Device</th>
              <th>Department</th>
              <th>Performed by</th>
              <th>Certificate</th>
              <th>Result</th>
              <th>Next due</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((r) => (
              <tr key={r._id}>
                <td>{new Date(r.calibratedOn).toLocaleDateString()}</td>
                <td>
                  {r.equipment ? (
                    <Link to={`/equipment/${r.equipment._id}`}>
                      {r.equipment.assetId} - {r.equipment.name}
                    </Link>
                  ) : (
                    "Deleted device"
                  )}
                </td>
                <td>{r.equipment?.department || "-"}</td>
                <td>{r.performedBy}</td>
                <td>{r.certificateNo || "-"}</td>
                <td>{r.result}</td>
                <td>{new Date(r.nextDue).toLocaleDateString()}</td>
              </tr>
            ))}
            {visibleRows.length === 0 && (
              <tr>
                <td colSpan="7">{rows.length === 0 ? "No calibrations yet" : "No matches"}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
