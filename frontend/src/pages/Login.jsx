import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginHR } from "../services/api";
import "../styles/Login.css"; 

export default function Login({ onLogin }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true); setError("");
    try {
      const res = await loginHR(form.username, form.password);
      if (res.data.role !== "fail") {
        onLogin(res.data.role);
        navigate("/hr-dashboard");
      } else {
        setError("Invalid credentials. Try username: hr, password: 123");
      }
    } catch {
      setError("Login failed. Make sure the backend is running on port 5000.");
    } finally { setLoading(false); }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h2>HR Portal</h2>
        <p>Sign in to access the candidate dashboard</p>
        {error && <div className="error-banner">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label>Username</label>
            <input value={form.username} onChange={e => setForm(p => ({...p, username: e.target.value}))} required />
          </div>
          <div className="form-field">
            <label>Password</label>
            <input type="password" value={form.password} onChange={e => setForm(p => ({...p, password: e.target.value}))} required />
          </div>
          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? "Signing in…" : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}