import React, { useEffect, useState } from "react";
import {
  getResults, updateCandidateStatus,
  getJobs, addJob, updateJob, deleteJob
} from "../services/api";
import "../styles/HRDashboard.css";

const EMPTY_JOB = {
  title: "", department: "", type: "Full-time",
  location: "Remote", description: "", tags: "", active: true
};

export default function HRDashboard() {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [expanded, setExpanded]     = useState(null);
  const [activeTab, setActiveTab]   = useState({});
  const [search, setSearch]         = useState("");
  const [filter, setFilter]         = useState("all");
  const [updating, setUpdating]     = useState(null);

  // Jobs
  const [jobs, setJobs]             = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [view, setView]             = useState("candidates"); // "candidates" | "jobs"
  const [jobModal, setJobModal]     = useState(null); // null | "add" | job object
  const [jobForm, setJobForm]       = useState(EMPTY_JOB);
  const [savingJob, setSavingJob]   = useState(false);

  const loadCandidates = () => {
    setLoading(true);
    getResults()
      .then((res) => setCandidates(res.data))
      .catch(() => alert("Could not load candidates"))
      .finally(() => setLoading(false));
  };

  const loadJobs = () => {
    setJobsLoading(true);
    getJobs()
      .then((res) => setJobs(res.data))
      .catch(() => alert("Could not load jobs"))
      .finally(() => setJobsLoading(false));
  };

  useEffect(() => { loadCandidates(); loadJobs(); }, []);

  const toggleExpand = (id) => setExpanded(expanded === id ? null : id);
  const setTab = (id, t) => setActiveTab((prev) => ({ ...prev, [id]: t }));

  // ── Status change ───────────────────────────────────────────────
  const handleStatusChange = async (sessionId, newStatus) => {
    setUpdating(sessionId);
    try {
      await updateCandidateStatus(sessionId, newStatus);
      setCandidates((prev) =>
        prev.map((c) =>
          c.session_id === sessionId ? { ...c, decision: newStatus } : c
        )
      );
    } catch {
      alert("Failed to update status.");
    } finally {
      setUpdating(null);
    }
  };

  // ── Job modal ───────────────────────────────────────────────────
  const openAddJob = () => {
    setJobForm(EMPTY_JOB);
    setJobModal("add");
  };

  const openEditJob = (job) => {
    setJobForm({ ...job });
    setJobModal(job);
  };

  const handleSaveJob = async () => {
    setSavingJob(true);
    try {
      if (jobModal === "add") {
        await addJob(jobForm);
      } else {
        await updateJob(jobModal.id, jobForm);
      }
      await loadJobs();
      setJobModal(null);
    } catch {
      alert("Failed to save job.");
    } finally {
      setSavingJob(false);
    }
  };

  const handleDeleteJob = async (id) => {
    if (!window.confirm("Delete this job role?")) return;
    try {
      await deleteJob(id);
      setJobs((prev) => prev.filter((j) => j.id !== id));
    } catch {
      alert("Failed to delete job.");
    }
  };

  const handleToggleActive = async (job) => {
    try {
      await updateJob(job.id, { ...job, active: !job.active });
      setJobs((prev) =>
        prev.map((j) => j.id === job.id ? { ...j, active: !j.active } : j)
      );
    } catch {
      alert("Failed to update job.");
    }
  };

  // ── Filtered candidates ─────────────────────────────────────────
  const filtered = candidates.filter((c) => {
    const matchSearch =
      c.candidate?.toLowerCase().includes(search.toLowerCase()) ||
      c.position?.toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === "all" || c.decision === filter;
    return matchSearch && matchFilter;
  });

  const counts = {
    all: candidates.length,
    accepted: candidates.filter((c) => c.decision === "accepted").length,
    rejected: candidates.filter((c) => c.decision === "rejected").length,
    pending:  candidates.filter((c) => c.decision === "pending").length,
  };

  return (
    <div className="hr-page">
      {/* Header */}
      <div className="hr-header">
        <div>
          <h1>HR Dashboard</h1>
          <p>{candidates.length} candidate{candidates.length !== 1 ? "s" : ""} total</p>
        </div>
        <div className="hr-controls">
          <div className="hr-view-toggle">
            <button
              className={`hr-view-btn ${view === "candidates" ? "active" : ""}`}
              onClick={() => setView("candidates")}
            >
              👥 Candidates
            </button>
            <button
              className={`hr-view-btn ${view === "jobs" ? "active" : ""}`}
              onClick={() => setView("jobs")}
            >
              💼 Job Roles
            </button>
          </div>
          {view === "candidates" && (
            <>
              <input
                className="hr-search"
                placeholder="Search by name or role…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                className="hr-filter"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">All ({counts.all})</option>
                <option value="accepted">Accepted ({counts.accepted})</option>
                <option value="rejected">Rejected ({counts.rejected})</option>
                <option value="pending">Pending ({counts.pending})</option>
              </select>
              <button className="hr-refresh-btn" onClick={loadCandidates}>↻ Refresh</button>
            </>
          )}
          {view === "jobs" && (
            <button className="hr-add-job-btn" onClick={openAddJob}>
              + Add Role
            </button>
          )}
        </div>
      </div>

      {/* ── CANDIDATES VIEW ── */}
      {view === "candidates" && (
        <>
          {loading && <div className="hr-loading">Loading candidates…</div>}
          {!loading && filtered.length === 0 && (
            <div className="hr-empty">No candidates found.</div>
          )}
          <div className="hr-list">
            {filtered.map((c) => {
              const isOpen    = expanded === c.session_id;
              const tab       = activeTab[c.session_id] || "overview";
              const decision  = c.decision || "pending";
              const isAccepted = decision === "accepted";
              const isRejected = decision === "rejected";
              const isPending  = decision === "pending";

              return (
                <div
                  key={c.session_id}
                  className={`hr-card ${
                    isAccepted ? "card-selected" :
                    isRejected ? "card-rejected" : "card-pending"
                  }`}
                >
                  <div className="hr-card-header" onClick={() => toggleExpand(c.session_id)}>
                    <div className="hr-card-left">
                      <div className="hr-avatar">
                        {c.candidate?.[0]?.toUpperCase() || "?"}
                      </div>
                      <div className="hr-card-info">
                        <h3>{c.candidate}</h3>
                        <span className="hr-position">{c.position}</span>
                      </div>
                    </div>
                    <div className="hr-card-right">
                      <div className="hr-score-circle">
                        <span className="hr-score-num">{c.final_score ?? c.avg_score}</span>
                        <span className="hr-score-denom">/10</span>
                      </div>
                      <span className={`hr-badge ${
                        isAccepted ? "badge-selected" :
                        isRejected ? "badge-rejected" : "badge-pending"
                      }`}>
                        {isAccepted ? "✓ Accepted" :
                         isRejected ? "✗ Rejected" : "⏳ Pending"}
                      </span>
                      <span className="hr-chevron">{isOpen ? "▲" : "▼"}</span>
                    </div>
                  </div>

                  {isOpen && (
                    <div className="hr-card-body">
                      <div className="hr-tabs">
                        {["overview", "answers"].map((t) => (
                          <button
                            key={t}
                            className={`hr-tab ${tab === t ? "active" : ""}`}
                            onClick={() => setTab(c.session_id, t)}
                          >
                            {t === "overview" ? "📊 Overview" : "💬 Q&A"}
                          </button>
                        ))}
                      </div>

                      {tab === "overview" && (
                        <div className="hr-tab-content">
                          <div className="hr-stats-row">
                            <div className="hr-stat">
                              <span className="stat-label">Overall Score</span>
                              <span className="stat-val">{c.final_score ?? c.avg_score} / 10</span>
                            </div>
                            <div className="hr-stat">
                              <span className="stat-label">Position</span>
                              <span className="stat-val">{c.position}</span>
                            </div>
                            <div className="hr-stat">
                              <span className="stat-label">Status</span>
                              <span className={`stat-val ${
                                isAccepted ? "text-green" :
                                isRejected ? "text-red" : "text-orange"
                              }`}>{decision}</span>
                            </div>
                          </div>

                          {/* Status change buttons */}
                          <div className="hr-status-row">
                            <span className="hr-status-label">Change status:</span>
                            <div className="hr-status-btns">
                              <button
                                className={`hr-status-btn btn-accept ${isAccepted ? "active" : ""}`}
                                onClick={(e) => { e.stopPropagation(); handleStatusChange(c.session_id, "accepted"); }}
                                disabled={updating === c.session_id || isAccepted}
                              >
                                ✓ Accept
                              </button>
                              <button
                                className={`hr-status-btn btn-pending ${isPending ? "active" : ""}`}
                                onClick={(e) => { e.stopPropagation(); handleStatusChange(c.session_id, "pending"); }}
                                disabled={updating === c.session_id || isPending}
                              >
                                ⏳ Pending
                              </button>
                              <button
                                className={`hr-status-btn btn-reject ${isRejected ? "active" : ""}`}
                                onClick={(e) => { e.stopPropagation(); handleStatusChange(c.session_id, "rejected"); }}
                                disabled={updating === c.session_id || isRejected}
                              >
                                ✗ Reject
                              </button>
                            </div>
                            {updating === c.session_id && (
                              <span className="hr-updating">Updating…</span>
                            )}
                          </div>
                        </div>
                      )}

                      {tab === "answers" && (
                        <div className="hr-tab-content">
                          {c.agents && c.agents.length > 0 ? (
                            c.agents.map((r, i) => (
                              <div key={i} className="hr-qa-item">
                                <div className="hr-qa-question">
                                  <span className="qa-num">Q{i + 1}</span>
                                  <span>{r.bot}</span>
                                </div>
                                <div className="hr-qa-answer">{r.answer}</div>
                                <div className="hr-qa-score">
                                  <span className="qa-score-badge">Score: {r.score}/10</span>
                                  <span className="qa-remark">{r.remark}</span>
                                </div>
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
        </>
      )}

      {/* ── JOBS VIEW ── */}
      {view === "jobs" && (
        <div className="hr-jobs-section">
          {jobsLoading && <div className="hr-loading">Loading jobs…</div>}
          {!jobsLoading && jobs.length === 0 && (
            <div className="hr-empty">No job roles yet. Click "+ Add Role" to create one.</div>
          )}
          <div className="hr-jobs-grid">
            {jobs.map((job) => (
              <div key={job.id} className={`hr-job-card ${!job.active ? "hr-job-inactive" : ""}`}>
                <div className="hr-job-top">
                  <div>
                    <h3>{job.title}</h3>
                    <span className="hr-job-dept">{job.department}</span>
                  </div>
                  <span className={`hr-job-status ${job.active ? "status-active" : "status-inactive"}`}>
                    {job.active ? "● Active" : "○ Hidden"}
                  </span>
                </div>
                <p className="hr-job-desc">{job.description}</p>
                <div className="hr-job-meta">
                  <span className="hr-job-chip">{job.type}</span>
                  <span className="hr-job-chip">📍 {job.location}</span>
                  {job.tags && job.tags.split(",").map((t) => (
                    <span key={t} className="hr-job-chip hr-job-tag">{t.trim()}</span>
                  ))}
                </div>
                <div className="hr-job-actions">
                  <button
                    className={`hr-job-btn ${job.active ? "btn-hide" : "btn-show"}`}
                    onClick={() => handleToggleActive(job)}
                  >
                    {job.active ? "Hide" : "Show"}
                  </button>
                  <button className="hr-job-btn btn-edit" onClick={() => openEditJob(job)}>
                    ✎ Edit
                  </button>
                  <button className="hr-job-btn btn-delete" onClick={() => handleDeleteJob(job.id)}>
                    🗑 Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── JOB MODAL ── */}
      {jobModal && (
        <div className="hr-modal-overlay" onClick={() => setJobModal(null)}>
          <div className="hr-modal" onClick={(e) => e.stopPropagation()}>
            <h2>{jobModal === "add" ? "Add New Role" : "Edit Role"}</h2>

            <div className="hr-modal-form">
              {[
                { label: "Job Title", key: "title", placeholder: "e.g. Frontend Developer" },
                { label: "Department", key: "department", placeholder: "e.g. Engineering" },
                { label: "Location", key: "location", placeholder: "e.g. Remote" },
                { label: "Tags (comma separated)", key: "tags", placeholder: "e.g. React, TypeScript" },
              ].map(({ label, key, placeholder }) => (
                <div key={key} className="hr-modal-field">
                  <label>{label}</label>
                  <input
                    value={jobForm[key] || ""}
                    onChange={(e) => setJobForm((p) => ({ ...p, [key]: e.target.value }))}
                    placeholder={placeholder}
                  />
                </div>
              ))}

              <div className="hr-modal-field">
                <label>Type</label>
                <select
                  value={jobForm.type || "Full-time"}
                  onChange={(e) => setJobForm((p) => ({ ...p, type: e.target.value }))}
                >
                  <option>Full-time</option>
                  <option>Part-time</option>
                  <option>Contract</option>
                  <option>Internship</option>
                </select>
              </div>

              <div className="hr-modal-field">
                <label>Description</label>
                <textarea
                  rows={4}
                  value={jobForm.description || ""}
                  onChange={(e) => setJobForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Describe the role and responsibilities…"
                />
              </div>

              <div className="hr-modal-field hr-modal-toggle">
                <label>Active (visible to candidates)</label>
                <input
                  type="checkbox"
                  checked={!!jobForm.active}
                  onChange={(e) => setJobForm((p) => ({ ...p, active: e.target.checked }))}
                />
              </div>
            </div>

            <div className="hr-modal-actions">
              <button className="hr-modal-cancel" onClick={() => setJobModal(null)}>
                Cancel
              </button>
              <button
                className="hr-modal-save"
                onClick={handleSaveJob}
                disabled={savingJob || !jobForm.title}
              >
                {savingJob ? "Saving…" : "Save Role"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}