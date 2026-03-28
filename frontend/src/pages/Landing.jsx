import React from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Landing.css";

const stats = [
  { value: "3 AI", label: "Evaluation Agents" },
  { value: "100%", label: "Bias-Free Scoring" },
  { value: "<2min", label: "Instant Results" },
];

const features = [
  {
    icon: "⚡",
    title: "Instant AI Evaluation",
    desc: "Three specialized agents score technical skill, communication, and problem-solving in real time.",
  },
  {
    icon: "🎯",
    title: "Precision Matching",
    desc: "Our final agent synthesizes all scores to make a data-driven hiring recommendation.",
  },
  {
    icon: "🔒",
    title: "Fair & Unbiased",
    desc: "Candidates are evaluated purely on merit — no names, no photos, just performance.",
  },
];

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="landing">
      {/* Hero */}
      <section className="hero">
        <div className="hero-bg">
          <div className="orb orb-1" />
          <div className="orb orb-2" />
          <div className="grid-overlay" />
        </div>
        <div className="hero-content">
          <div className="hero-badge">
            <span className="badge-dot" />
            AI-Powered Recruitment Platform
          </div>
          <h1 className="hero-title">
            Hire Smarter.<br />
            <span className="hero-accent">Not Harder.</span>
          </h1>
          <p className="hero-sub">
            SkillHire AI conducts structured interviews, evaluates candidates
            across three dimensions, and surfaces the best talent — automatically.
          </p>
          <div className="hero-actions">
            <button className="btn-accent hero-btn" onClick={() => navigate("/candidate-dashboard")}>
              Browse Openings
            </button>
            <button className="btn-ghost hero-btn" onClick={() => navigate("/login")}>
              HR Portal →
            </button>
          </div>
        </div>

        {/* Floating card */}
        <div className="hero-card">
          <div className="card-label">Live Evaluation</div>
          <div className="card-scores">
            {[
              { label: "Technical", score: 8.4, color: "#00c5a1" },
              { label: "Communication", score: 9.1, color: "#5a4fff" },
              { label: "Problem Solving", score: 7.8, color: "#f5c842" },
            ].map((s) => (
              <div key={s.label} className="score-row">
                <span className="score-label">{s.label}</span>
                <div className="score-bar-track">
                  <div
                    className="score-bar-fill"
                    style={{ width: `${s.score * 10}%`, background: s.color }}
                  />
                </div>
                <span className="score-val">{s.score}</span>
              </div>
            ))}
          </div>
          <div className="card-verdict selected">✓ Candidate Selected</div>
        </div>
      </section>

      {/* Stats */}
      <section className="stats-strip">
        {stats.map((s) => (
          <div key={s.label} className="stat-item">
            <span className="stat-value">{s.value}</span>
            <span className="stat-label">{s.label}</span>
          </div>
        ))}
      </section>

      {/* Features */}
      <section className="features">
        <div className="section-header">
          <p className="section-tag">How It Works</p>
          <h2>Intelligence at every step</h2>
        </div>
        <div className="features-grid">
          {features.map((f) => (
            <div key={f.title} className="feature-card">
              <div className="feature-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="cta-section">
        <div className="cta-box">
          <h2>Ready to find your next hire?</h2>
          <p>Start using SkillHire AI today — no setup required.</p>
          <div className="cta-actions">
            <button className="btn-accent" onClick={() => navigate("/candidate-dashboard")}>
              View Open Roles
            </button>
            <button className="btn-primary" onClick={() => navigate("/login")}>
              Sign In as HR
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}