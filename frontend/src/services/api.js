import axios from "axios";
const API = axios.create({ baseURL: "http://localhost:5000" });

export const loginHR = (username, password) =>
  API.post("/api/auth/login", { username, password });

export const applyCandidate = (formData) =>
  API.post("/api/candidates/apply", formData);

export const submitAnswer = (candidateId, answer) =>
  API.post(`/api/candidates/${candidateId}/answers`, { answer });

export const getResults = () =>
  API.get("/api/candidates/filtered");

export const updateCandidateStatus = (sessionId, status) =>
  API.post(`/api/candidates/${sessionId}/status`, { status });

export const getJobs = () =>
  API.get("/api/candidates/jobs");

export const addJob = (job) =>
  API.post("/api/candidates/jobs", job);

export const updateJob = (id, job) =>
  API.put(`/api/candidates/jobs/${id}`, job);

export const deleteJob = (id) =>
  API.delete(`/api/candidates/jobs/${id}`);