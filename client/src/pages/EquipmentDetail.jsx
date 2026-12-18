import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import api from "../api/api";
import StatusBadge from "../components/StatusBadge";

export default function EquipmentDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    calibratedOn: new Date().toISOString().slice(0, 10),
    performedBy: "",
    certificateNo: "",
    result: "Pass",
    remarks: "",
  });

  const loadData = () => {
    api.get(`/equipment/${id}`).then((res) => setData(res.data));
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/calibrations", { ...form, equipment: id });
      setForm({ ...form, performedBy: "", certificateNo: "", remarks: "" });
      loadData(); // history aur status refresh
    } catch (err) {
      setError(err.response?.data?.message || "Could not save calibration");
    }
  };

  if (!data) return <p>Loading...</p>;
  const { equipment, history } = data;

  return (
    <div>
      <Link to="/equipment" className="back-link">&larr; Back to equipment</Link>

      <div className="card">
        <div className="row-between">
          <h2>{equipment.name} <span className="muted">({equipment.assetId})</span></h2>
          <StatusBadge status={equipment.status} />
        </div>
        <div className="info-grid">
          <div><span>Department</span><strong>{equipment.department}</strong></div>
          <div><span>Model</span><strong>{equipment.model || "-"}</strong></div>
          <div><span>Serial No</span><strong>{equipment.serialNo || "-"}</strong></div>
          <div><span>Calibration every</span><strong>{equipment.calibrationFrequencyDays} days</strong></div>
          <div><span>Last calibrated</span><strong>{equipment.lastCalibratedOn ? new Date(equipment.lastCalibratedOn).toLocaleDateString() : "-"}</strong></div>
          <div><span>Next due</span><strong>{equipment.nextDueDate ? new Date(equipment.nextDueDate).toLocaleDateString() : "-"}</strong></div>
        </div>
      </div>

      <div className="card">
        <h3>Add Calibration</h3>
        <form className="form-grid" onSubmit={handleSubmit}>
          <input type="date" name="calibratedOn" value={form.calibratedOn} onChange={handleChange} required />
          <input name="performedBy" placeholder="Performed by" value={form.performedBy} onChange={handleChange} required />
          <input name="certificateNo" placeholder="Certificate No" value={form.certificateNo} onChange={handleChange} />
          <select name="result" value={form.result} onChange={handleChange}>
            <option>Pass</option>
            <option>Fail</option>
          </select>
          <input name="remarks" placeholder="Remarks" value={form.remarks} onChange={handleChange} />
          {error && <p className="error">{error}</p>}
          <button className="btn" type="submit">Save Calibration</button>
        </form>
      </div>

      <div className="card">
        <h3>Calibration History</h3>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Performed By</th>
              <th>Certificate</th>
              <th>Result</th>
              <th>Next Due</th>
            </tr>
          </thead>
          <tbody>
            {history.map((h) => (
              <tr key={h._id}>
                <td>{new Date(h.calibratedOn).toLocaleDateString()}</td>
                <td>{h.performedBy}</td>
                <td>{h.certificateNo || "-"}</td>
                <td>{h.result}</td>
                <td>{new Date(h.nextDue).toLocaleDateString()}</td>
              </tr>
            ))}
            {history.length === 0 && (
              <tr>
                <td colSpan="5">No calibration yet</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
