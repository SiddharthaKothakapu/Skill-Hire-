import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "../styles/Interview.css";

const ANSWER_TIME = 90;

export default function Interview() {
  const navigate = useNavigate();
  const location = useLocation();
  const candidateData = location.state || {};

  const [sessionId, setSessionId]             = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [questionNumber, setQuestionNumber]   = useState(0);
  const [totalQuestions, setTotalQuestions]   = useState(5);
  const [phase, setPhase]                     = useState("setup");
  // phases: setup | speaking | listening | processing | scored | done
  const [liveScores, setLiveScores]   = useState(null);
  const [finalResult, setFinalResult] = useState(null);
  const [error, setError]             = useState("");
  const [starting, setStarting]       = useState(false);

  // Camera
  const videoRef  = useRef(null);
  const streamRef = useRef(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState("");

  // Speech recognition
  const recognitionRef = useRef(null);
  const transcriptRef  = useRef("");
  const [transcript, setTranscript] = useState("");

  // Mic level visualiser (Web Audio)
  const [micLevel, setMicLevel]     = useState(0);  // 0–100
  const analyserRef  = useRef(null);
  const animFrameRef = useRef(null);
  const audioCtxRef  = useRef(null);
  const micSrcRef    = useRef(null);

  // TTS
  const synthRef    = useRef(window.speechSynthesis);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Timer
  const [timeLeft, setTimeLeft] = useState(ANSWER_TIME);
  const timerRef = useRef(null);

  // ── Camera ────────────────────────────────────────────────────
  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" }, audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraReady(true);
    } catch {
      setCameraError("Camera access is required. Please allow camera access in your browser and reload.");
    }
  }, []);

  useEffect(() => {
    startCamera();
    return () => {
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
      synthRef.current?.cancel();
      stopAudio();
      clearInterval(timerRef.current);
      if (recognitionRef.current) try { recognitionRef.current.abort(); } catch {}
    };
  }, [startCamera]);

  // ── Mic analyser (separate stream, just for visualisation) ────
  const startAudio = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      micSrcRef.current = stream;
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      audioCtxRef.current = ctx;
      const src     = ctx.createMediaStreamSource(stream);
      const an      = ctx.createAnalyser();
      an.fftSize    = 256;
      an.smoothingTimeConstant = 0.7;
      src.connect(an);
      analyserRef.current = an;
      const buf = new Uint8Array(an.frequencyBinCount);
      const tick = () => {
        an.getByteFrequencyData(buf);
        const avg = buf.slice(0, 64).reduce((a, b) => a + b, 0) / 64;
        setMicLevel(Math.min(100, avg * 1.4));
        animFrameRef.current = requestAnimationFrame(tick);
      };
      animFrameRef.current = requestAnimationFrame(tick);
    } catch { /* visualiser fails silently */ }
  };

  const stopAudio = () => {
    cancelAnimationFrame(animFrameRef.current);
    if (audioCtxRef.current) try { audioCtxRef.current.close(); } catch {}
    if (micSrcRef.current) micSrcRef.current.getTracks().forEach((t) => t.stop());
    setMicLevel(0);
  };

  // ── TTS ───────────────────────────────────────────────────────
  const speak = useCallback((text, onEnd) => {
    const fire = () => {
      synthRef.current.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.92; u.pitch = 1; u.volume = 1;
      const voices = synthRef.current.getVoices();
      const v = voices.find((v) =>
        v.lang === "en-US" && /Google|Natural|Samantha|Karen|Daniel/.test(v.name)
      ) || voices.find((v) => v.lang.startsWith("en"));
      if (v) u.voice = v;
      u.onstart = () => setIsSpeaking(true);
      u.onend   = () => { setIsSpeaking(false); onEnd?.(); };
      u.onerror = () => { setIsSpeaking(false); onEnd?.(); };
      synthRef.current.speak(u);
    };
    if (synthRef.current.getVoices().length) fire();
    else { synthRef.current.onvoiceschanged = () => { synthRef.current.onvoiceschanged = null; fire(); }; }
  }, []);

  // ── Start interview ───────────────────────────────────────────
  const startInterview = async () => {
    if (!cameraReady) return;
    setStarting(true); setError("");
    try {
      const fd = new FormData();
      fd.append("fullName",  candidateData.fullName  || "Candidate");
      fd.append("position",  candidateData.position  || "General");
      fd.append("email",     candidateData.email     || "");
      fd.append("phone",     candidateData.phone     || "");
      if (candidateData.resume) fd.append("resume", candidateData.resume);

      const res  = await fetch("http://localhost:5000/api/candidates/apply", { method: "POST", body: fd });
      const data = await res.json();

      setSessionId(data.candidateId);
      setCurrentQuestion(data.question);
      setQuestionNumber(data.questionNumber);
      setTotalQuestions(data.totalQuestions);
      askQuestion(data.question);
    } catch {
      setError("Cannot reach backend. Make sure Flask is running on port 5000.");
    } finally { setStarting(false); }
  };

  // ── Ask a question ────────────────────────────────────────────
  const askQuestion = (q) => {
    setPhase("speaking");
    transcriptRef.current = "";
    setTranscript("");
    speak(q, () => beginListening());
  };

  // ── Speech recognition ────────────────────────────────────────
  const beginListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setError("Speech recognition not supported. Use Chrome or Edge.");
      return;
    }
    if (recognitionRef.current) try { recognitionRef.current.abort(); } catch {}

    const rec = new SR();
    rec.continuous     = true;
    rec.interimResults = true;
    rec.lang           = "en-US";

    let finalText = "";

    rec.onstart = () => {
      setPhase("listening");
      setTimeLeft(ANSWER_TIME);
      startAudio();
      let t = ANSWER_TIME;
      clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        t--;
        setTimeLeft(t);
        if (t <= 0) { clearInterval(timerRef.current); doSubmit(finalText, rec); }
      }, 1000);
    };

    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0].transcript + " ";
        else interim = e.results[i][0].transcript;
      }
      const combined = finalText + interim;
      transcriptRef.current = combined;
      setTranscript(combined);
    };

    rec.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      setError("Mic error: " + e.error);
    };

    // Keep recognition running if it stops unexpectedly during listening
    rec.onend = () => {
      // Only auto-restart if we're still in the listening phase
      if (phase === "listening" && recognitionRef.current === rec) {
        try { rec.start(); } catch {}
      }
    };

    recognitionRef.current = rec;
    try { rec.start(); }
    catch (err) { setError("Could not start mic: " + err.message); }
  };

  // ── Submit answer ─────────────────────────────────────────────
  const doSubmit = useCallback(async (forcedText, recRef) => {
    clearInterval(timerRef.current);
    stopAudio();
    const rec = recRef || recognitionRef.current;
    recognitionRef.current = null;          // prevent onend restart
    if (rec) try { rec.abort(); } catch {}

    const answer = (forcedText !== undefined ? forcedText : transcriptRef.current).trim()
      || "[No answer provided]";

    setPhase("processing");

    try {
      const res  = await fetch(
        `http://localhost:5000/api/candidates/${sessionId}/answers`,
        {
          method:  "POST",
          headers: { "Content-Type": "application/json" },
          body:    JSON.stringify({ answer, question: currentQuestion }),
        }
      );
      const data = await res.json();

      if (data.status === "next") {
        setLiveScores(data.scores);
        setPhase("scored");
        const avg = Math.round(
          Object.values(data.scores).reduce((a, v) => a + v.score, 0) /
          Object.keys(data.scores).length
        );
        speak(`Score: ${avg} out of 10. Next question coming up.`);
        setTimeout(() => {
          setCurrentQuestion(data.nextQuestion);
          setQuestionNumber(data.questionNumber);
          setLiveScores(null);
          askQuestion(data.nextQuestion);
        }, 3500);
      } else {
        setFinalResult(data.final_result);
        setPhase("done");
        const s = data.final_result?.final_score;
        const d = data.final_result?.decision;
        speak(
          d === "rejected"
            ? `Interview complete. Your score was ${s} out of 10. Thank you for your time.`
            : `Interview complete. Score: ${s} out of 10. You have been shortlisted for HR review.`
        );
      }
    } catch {
      setError("Failed to submit answer. Check backend.");
      setPhase("listening");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, currentQuestion, speak]);

  const handleDoneEarly = () => {
    clearInterval(timerRef.current);
    doSubmit(transcriptRef.current, recognitionRef.current);
  };

  // ── Timer ring values ─────────────────────────────────────────
  const R = 24;
  const C = 2 * Math.PI * R;
  const pct = timeLeft / ANSWER_TIME;
  const timerColor = timeLeft > 30 ? "#2563eb" : timeLeft > 10 ? "#f59e0b" : "#ef4444";

  // ── Mic bar heights (12 bars driven by micLevel) ───────────────
  const bars = Array.from({ length: 12 }, (_, i) => {
    const threshold = (i / 12) * 100;
    const active    = micLevel > threshold;
    const height    = active ? 8 + (micLevel - threshold) * 0.5 : 4;
    return Math.min(36, height);
  });

  // ── Camera blocked ────────────────────────────────────────────
  if (cameraError) {
    return (
      <div className="iv-fullpage">
        <div className="iv-card iv-blocker-card">
          <div style={{ fontSize: 48 }}>📷</div>
          <h2>Camera Required</h2>
          <p>{cameraError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="iv-root">
      {/* Camera PiP — top right, always visible */}
      <div className={`iv-pip ${cameraReady ? "" : "iv-pip--off"}`}>
        <video ref={videoRef} autoPlay muted playsInline className="iv-pip-video" />
        <div className="iv-pip-dot">{cameraReady ? "● Live" : "No camera"}</div>
      </div>

      {/* Progress bar */}
      {phase !== "setup" && phase !== "done" && (
        <div className="iv-progress">
          <div className="iv-progress-fill" style={{ width: `${(questionNumber / totalQuestions) * 100}%` }} />
        </div>
      )}

      <div className="iv-fullpage">

        {/* ── SETUP ── */}
        {phase === "setup" && (
          <div className="iv-card">
            <span className="iv-chip">AI Interview</span>
            <h1 className="iv-title">Ready to start?</h1>
            <p className="iv-subtitle">
              You're applying for <strong>{candidateData.position || "this role"}</strong>.
              The AI will speak each question — answer verbally, no typing needed.
            </p>
            <ul className="iv-list">
              <li>📷 Camera must stay on throughout</li>
              <li>🎤 Speak clearly — {ANSWER_TIME} seconds per question</li>
              <li>🤖 Scores technical, communication &amp; problem-solving</li>
            </ul>
            {error && <p className="iv-error">{error}</p>}
            <button
              className="iv-btn"
              onClick={startInterview}
              disabled={!cameraReady || starting}
            >
              {starting ? <span className="iv-spinner" /> : cameraReady ? "Start Interview →" : "Waiting for camera…"}
            </button>
          </div>
        )}

        {/* ── SPEAKING ── */}
        {phase === "speaking" && (
          <div className="iv-card">
            <div className="iv-q-meta">Question {questionNumber} of {totalQuestions}</div>
            <p className="iv-question">{currentQuestion}</p>
            <div className="iv-ai-speaking">
              {[1,2,3,4,5,4,3,2,1].map((h, i) => (
                <div key={i} className="iv-ai-bar" style={{ animationDelay: `${i * 0.09}s`, "--bh": `${h * 6}px` }} />
              ))}
              <span>AI is reading the question…</span>
            </div>
          </div>
        )}

        {/* ── LISTENING ── */}
        {phase === "listening" && (
          <div className="iv-card iv-listen-card">
            {/* Header */}
            <div className="iv-listen-top">
              <div className="iv-q-meta">Q {questionNumber} / {totalQuestions}</div>
              <div className="iv-timer">
                <svg width="64" height="64" viewBox="0 0 64 64" style={{ display: "block" }}>
                  <circle cx="32" cy="32" r={R} fill="none" stroke="#e5e7eb" strokeWidth="5" />
                  <circle
                    cx="32" cy="32" r={R}
                    fill="none"
                    stroke={timerColor}
                    strokeWidth="5"
                    strokeDasharray={`${C * pct} ${C}`}
                    strokeLinecap="round"
                    transform="rotate(-90 32 32)"
                    style={{ transition: "stroke-dasharray 1s linear, stroke 0.4s" }}
                  />
                </svg>
                <span className="iv-timer-num" style={{ color: timerColor }}>{timeLeft}</span>
              </div>
            </div>

            <p className="iv-question">{currentQuestion}</p>

            {/* Mic visualiser */}
            <div className="iv-mic-wrap">
              <div className="iv-mic-icon-wrap">
                <div className="iv-mic-ripple" style={{ opacity: micLevel > 5 ? 1 : 0.3, transform: `scale(${1 + micLevel / 200})` }} />
                <div className="iv-mic-btn">🎤</div>
              </div>
              <div className="iv-waveform">
                {bars.map((h, i) => (
                  <div
                    key={i}
                    className="iv-wave-bar"
                    style={{ height: `${h}px`, background: micLevel > (i / 12) * 100 ? "#2563eb" : "#d1d5db" }}
                  />
                ))}
              </div>
            </div>

            {/* Live transcript */}
            <div className="iv-transcript">
              {transcript
                ? <span>{transcript}</span>
                : <span className="iv-transcript--empty">Your answer will appear here as you speak…</span>
              }
            </div>

            <button className="iv-btn" onClick={handleDoneEarly}>Done answering ✓</button>
            {error && <p className="iv-error">{error}</p>}
          </div>
        )}

        {/* ── PROCESSING ── */}
        {phase === "processing" && (
          <div className="iv-card iv-center-card">
            <div className="iv-spinner-lg" />
            <p className="iv-subtitle">Analysing your answer…</p>
          </div>
        )}

        {/* ── SCORED ── */}
        {phase === "scored" && liveScores && (
          <div className="iv-card">
            <p className="iv-scored-heading">Answer evaluated</p>
            <div className="iv-scores">
              {Object.entries(liveScores).map(([key, val]) => (
                <div key={key} className="iv-score-cell">
                  <div className="iv-score-top">
                    <span>{key === "technical" ? "⚙️" : key === "communication" ? "💬" : "🧠"}</span>
                    <span className="iv-score-key">{key}</span>
                    <span className="iv-score-val">{val.score}<small>/10</small></span>
                  </div>
                  <p className="iv-score-remark">{val.remark}</p>
                </div>
              ))}
            </div>
            <p className="iv-next-hint">Next question in a moment…</p>
          </div>
        )}

        {/* ── DONE ── */}
        {phase === "done" && finalResult && (
          <div className="iv-card iv-done-card">
            <div className={`iv-result-badge ${finalResult.decision === "rejected" ? "iv-badge--red" : "iv-badge--green"}`}>
              {finalResult.decision === "rejected" ? "Not shortlisted" : "Shortlisted ✓"}
            </div>
            <h2 className="iv-title">Interview complete</h2>
            <div className="iv-final-score">
              <span className="iv-score-big">{finalResult.final_score ?? "—"}</span>
              <span className="iv-score-denom">/10</span>
            </div>
            <p className="iv-subtitle">
              {finalResult.decision === "rejected"
                ? "Thank you for your time. We'll review all applications and be in touch."
                : "Great work! An HR representative will review your profile and contact you for next steps."}
            </p>
            <button className="iv-btn iv-btn--outline" onClick={() => navigate("/")}>Return home</button>
          </div>
        )}
      </div>
    </div>
  );
}