import React, { useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import CandidateDashboard from "./pages/CandidateDashboard";
import ApplyForm from "./pages/ApplyForm";
import Interview from "./pages/Interview";
import HRDashboard from "./pages/HRDashboard";
import AboutCompany from "./pages/AboutCompany";
import "./styles/global.css";

export default function App() {
  const [role, setRole] = useState(null);

  return (
    <BrowserRouter>
      <Navbar role={role} onLogout={() => setRole(null)} />
      <Routes>
        <Route path="/"                   element={<Landing />} />
        <Route path="/about"              element={<AboutCompany />} />
        <Route path="/candidate-dashboard" element={<CandidateDashboard />} />
        <Route path="/apply"              element={<ApplyForm />} />
        <Route path="/interview"          element={<Interview />} />
        <Route path="/login"              element={<Login onLogin={setRole} />} />
        <Route
          path="/hr-dashboard"
          element={role === "hr" ? <HRDashboard /> : <Navigate to="/login" />}
        />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}