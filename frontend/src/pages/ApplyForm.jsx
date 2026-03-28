import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/ApplyForm.css";

const POSITIONS = [
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Data Analyst",
  "Product Manager",
  "DevOps Engineer",
  "UI/UX Designer",
  "Machine Learning Engineer",
];

export default function ApplyForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    position: "",
    experience: "",
    linkedin: "",
  });
  const [resume, setResume] = useState(null);
  const [resumeName, setResumeName] = useState("");
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  };

  const handleResume = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.name.match(/\.(pdf|docx|txt)$/i)) {
      setError("Only PDF, DOCX, or TXT files are accepted.");
      return;
    }
    setResume(file);
    setResumeName(file.name);
    setError("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.fullName || !form.email || !form.position) {
      setError("Please fill in Name, Email, and Position.");
      return;
    }
    if (!resume) {
      setError("Please upload your resume.");
      return;
    }
    // Navigate to interview and pass form data + resume file
    navigate("/interview", {
      state: { ...form, resume },
    });
  };

  return (
    <div className="apply-page">
      <div className="apply-card">
        <div className="apply-badge">Apply Now</div>
        <h1>Start Your Interview</h1>
        <p className="apply-subtitle">
          Fill in your details and upload your resume. The AI will analyse your profile
          and ask tailored questions.
        </p>

        <form onSubmit={handleSubmit} className="apply-form">
          <div className="apply-row">
            <div className="apply-field">
              <label>Full Name *</label>
              <input
                name="fullName"
                value={form.fullName}
                onChange={handleChange}
                placeholder="John Doe"
                required
              />
            </div>
            <div className="apply-field">
              <label>Email *</label>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="john@example.com"
                required
              />
            </div>
          </div>

          <div className="apply-row">
            <div className="apply-field">
              <label>Phone</label>
              <input
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="+91 9876543210"
              />
            </div>
            <div className="apply-field">
              <label>Years of Experience</label>
              <input
                name="experience"
                value={form.experience}
                onChange={handleChange}
                placeholder="e.g. 2"
                type="number"
                min="0"
              />
            </div>
          </div>

          <div className="apply-field apply-field-full">
            <label>Position Applying For *</label>
            <select name="position" value={form.position} onChange={handleChange} required>
              <option value="">Select a role…</option>
              {POSITIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="apply-field apply-field-full">
            <label>LinkedIn / Portfolio URL</label>
            <input
              name="linkedin"
              value={form.linkedin}
              onChange={handleChange}
              placeholder="https://linkedin.com/in/yourprofile"
            />
          </div>

          <div className="apply-field apply-field-full">
            <label>Resume * (PDF, DOCX, or TXT)</label>
            <label className="resume-upload-btn" htmlFor="resume-input">
              {resumeName ? (
                <>
                  <span className="resume-icon">📄</span>
                  <span>{resumeName}</span>
                  <span className="resume-change">Change</span>
                </>
              ) : (
                <>
                  <span className="resume-icon">⬆️</span>
                  <span>Upload Resume</span>
                </>
              )}
            </label>
            <input
              id="resume-input"
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={handleResume}
              style={{ display: "none" }}
            />
          </div>

          {error && <div className="apply-error">{error}</div>}

          <button type="submit" className="apply-submit-btn">
            Begin AI Interview →
          </button>
        </form>

        <div className="apply-note">
          🎤 You'll answer questions verbally. No typing required. Camera access is required.
        </div>
      </div>
    </div>
  );
}