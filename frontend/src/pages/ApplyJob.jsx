import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "../styles/ApplyJob.css";

const ApplyJob = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);
  const [resumeFile, setResumeFile] = useState(null);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    position: location.state?.position || "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // Use FormData to send file + fields together
      const data = new FormData();
      data.append("fullName", formData.fullName);
      data.append("email", formData.email);
      data.append("phone", formData.phone);
      data.append("position", formData.position);
      if (resumeFile) data.append("resume", resumeFile);

      const res = await fetch("http://localhost:5000/api/candidates/apply", {
        method: "POST",
        body: data, // no Content-Type header — browser sets it with boundary
      });

      const json = await res.json();
      navigate("/interview", {
        state: {
          candidateId: json.candidateId,
          firstQuestion: json.question,
          totalQuestions: json.totalQuestions,
        },
      });
    } catch (error) {
      alert("Something went wrong! Please try again.");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="apply-container">
      <div className="apply-box">
        <h2>Apply for a Position</h2>
        <p className="subtitle">
          Fill in your details and upload your resume for a personalized AI interview.
        </p>

        <form className="apply-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name</label>
            <input type="text" name="fullName" value={formData.fullName}
              onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" name="email" value={formData.email}
              onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Phone</label>
            <input type="tel" name="phone" value={formData.phone}
              onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Position Applied For</label>
            <input type="text" name="position" value={formData.position}
              onChange={handleChange} required />
          </div>
          <div className="form-group">
            <label>Resume <span style={{color:"#888", fontWeight:400}}>(optional — .txt or .pdf text)</span></label>
            <input
              type="file"
              accept=".txt,.pdf"
              onChange={(e) => setResumeFile(e.target.files[0])}
              className="file-input"
            />
            {resumeFile && (
              <span className="file-name">📄 {resumeFile.name}</span>
            )}
          </div>

          <button className="btn-apply" disabled={loading}>
            {loading ? "Analyzing resume & setting up interview..." : "Start Interview →"}
          </button>
        </form>

        <button className="btn-back" onClick={() => navigate("/candidate-dashboard")}>
          ← Back to Openings
        </button>
      </div>
    </div>
  );
};

export default ApplyJob;