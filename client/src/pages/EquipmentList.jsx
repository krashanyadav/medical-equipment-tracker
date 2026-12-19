import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";
import StatusBadge from "../components/StatusBadge";

const emptyForm = {
  assetId: "",
  name: "",
  model: "",
  serialNo: "",
  department: "",
  calibrationFrequencyDays: 365,
};

const STATUSES = ["Active", "Due Soon", "Overdue", "Out of Service"];

export default function EquipmentList() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [list, setList] = useState([]);
  const [search, setSearch] = useState("");
  // Status URL me rehta hai (?status=Overdue), taaki Dashboard se link seedha filter kare
  const status = params.get("status") || "";
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const setStatus = (value) => setParams(value ? { status: value } : {});

  const loadData = () => {
    api
      .get("/equipment", { params: { search, status } })
      .then((res) => setList(res.data));
  };

  // search ya status badalne par list dubara laao
  useEffect(() => {
    loadData();
  }, [search, status]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleAdd = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await api.post("/equipment", form);
      setForm(emptyForm);
      setShowForm(false);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Could not add equipment");
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>Equipment</h2>
          <p className="muted">All devices, with search and status filter</p>
        </div>
        {user.role === "admin" && (
          <button className="btn" onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : "+ Add Equipment"}
          </button>
        )}
      </div>

      {showForm && (
        <form className="card form-grid" onSubmit={handleAdd}>
          <input name="assetId" placeholder="Asset ID (BME-006)" value={form.assetId} onChange={handleChange} required />
          <input name="name" placeholder="Name (Ventilator)" value={form.name} onChange={handleChange} required />
          <input name="model" placeholder="Model" value={form.model} onChange={handleChange} />
          <input name="serialNo" placeholder="Serial No" value={form.serialNo} onChange={handleChange} />
          <input name="department" placeholder="Department (ICU)" value={form.department} onChange={handleChange} required />
          <input
            name="calibrationFrequencyDays"
            type="number"
            placeholder="Calibration every (days)"
            value={form.calibrationFrequencyDays}
            onChange={handleChange}
          />
          {error && <p className="error">{error}</p>}
          <button className="btn" type="submit">Save</button>
        </form>
      )}

      <div className="filters">
        <input placeholder="Search by name / asset ID / serial" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All status</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Asset ID</th>
              <th>Name</th>
              <th>Department</th>
              <th>Next due</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {list.map((e) => (
              <tr key={e._id}>
                <td><Link to={`/equipment/${e._id}`}>{e.assetId}</Link></td>
                <td>{e.name}</td>
                <td>{e.department}</td>
                <td>{e.nextDueDate ? new Date(e.nextDueDate).toLocaleDateString() : "-"}</td>
                <td><StatusBadge status={e.status} /></td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan="5">No equipment found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
