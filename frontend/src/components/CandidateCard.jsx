import React from "react";
import "../styles/CandidateCard.css";

const CandidateCard = ({ candidate }) => {
  return (
    <div className="candidate-card">
      <div className="card-header">
        <h3>{candidate.name}</h3>
        <span className="position">{candidate.position}</span>
      </div>
      <div className="card-body">
        <p><strong>Score:</strong> {candidate.score}%</p>
        <p><strong>AI Remarks:</strong> {candidate.remarks}</p>
      </div>
      <div className="card-footer">
        <button className="btn-view">View Resume</button>
        <button className="btn-contact">Contact</button>
      </div>
    </div>
  );
};

export default CandidateCard;
