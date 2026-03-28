import React, { useState } from "react";
import { useLocation } from "react-router-dom";
import "../styles/Questions.css";
import { submitAnswers } from "../services/api"; // new api call

const Questions = () => {
  const location = useLocation();
  const { candidateId, questions } = location.state || { candidateId: null, questions: [] };

  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (index, value) => {
    setAnswers((prev) => ({ ...prev, [index]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await submitAnswers(candidateId, answers);
      alert("Answers submitted. The AI will evaluate your responses soon!");
    } catch (err) {
      console.error(err);
      alert("Error submitting answers. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="questions-container">
      <div className="questions-box">
        <h2>AI Analysis Questions</h2>
        <p className="subtitle">Answer thoughtfully. Your responses are analyzed for authenticity.</p>

        {questions.length === 0 ? (
          <p className="loading-msg">Loading questions...</p>
        ) : (
          <form className="questions-form" onSubmit={handleSubmit}>
            {questions.map((q, i) => (
              <div key={i} className="question-block">
                <label>{i + 1}. {q}</label>
                <textarea
                  rows="4"
                  value={answers[i] || ""}
                  onChange={(e) => handleChange(i, e.target.value)}
                  placeholder="Type your answer..."
                  required
                ></textarea>
              </div>
            ))}
            <button type="submit" className="btn-submit" disabled={loading}>
              {loading ? "Submitting..." : "Submit Answers"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default Questions;
