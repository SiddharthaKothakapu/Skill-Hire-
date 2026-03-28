import React from "react";
import "../styles/JobCard.css";

const JobCard = ({ job, onApply }) => (
  <div className="job-card">
    <h3>{job.title}</h3>
    <p className="dept">{job.department}</p>
    <p className="desc">{job.description}</p>
    <button className="btn-apply-job" onClick={onApply}>
      Apply Now
    </button>
  </div>
);

export default JobCard;
