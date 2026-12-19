import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api from "../api/api";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";

const fmt = (d) => (d ? new Date(d).toLocaleDateString() : "-");
const today = () => new Date().toISOString().slice(0, 10);

export default function EquipmentDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user.role === "admin";

  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [form, setForm] = useState({
    calibratedOn: today(),
    performedBy: "",
    certificateNo: "",
    result: "Pass",
    remarks: "",
  });

  const loadData = () => {
    api
      .get(`/equipment/${id}`)
      .then((res) => setData(res.data))
      .catch((err) => setLoadError(err.response?.data?.message || "Could not load device"));
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const flash = (msg) => {
    setNotice(msg);
    setError("");
    setTimeout(() => setNotice(""), 3000);
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleCalibration = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/calibrations", { ...form, equipment: id });
      setForm({ ...form, performedBy: "", certificateNo: "", remarks: "" });
      flash("Calibration saved. Device status updated.");
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save calibration");
    }
  };

  // Edit form ko current device ke data se bharo
  const startEdit = () => {
    const e = data.equipment;
    setEditForm({
      name: e.name || "",
      model: e.model || "",
      serialNo: e.serialNo || "",
      manufacturer: e.manufacturer || "",
      department: e.department || "",
      location: e.location || "",
      calibrationFrequencyDays: e.calibrationFrequencyDays || 365,
    });
    setEditing(true);
  };

  const handleEditChange = (e) => setEditForm({ ...editForm, [e.target.name]: e.target.value });

  const saveEdit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.put(`/equipment/${id}`, { ...editForm, calibrationFrequencyDays: Number(editForm.calibrationFrequencyDays) });
      setEditing(false);
      flash("Device updated");
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update device");
    }
  };

  // Device band karo ya wapas chalu karo
  const toggleOutOfService = async () => {
    setError("");
    const next = data.equipment.status === "Out of Service" ? "Active" : "Out of Service";
    try {
      await api.put(`/equipment/${id}`, { status: next });
      flash(next === "Out of Service" ? "Device marked out of service" : "Device back in service");
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not change status");
    }
  };

  const deleteDevice = async () => {
    try {
      await api.delete(`/equipment/${id}`);
      navigate("/equipment");
    } catch (err) {
      setConfirmDelete(false);
      setError(err.response?.data?.message || "Could not delete device");
    }
  };

  if (!data) return <p className={loadError ? "error" : "muted"}>{loadError || "Loading..."}</p>;
  const { equipment, history } = data;
  const isOOS = equipment.status === "Out of Service";

  return (
    <div>
      <Link to="/equipment" className="back-link">&larr; Back to equipment</Link>

      {notice && <p className="success">{notice}</p>}
      {error && <p className="error">{error}</p>}

      <div className="card">
        <div className="row-between">
          <h2>{equipment.name} <span className="muted">({equipment.assetId})</span></h2>
          <StatusBadge status={equipment.status} />
        </div>
        <div className="info-grid">
          <div><span>Department</span><strong>{equipment.department}</strong></div>
          <div><span>Model</span><strong>{equipment.model || "-"}</strong></div>
          <div><span>Serial No</span><strong>{equipment.serialNo || "-"}</strong></div>
          <div><span>Manufacturer</span><strong>{equipment.manufacturer || "-"}</strong></div>
          <div><span>Location</span><strong>{equipment.location || "-"}</strong></div>
          <div><span>Calibration every</span><strong>{equipment.calibrationFrequencyDays} days</strong></div>
          <div><span>Last calibrated</span><strong>{fmt(equipment.lastCalibratedOn)}</strong></div>
          <div><span>Next due</span><strong>{fmt(equipment.nextDueDate)}</strong></div>
        </div>

        {isAdmin && !editing && (
          <div className="action-row">
            <button className="btn" onClick={startEdit}>Edit device</button>
            <button className="btn btn-outline" onClick={toggleOutOfService}>
              {isOOS ? "Return to service" : "Mark out of service"}
            </button>
            {!confirmDelete ? (
              <button className="btn btn-danger" onClick={() => setConfirmDelete(true)}>Delete device</button>
            ) : (
              <span className="confirm-box">
                Delete this device and all its calibrations?
                <button className="btn btn-danger" onClick={deleteDevice}>Yes, delete</button>
                <button className="btn btn-outline" onClick={() => setConfirmDelete(false)}>Cancel</button>
              </span>
            )}
          </div>
        )}
      </div>

      {isAdmin && editing && (
        <form className="card" onSubmit={saveEdit}>
          <h3>Edit device</h3>
          <div className="form-grid">
            <input name="name" placeholder="Name" value={editForm.name} onChange={handleEditChange} required />
            <input name="model" placeholder="Model" value={editForm.model} onChange={handleEditChange} />
            <input name="serialNo" placeholder="Serial No" value={editForm.serialNo} onChange={handleEditChange} />
            <input name="manufacturer" placeholder="Manufacturer" value={editForm.manufacturer} onChange={handleEditChange} />
            <input name="department" placeholder="Department" value={editForm.department} onChange={handleEditChange} required />
            <input name="location" placeholder="Location" value={editForm.location} onChange={handleEditChange} />
            <input name="calibrationFrequencyDays" type="number" min="1" placeholder="Calibration every (days)" value={editForm.calibrationFrequencyDays} onChange={handleEditChange} required />
          </div>
          <div className="action-row">
            <button className="btn" type="submit">Save changes</button>
            <button className="btn btn-outline" type="button" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      )}

      {isOOS ? (
        <div className="card muted">This device is out of service. Pass result par ya "Return to service" se wapas chalu hoga.</div>
      ) : null}

      <div className="card">
        <h3>Add calibration</h3>
        <form className="form-grid" onSubmit={handleCalibration}>
          <input type="date" name="calibratedOn" value={form.calibratedOn} onChange={handleChange} required />
          <input name="performedBy" placeholder="Performed by" value={form.performedBy} onChange={handleChange} required />
          <input name="certificateNo" placeholder="Certificate No" value={form.certificateNo} onChange={handleChange} />
          <select name="result" value={form.result} onChange={handleChange}>
            <option>Pass</option>
            <option>Fail</option>
          </select>
          <input name="remarks" placeholder="Remarks" value={form.remarks} onChange={handleChange} />
          <button className="btn" type="submit">Save calibration</button>
        </form>
      </div>

      <div className="card">
        <h3>Calibration history</h3>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Performed by</th>
              <th>Certificate</th>
              <th>Result</th>
              <th>Next due</th>
            </tr>
          </thead>
          <tbody>
            {history.map((h) => (
              <tr key={h._id}>
                <td>{fmt(h.calibratedOn)}</td>
                <td>{h.performedBy}</td>
                <td>{h.certificateNo || "-"}</td>
                <td>{h.result}</td>
                <td>{fmt(h.nextDue)}</td>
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
