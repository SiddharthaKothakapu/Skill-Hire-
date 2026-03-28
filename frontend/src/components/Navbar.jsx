import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "../styles/Navbar.css";

const Navbar = ({ role, onLogout }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const isHRPage = location.pathname.startsWith("/hr-dashboard") ||
                   location.pathname.startsWith("/login");

  const isCandidatePage = location.pathname.startsWith("/candidate-dashboard") ||
                          location.pathname.startsWith("/about") ||
                          location.pathname.startsWith("/apply") ||
                          location.pathname.startsWith("/interview");

  const handleLogout = () => {
    onLogout();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <div className="nav-logo">
        <Link to="/">SkillHire AI</Link>
      </div>

      <div className="nav-links">
        {/* Landing / unknown pages */}
        {!isCandidatePage && !isHRPage && (
          <>
            <Link to="/candidate-dashboard">Browse Jobs</Link>
            <Link to="/login">HR Login</Link>
          </>
        )}

        {/* Candidate pages */}
        {isCandidatePage && (
          <>
            <Link to="/">Home</Link>
            <Link to="/candidate-dashboard">Browse Jobs</Link>
            <Link to="/about">About</Link>
          </>
        )}

        {/* HR pages */}
        {isHRPage && (
          <>
            <Link to="/">Home</Link>
            <Link to="/hr-dashboard">Dashboard</Link>
            {role === "hr" ? (
              <button className="nav-logout-btn" onClick={handleLogout}>
                Log Out
              </button>
            ) : (
              <Link to="/login">HR Login</Link>
            )}
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;