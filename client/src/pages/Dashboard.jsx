import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/api";
import StatusBadge from "../components/StatusBadge";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/dashboard/stats")
      .then((res) => setStats(res.data))
      .catch((err) => setError(err.response?.data?.message || "Could not load dashboard"));
  }, []);

  if (!stats) return <p className={error ? "error" : "muted"}>{error || "Loading..."}</p>;

  // Har card click karne par uska filter wali equipment list khulti hai
  const cards = [
    { label: "Total devices", value: stats.total, color: "blue", icon: "▦", to: "/equipment" },
    { label: "Active", value: stats.active, color: "green", icon: "✓", to: "/equipment?status=Active" },
    {
      label: "Due soon (30 days)",
      value: stats.dueSoon,
      color: "orange",
      to: "/equipment?status=Due%20Soon",
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      ),
    },
    { label: "Overdue", value: stats.overdue, color: "red", icon: "!", to: "/equipment?status=Overdue" },
    { label: "Out of service", value: stats.outOfService, color: "gray", icon: "✕", to: "/equipment?status=Out%20of%20Service" },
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
          <Link key={c.label} to={c.to} className="stat-card stat-link">
            <div className={`stat-icon bg-${c.color}`}>{c.icon}</div>
            <div>
              <h1>{c.value}</h1>
              <p>{c.label}</p>
            </div>
          </Link>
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
        <h3>Needs attention</h3>
        {stats.upcoming.length === 0 ? (
          <p className="muted">All devices are up to date.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Asset ID</th>
                <th>Name</th>
                <th>Department</th>
                <th>Due date</th>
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
