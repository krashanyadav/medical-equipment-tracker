import { useEffect, useState } from "react";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";

export default function Users() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  const loadUsers = () => {
    api.get("/users").then((res) => setUsers(res.data));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const changeRole = async (id, role) => {
    setError("");
    setSaved("");
    try {
      await api.put(`/users/${id}/role`, { role });
      setSaved("Role updated");
      loadUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update role");
    }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>Users</h2>
          <p className="muted">Admins can manage roles. New sign-ups are technicians by default.</p>
        </div>
      </div>

      {error && <p className="error">{error}</p>}
      {saved && <p className="success">{saved}</p>}

      <div className="card">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Joined</th>
              <th>Role</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id || u.id}>
                <td>{u.name} {u._id === me.id && <span className="muted">(you)</span>}</td>
                <td>{u.email}</td>
                <td>{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "-"}</td>
                <td>
                  <select
                    value={u.role}
                    disabled={u._id === me.id}
                    onChange={(e) => changeRole(u._id, e.target.value)}
                    className="role-select"
                  >
                    <option value="admin">Admin</option>
                    <option value="technician">Technician</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
