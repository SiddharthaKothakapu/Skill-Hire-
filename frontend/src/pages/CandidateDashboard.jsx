import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getJobs } from "../services/api";
import "../styles/CandidateDashboard.css";

export default function CandidateDashboard() {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getJobs()
      .then((res) => setJobs(res.data.filter((j) => j.active)))
      .catch(() => setJobs([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="cd-page">
      <div className="cd-hero">
        <div className="cd-hero-text">
          <div className="cd-badge">We're Hiring</div>
          <h1>Join SkillHire AI</h1>
          <p>
            Help us reshape the future of work. We're a fast-moving team building
            AI-native tools that make hiring fairer, faster, and smarter.
          </p>
          <button className="btn-accent" onClick={() => navigate("/apply")}>
            Start AI Interview →
          </button>
        </div>
        <div className="cd-hero-visual">
          <div className="visual-card vc-1">
            <span className="vc-emoji">🤖</span>
            <span>AI evaluates your answers</span>
          </div>
          <div className="visual-card vc-2">
            <span className="vc-emoji">📊</span>
            <span>3 agents score in real time</span>
          </div>
          <div className="visual-card vc-3">
            <span className="vc-emoji">✅</span>
            <span>Instant hiring decision</span>
          </div>
        </div>
      </div>

      <div className="cd-jobs-section">
        <div className="jobs-header">
          <h2>Open Positions</h2>
          <span className="jobs-count">
            {loading ? "Loading…" : `${jobs.length} role${jobs.length !== 1 ? "s" : ""}`}
          </span>
        </div>

        {loading && (
          <div className="jobs-loading">Loading open positions…</div>
        )}

        {!loading && jobs.length === 0 && (
          <div className="jobs-empty">No open positions right now. Check back soon!</div>
        )}

        <div className="jobs-grid">
          {jobs.map((job, i) => (
            <div
              key={job.id}
              className="job-card"
              style={{ animationDelay: `${i * 0.08}s` }}
            >
              <div className="job-top">
                <div>
                  <h3>{job.title}</h3>
                  <span className="job-dept">{job.department}</span>
                </div>
                <div className="job-meta">
                  <span className="chip chip-teal">{job.type}</span>
                  <span className="job-loc">📍 {job.location}</span>
                </div>
              </div>
              <p className="job-desc">{job.description}</p>
              <div className="job-footer">
                <div className="job-tags">
                  {job.tags
                    ? job.tags.split(",").map((t) => (
                        <span key={t} className="tag">{t.trim()}</span>
                      ))
                    : null}
                </div>
                <button
                  className="btn-primary job-apply-btn"
                  onClick={() =>
                    navigate("/apply", { state: { position: job.title } })
                  }
                >
                  Apply
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}