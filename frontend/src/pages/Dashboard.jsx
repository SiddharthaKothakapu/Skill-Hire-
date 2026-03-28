import React, { useEffect, useState } from "react";
import "../styles/Dashboard.css";
import CandidateCard from "../components/CandidateCard";

const Dashboard = () => {
  const [candidates, setCandidates] = useState([]);

  useEffect(() => {
    // 🔹 Mock data for now — replace this with API call in future
    const mockCandidates = [
      {
        id: 1,
        name: "Aarav Sharma",
        position: "Frontend Developer",
        score: 88,
        remarks: "Strong JavaScript and React skills, good communication.",
      },
      {
        id: 2,
        name: "Sara Ali",
        position: "Data Scientist",
        score: 91,
        remarks: "Excellent analytical thinking and data processing.",
      },
      {
        id: 3,
        name: "Kunal Mehta",
        position: "Backend Engineer",
        score: 79,
        remarks: "Decent Node.js understanding, needs optimization practice.",
      },
    ];
    setCandidates(mockCandidates);

    // Later: fetchFilteredCandidates() from api.js
    // const res = await getFilteredCandidates();
    // setCandidates(res.data);
  }, []);

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <h1>HR Dashboard</h1>
        <p>View filtered candidates reviewed by the AI system</p>
      </header>

      <div className="candidates-section">
        {candidates.length > 0 ? (
          candidates.map((candidate) => (
            <CandidateCard key={candidate.id} candidate={candidate} />
          ))
        ) : (
          <p className="no-data">No candidates available yet.</p>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
