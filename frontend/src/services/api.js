import axios from "axios";
const API = axios.create({ baseURL: "http://localhost:5000" });

export const loginHR = (username, password) =>
  API.post("/api/auth/login", { username, password });

export const applyCandidate = (formData) =>
  API.post("/api/candidates/apply", formData);

export const submitAnswer = (candidateId, answer) =>
  API.post(`/api/candidates/${candidateId}/answers`, { answer });

export const getResults = () => API.get("/api/candidates/filtered");