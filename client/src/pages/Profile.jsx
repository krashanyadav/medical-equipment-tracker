import { useState } from "react";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";
import PasswordInput from "../components/PasswordInput";

const emptyPasswords = { currentPassword: "", newPassword: "", confirm: "" };

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [info, setInfo] = useState({ name: user.name, email: user.email });
  const [passwords, setPasswords] = useState(emptyPasswords);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);

  const showMessage = (type, text) => setMessage({ type, text });

  const saveInfo = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put("/users/me", info);
      updateUser({ ...user, ...data });
      showMessage("success", "Profile updated");
    } catch (err) {
      showMessage("error", err.response?.data?.message || "Could not update profile");
    }
    setSaving(false);
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirm) {
      return showMessage("error", "New passwords do not match");
    }
    setSaving(true);
    try {
      await api.put("/users/me", {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords(emptyPasswords);
      showMessage("success", "Password changed");
    } catch (err) {
      showMessage("error", err.response?.data?.message || "Could not change password");
    }
    setSaving(false);
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h2>My profile</h2>
          <p className="muted">Update your name, email and password</p>
        </div>
      </div>

      {message.text && <p className={message.type === "error" ? "error" : "success"}>{message.text}</p>}

      <div className="profile-grid">
        <div className="card profile-summary">
          <div className="avatar avatar-lg">{user.name.charAt(0).toUpperCase()}</div>
          <h3>{user.name}</h3>
          <p className="muted">{user.email}</p>
          <span className={`badge ${user.role === "admin" ? "badge-green" : "badge-gray"}`}>{user.role}</span>
        </div>

        <div>
          <form className="card" onSubmit={saveInfo}>
            <h3>Personal info</h3>
            <label htmlFor="pf-name">Full name</label>
            <input id="pf-name" value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} required />
            <label htmlFor="pf-email">Email</label>
            <input id="pf-email" type="email" value={info.email} onChange={(e) => setInfo({ ...info, email: e.target.value })} required />
            <button className="btn" type="submit" disabled={saving}>Save changes</button>
          </form>

          <form className="card" onSubmit={changePassword}>
            <h3>Change password</h3>
            <label htmlFor="pf-current">Current password</label>
            <PasswordInput id="pf-current" value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} required />
            <label htmlFor="pf-new">New password</label>
            <PasswordInput id="pf-new" placeholder="At least 6 characters" value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} required />
            <label htmlFor="pf-confirm">Confirm new password</label>
            <PasswordInput id="pf-confirm" value={passwords.confirm} onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} required />
            <button className="btn" type="submit" disabled={saving}>Change password</button>
          </form>
        </div>
      </div>
    </div>
  );
}
