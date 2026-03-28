import React from "react";
import { useNavigate } from "react-router-dom";
import "../styles/AboutCompany.css";

const values = [
  { icon: "🎯", title: "Merit First", desc: "Every candidate is evaluated solely on skill and performance, never on background or appearance." },
  { icon: "⚡", title: "Speed", desc: "Our AI agents evaluate interviews instantly, so great talent doesn't fall through the cracks." },
  { icon: "🤝", title: "Transparency", desc: "Candidates receive clear scores and remarks, not a black-box decision." },
];

export default function AboutCompany() {
  const navigate = useNavigate();

  return (
    <div className="about-page">
      <div className="about-hero">
        <div className="about-hero-inner">
          <p className="about-tag">About Us</p>
          <h1>Hiring, reimagined<br />with AI</h1>
          <p className="about-lead">
            SkillHire AI is an intelligent recruitment platform that uses agentic AI
            to evaluate candidates fairly and instantly — removing bias, speeding up
            the process, and surfacing the best talent for every role.
          </p>
          <div className="about-hero-actions">
            <button className="btn-accent" onClick={() => navigate("/candidate-dashboard")}>
              See Open Roles
            </button>
            <button className="btn-ghost" onClick={() => navigate("/interview")}>
              Try the Interview
            </button>
          </div>
        </div>
      </div>

      <div className="about-body">
        <section className="about-mission">
          <div className="about-section-label">Our Mission</div>
          <h2>Fairer hiring through intelligent evaluation</h2>
          <p>
            Traditional hiring is slow, inconsistent, and prone to unconscious bias.
            SkillHire AI replaces subjective gut feeling with data — three specialized
            AI agents assess technical skill, communication quality, and problem-solving
            ability on every single candidate, at scale.
          </p>
        </section>

        <section className="about-values">
          <div className="about-section-label">Our Values</div>
          <div className="values-grid">
            {values.map((v) => (
              <div key={v.title} className="value-card">
                <span className="value-icon">{v.icon}</span>
                <h3>{v.title}</h3>
                <p>{v.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="about-how">
          <div className="about-section-label">How It Works</div>
          <div className="how-steps">
            {[
              { step: "01", title: "Candidate applies", desc: "Browse open roles and start the AI-powered interview." },
              { step: "02", title: "AI evaluates", desc: "3 specialized agents score technical skill, communication, and problem solving in real time." },
              { step: "03", title: "Decision made", desc: "A final agent synthesizes all scores and delivers a transparent hiring recommendation." },
              { step: "04", title: "HR reviews", desc: "The HR dashboard shows all candidates, rankings, and detailed score breakdowns." },
            ].map((s) => (
              <div key={s.step} className="how-step">
                <span className="how-step-num">{s.step}</span>
                <div>
                  <h4>{s.title}</h4>
                  <p>{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="about-cta">
          <h2>Ready to get started?</h2>
          <p>Browse open roles and take the AI interview — it only takes 5 minutes.</p>
          <button className="btn-primary" onClick={() => navigate("/candidate-dashboard")}>
            Explore Opportunities →
          </button>
        </div>
      </div>
    </div>
  );
}