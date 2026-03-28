import React, { useEffect, useState } from "react";
import { getResults } from "../services/api";
import "../styles/HRDashboard.css";

export default function HRDashboard() {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [activeTab, setActiveTab] = useState({});
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selecting, setSelecting] = useState(null);

  const load = () => {
    setLoading(true);
    getResults()
      .then((res) => setCandidates(res.data))
      .catch(() => alert("Could not load candidates"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const toggleExpand = (id) => setExpanded(expanded === id ? null : id);
  const setTab = (id, t) => setActiveTab((prev) => ({ ...prev, [id]: t }));

  const handleSelect = async (sessionId) => {
    setSelecting(sessionId);
    try {
      await fetch(`http://localhost:5000/api/candidates/${sessionId}/select`, {
        method: "POST",
      });
      setCandidates((prev) =>
        prev.map((c) =>
          c.session_id === sessionId ? { ...c, decision: "selected" } : c
        )
      );
    } catch {
      alert("Failed to select candidate.");
    } finally {
      setSelecting(null);
    }
  };

  const filtered = candidates.filter((c) => {
    const matchSearch =
      c.candidate?.toLowerCase().includes(search.toLowerCase()) ||
      c.position?.toLowerCase().includes(search.toLowerCase()) ||
      c.email?.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "all" || c.decision === filter;
    return matchSearch && matchFilter;
  });

  const counts = {
    all: candidates.length,
    selected: candidates.filter((c) => c.decision === "selected").length,
    review: candidates.filter((c) => c.decision === "review").length,
    rejected: candidates.filter((c) => c.decision === "rejected").length,
    pending: candidates.filter((c) => c.decision === "pending").length,
  };

  if (loading) return <div className="hr-loading">Loading candidates…</div>;

  return (
    <div className="hr-page">
      {/* Header */}
      <div className="hr-header">
        <div>
          <h1>HR Dashboard</h1>
          <p>{candidates.length} candidate{candidates.length !== 1 ? "s" : ""} total</p>
        </div>
        <div className="hr-controls">
          <input
            className="hr-search"
            placeholder="Search by name, role, email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select className="hr-filter" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All ({counts.all})</option>
            <option value="selected">Selected ({counts.selected})</option>
            <option value="review">Review ({counts.review})</option>
            <option value="rejected">Rejected ({counts.rejected})</option>
            <option value="pending">Pending ({counts.pending})</option>
          </select>
          <button className="hr-refresh-btn" onClick={load}>↻ Refresh</button>
        </div>
      </div>

      {filtered.length === 0 && (
        <div className="hr-empty">No candidates found.</div>
      )}

      <div className="hr-list">
        {filtered.map((c) => {
          const isOpen = expanded === c.session_id;
          const tab = activeTab[c.session_id] || "overview";
          const decision = c.decision;
          const isSelected = decision === "selected";
          const isReview = decision === "review";
          const isRejected = decision === "rejected";
          const hasAIFlags = c.ai_flagged > 0;

          return (
            <div
              key={c.session_id}
              className={`hr-card ${
                isSelected ? "card-selected" :
                isReview ? "card-review" :
                isRejected ? "card-rejected" : "card-pending"
              }`}
            >
              {/* Card Header */}
              <div className="hr-card-header" onClick={() => toggleExpand(c.session_id)}>
                <div className="hr-card-left">
                  <div className="hr-avatar">
                    {c.candidate?.[0]?.toUpperCase() || "?"}
                  </div>
                  <div className="hr-card-info">
                    <div className="hr-name-row">
                      <h3>{c.candidate}</h3>
                      {hasAIFlags && (
                        <span className="hr-ai-badge-inline">
                          🤖 {c.ai_flagged} AI flag{c.ai_flagged > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                    <span className="hr-position">{c.position}</span>
                    <span className="hr-meta">{c.email} · {c.phone}</span>
                  </div>
                </div>
                <div className="hr-card-right">
                  <div className="hr-score-circle">
                    <span className="hr-score-num">{c.final_score}</span>
                    <span className="hr-score-denom">/10</span>
                  </div>
                  <span className={`hr-badge ${
                    isSelected ? "badge-selected" :
                    isReview ? "badge-review" :
                    isRejected ? "badge-rejected" : "badge-pending"
                  }`}>
                    {isSelected ? "✓ Selected" :
                     isReview ? "👀 Review" :
                     isRejected ? "✗ Rejected" : "⏳ Pending"}
                  </span>
                  <span className="hr-date">
                    {c.applied_at ? new Date(c.applied_at).toLocaleDateString() : "—"}
                  </span>
                  <span className="hr-chevron">{isOpen ? "▲" : "▼"}</span>
                </div>
              </div>

              {/* Expanded Panel */}
              {isOpen && (
                <div className="hr-card-body">
                  <div className="hr-tabs">
                    {["overview", "resume", "answers"].map((t) => (
                      <button
                        key={t}
                        className={`hr-tab ${tab === t ? "active" : ""}`}
                        onClick={() => setTab(c.session_id, t)}
                      >
                        {t === "overview" ? "📊 Overview" :
                         t === "resume" ? "📄 Resume" : (
                          <>
                            💬 Q&A
                            {hasAIFlags && <span className="tab-ai-dot">●</span>}
                          </>
                        )}
                      </button>
                    ))}
                  </div>

                  {/* Overview Tab */}
                  {tab === "overview" && (
                    <div className="hr-tab-content">
                      {/* AI Warning Banner */}
                      {hasAIFlags && (
                        <div className="hr-ai-warning-banner">
                          <span>🤖</span>
                          <div>
                            <strong>AI Usage Detected</strong>
                            <span>{c.ai_flagged} out of {c.answer_count} answer{c.answer_count > 1 ? "s were" : " was"} flagged as AI-generated. Check the Q&A tab for details.</span>
                          </div>
                        </div>
                      )}

                      <div className="hr-summary-box">
                        <h4>AI Summary</h4>
                        <p>{c.summary || "No summary available."}</p>
                      </div>

                      <div className="hr-stats-row">
                        <div className="hr-stat">
                          <span className="stat-label">Questions Answered</span>
                          <span className="stat-val">{c.answer_count} / 5</span>
                        </div>
                        <div className="hr-stat">
                          <span className="stat-label">Overall Score</span>
                          <span className="stat-val">{c.final_score} / 10</span>
                        </div>
                        <div className="hr-stat">
                          <span className="stat-label">AI Flags</span>
                          <span className={`stat-val ${hasAIFlags ? "text-orange" : "text-green"}`}>
                            {c.ai_flagged} / {c.answer_count}
                          </span>
                        </div>
                        <div className="hr-stat">
                          <span className="stat-label">Decision</span>
                          <span className={`stat-val ${isSelected ? "text-green" : isRejected ? "text-red" : "text-orange"}`}>
                            {decision}
                          </span>
                        </div>
                      </div>

                      {/* HR Select button for review candidates */}
                      {isReview && (
                        <div className="hr-action-row">
                          <p className="hr-action-hint">
                            🎯 Scored <strong>{c.final_score}/10</strong> — above threshold.
                            {hasAIFlags && <span className="hr-action-warn"> ⚠️ Note: {c.ai_flagged} AI flag{c.ai_flagged > 1 ? "s" : ""} detected.</span>}
                          </p>
                          <button
                            className="hr-select-btn"
                            onClick={(e) => { e.stopPropagation(); handleSelect(c.session_id); }}
                            disabled={selecting === c.session_id}
                          >
                            {selecting === c.session_id ? "Selecting…" : "✓ Select Candidate"}
                          </button>
                        </div>
                      )}

                      {isSelected && (
                        <div className="hr-selected-banner">✓ You have selected this candidate.</div>
                      )}
                      {isRejected && (
                        <div className="hr-rejected-banner">✗ Auto-rejected — score below 7/10.</div>
                      )}
                    </div>
                  )}

                  {/* Resume Tab */}
                  {tab === "resume" && (
                    <div className="hr-tab-content">
                      {c.resume ? (
                        <pre className="hr-resume-text">{c.resume}</pre>
                      ) : (
                        <div className="hr-no-resume">No resume uploaded.</div>
                      )}
                    </div>
                  )}

                  {/* Q&A Tab */}
                  {tab === "answers" && (
                    <div className="hr-tab-content">
                      {c.responses && c.responses.length > 0 ? (
                        c.responses.map((r, i) => (
                          <div key={i} className={`hr-qa-item ${r.is_ai ? "qa-ai-flagged" : ""}`}>
                            <div className="hr-qa-question">
                              <span className="qa-num">Q{i + 1}</span>
                              <span>{r.question}</span>
                              {r.is_ai && <span className="qa-ai-tag">🤖 AI</span>}
                            </div>
                            <div className="hr-qa-answer">{r.answer}</div>
                            <div className="hr-qa-score">
                              <span className="qa-score-badge">Score: {r.score}/10</span>
                              <span className="qa-remark">{r.remark}</span>
                            </div>
                            {r.is_ai && (
                              <div className="hr-ai-flag">
                                <span>🤖 AI-Generated Answer Detected</span>
                                <span className="hr-ai-reason">{r.ai_reason}</span>
                              </div>
                            )}
                            {!r.is_ai && (
                              <div className="hr-genuine-flag">✓ Genuine Answer</div>
                            )}
                          </div>
                        ))
                      ) : (
                        <div className="hr-no-resume">No answers recorded yet.</div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}