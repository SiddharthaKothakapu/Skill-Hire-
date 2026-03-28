import React from "react";
import { useNavigate } from "react-router-dom";
import "../styles/CandidateDashboard.css";

const jobs = [
  {
    id: 1,
    title: "Frontend Developer",
    department: "Engineering",
    type: "Full-time",
    location: "Remote",
    description:
      "Build modern, high-performance UIs using React, Tailwind, and Vite. Collaborate closely with design and backend teams to ship great products.",
    tags: ["React", "TypeScript", "CSS"],
  },
  {
    id: 2,
    title: "Data Scientist",
    department: "AI Research",
    type: "Full-time",
    location: "Hybrid",
    description:
      "Analyze large datasets, build predictive models, and contribute to the core intelligence behind SkillHire's evaluation systems.",
    tags: ["Python", "ML", "SQL"],
  },
  {
    id: 3,
    title: "Product Designer",
    department: "Design",
    type: "Full-time",
    location: "On-site",
    description:
      "Lead product design sprints from concept to handoff. Shape the visual and interaction language of our hiring platform.",
    tags: ["Figma", "UX Research", "Prototyping"],
  },
  {
    id: 4,
    title: "Backend Engineer",
    department: "Engineering",
    type: "Contract",
    location: "Remote",
    description:
      "Design and build scalable APIs and services in Python/Flask. Own reliability and performance of core interview infrastructure.",
    tags: ["Python", "Flask", "PostgreSQL"],
  },
];

export default function CandidateDashboard() {
  const navigate = useNavigate();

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
          <span className="jobs-count">{jobs.length} roles</span>
        </div>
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
                  {job.tags.map((t) => (
                    <span key={t} className="tag">{t}</span>
                  ))}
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