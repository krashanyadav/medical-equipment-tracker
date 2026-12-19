import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Sidebar() {
  const { user, logout } = useAuth();

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">+ CalTrack</div>

      <nav className="sidebar-links">
        <NavLink to="/" end>Dashboard</NavLink>
        <NavLink to="/equipment">Equipment</NavLink>
        <NavLink to="/calibrations">Calibrations</NavLink>
        {user.role === "admin" && <NavLink to="/users">Users</NavLink>}
        <NavLink to="/profile">My profile</NavLink>
      </nav>

      <div className="sidebar-user">
        <div className="avatar">{user.name.charAt(0).toUpperCase()}</div>
        <div>
          <strong>{user.name}</strong>
          <span>{user.role}</span>
        </div>
        <button className="btn btn-light" onClick={logout}>Logout</button>
      </div>
    </aside>
  );
}
