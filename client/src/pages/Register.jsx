import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthLayout from "../components/AuthLayout";
import PasswordInput from "../components/PasswordInput";

export default function Register() {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirm) {
      return setError("Passwords do not match");
    }

    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Is the server running?");
    }
    setLoading(false);
  };

  return (
    <AuthLayout title="Create account" subtitle="The first account becomes admin, all others are technicians">
      <form onSubmit={handleSubmit}>
        <label htmlFor="name">Full name</label>
        <input id="name" name="name" placeholder="Your name" value={form.name} onChange={handleChange} required />

        <label htmlFor="reg-email">Email</label>
        <input id="reg-email" name="email" type="email" placeholder="you@hospital.com" value={form.email} onChange={handleChange} required />

        <label htmlFor="reg-password">Password</label>
        <PasswordInput id="reg-password" name="password" placeholder="At least 6 characters" value={form.password} onChange={handleChange} required />

        <label htmlFor="reg-confirm">Confirm password</label>
        <PasswordInput id="reg-confirm" name="confirm" placeholder="Re-enter your password" value={form.confirm} onChange={handleChange} required />

        {error && <p className="error">{error}</p>}
        <button className="btn btn-full" type="submit" disabled={loading}>
          {loading ? "Please wait..." : "Create account"}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </AuthLayout>
  );
}
