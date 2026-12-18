import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/api";
import StatusBadge from "../components/StatusBadge";

export default function Dashboard() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api.get("/dashboard/stats").then((res) => setStats(res.data));
  }, []);

  if (!stats) return <p className="muted">Loading...</p>;

  const cards = [
    { label: "Total Devices", value: stats.total, color: "blue", icon: "▦" },
    { label: "Active", value: stats.active, color: "green", icon: "✓" },
    {
      label: "Due Soon (30 days)",
      value: stats.dueSoon,
      color: "orange",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      ),
    },
    { label: "Overdue", value: stats.overdue, color: "red", icon: "!" },
    { label: "Out of Service", value: stats.outOfService, color: "gray", icon: "✕" },
  ];

  // Kitne % devices theek (calibrated) hain
  const healthy = stats.total ? Math.round((stats.active / stats.total) * 100) : 0;

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>Dashboard</h2>
          <p className="muted">Calibration overview of all hospital equipment</p>
        </div>
      </div>

      <div className="cards">
        {cards.map((c) => (
          <div key={c.label} className="stat-card">
            <div className={`stat-icon bg-${c.color}`}>{c.icon}</div>
            <div>
              <h1>{c.value}</h1>
              <p>{c.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="row-between">
          <h3>Compliance</h3>
          <strong>{healthy}% devices up to date</strong>
        </div>
        <div className="progress">
          <div className="progress-bar" style={{ width: `${healthy}%` }} />
        </div>
      </div>

      <div className="card">
        <h3>Needs Attention</h3>
        {stats.upcoming.length === 0 ? (
          <p className="muted">All devices are up to date.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Asset ID</th>
                <th>Name</th>
                <th>Department</th>
                <th>Due Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {stats.upcoming.map((e) => (
                <tr key={e._id}>
                  <td><Link to={`/equipment/${e._id}`}>{e.assetId}</Link></td>
                  <td>{e.name}</td>
                  <td>{e.department}</td>
                  <td>{new Date(e.nextDueDate).toLocaleDateString()}</td>
                  <td><StatusBadge status={e.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
