import React, { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import "../styles/Interview.css";

const ANSWER_TIME = 90;
const FACE_CHECK_INTERVAL = 3000; // check every 3 seconds
const NO_FACE_GRACE = 5;          // seconds of no-face before reject

export default function Interview() {
  const navigate = useNavigate();
  const location = useLocation();
  const candidateData = location.state || {};

  const [sessionId, setSessionId]             = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [questionNumber, setQuestionNumber]   = useState(0);
  const [totalQuestions, setTotalQuestions]   = useState(5);
  const [phase, setPhase]                     = useState("setup");
  const [liveScores, setLiveScores]           = useState(null);
  const [finalResult, setFinalResult]         = useState(null);
  const [error, setError]                     = useState("");
  const [starting, setStarting]               = useState(false);

  // Camera
  const videoRef  = useRef(null);
  const streamRef = useRef(null);
  const [camState, setCamState] = useState("loading");

  // Face detection
  const canvasRef         = useRef(null);
  const faceCheckRef      = useRef(null);
  const noFaceCounterRef  = useRef(0);
  const [faceDetected, setFaceDetected]     = useState(false);
  const [faceWarning, setFaceWarning]       = useState(false);
  const [personReady, setPersonReady]       = useState(false); // person detected before start

  // Speech
  const recognitionRef = useRef(null);
  const transcriptRef  = useRef("");
  const [transcript, setTranscript] = useState("");

  // Mic visualiser
  const [micLevel, setMicLevel] = useState(0);
  const animFrameRef = useRef(null);
  const audioCtxRef  = useRef(null);
  const micSrcRef    = useRef(null);

  // TTS
  const synthRef = useRef(window.speechSynthesis);

  // Timer
  const [timeLeft, setTimeLeft] = useState(ANSWER_TIME);
  const timerRef = useRef(null);

  // Phase ref for use in callbacks
  const phaseRef = useRef(phase);
  useEffect(() => { phaseRef.current = phase; }, [phase]);

  // ── Camera ─────────────────────────────────────────────────────
  const startCamera = useCallback(async () => {
    setCamState("loading");
    try {
      if (navigator.permissions) {
        const perm = await navigator.permissions.query({ name: "camera" }).catch(() => null);
        if (perm && perm.state === "denied") { setCamState("denied"); return; }
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCamState("ready");
    } catch (err) {
      console.error("Camera error:", err.name, err.message);
      setCamState("denied");
    }
  }, []);

  useEffect(() => {
    startCamera();
    return () => {
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
      synthRef.current?.cancel();
      stopAudio();
      clearInterval(timerRef.current);
      clearInterval(faceCheckRef.current);
      if (recognitionRef.current) try { recognitionRef.current.abort(); } catch {}
    };
  }, [startCamera]);

  useEffect(() => {
    if (camState === "ready" && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [camState]);

  // ── Face Detection ──────────────────────────────────────────────
  // Uses pixel brightness analysis — detects skin-tone presence in center zone
  const detectFace = useCallback(() => {
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2) return false;

    const W = 320, H = 240;
    canvas.width  = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, W, H);

    // Sample the center 40% of the frame (where face would be)
    const x0 = Math.floor(W * 0.3), y0 = Math.floor(H * 0.1);
    const x1 = Math.floor(W * 0.7), y1 = Math.floor(H * 0.7);
    const data = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data;

    let skinPixels = 0;
    const total = (x1 - x0) * (y1 - y0);

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      // Broad skin tone detection across multiple ethnicities
      const isSkin = (
        r > 60 && g > 30 && b > 15 &&
        r > g && r > b &&
        Math.abs(r - g) > 10 &&
        r - b > 20 &&
        r < 250
      );
      if (isSkin) skinPixels++;
    }

    const skinRatio = skinPixels / total;
    return skinRatio > 0.06; // at least 6% skin pixels = person present
  }, []);

  // Start face monitoring (called after interview begins)
  const startFaceMonitoring = useCallback(() => {
    noFaceCounterRef.current = 0;
    faceCheckRef.current = setInterval(() => {
      const found = detectFace();
      setFaceDetected(found);

      if (!found) {
        noFaceCounterRef.current += 1;
        const secondsMissing = noFaceCounterRef.current * (FACE_CHECK_INTERVAL / 1000);

        if (secondsMissing >= NO_FACE_GRACE) {
          // Auto-reject
          clearInterval(faceCheckRef.current);
          clearInterval(timerRef.current);
          stopAudio();
          if (recognitionRef.current) try { recognitionRef.current.abort(); } catch {}
          synthRef.current?.cancel();
          speak("Camera turned off. Interview has been terminated.");
          setFinalResult({
            final_score: 0,
            decision: "rejected",
            summary: "Interview terminated: candidate turned off camera during the interview."
          });
          setPhase("done");
        } else {
          setFaceWarning(true);
        }
      } else {
        noFaceCounterRef.current = 0;
        setFaceWarning(false);
      }
    }, FACE_CHECK_INTERVAL);
  }, [detectFace]);

  // Check for person on setup screen (must detect face before Start is enabled)
  useEffect(() => {
    if (camState !== "ready" || phase !== "setup") return;
    const checkInterval = setInterval(() => {
      const found = detectFace();
      setPersonReady(found);
    }, 1000);
    return () => clearInterval(checkInterval);
  }, [camState, phase, detectFace]);

  // ── Mic analyser ───────────────────────────────────────────────
  const startAudio = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      micSrcRef.current = stream;
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const an  = ctx.createAnalyser();
      an.fftSize = 256;
      an.smoothingTimeConstant = 0.7;
      src.connect(an);
      const buf = new Uint8Array(an.frequencyBinCount);
      const tick = () => {
        an.getByteFrequencyData(buf);
        const avg = buf.slice(0, 64).reduce((a, b) => a + b, 0) / 64;
        setMicLevel(Math.min(100, avg * 1.4));
        animFrameRef.current = requestAnimationFrame(tick);
      };
      animFrameRef.current = requestAnimationFrame(tick);
    } catch { /* silent */ }
  };

  const stopAudio = () => {
    cancelAnimationFrame(animFrameRef.current);
    if (audioCtxRef.current) try { audioCtxRef.current.close(); } catch {}
    if (micSrcRef.current) micSrcRef.current.getTracks().forEach((t) => t.stop());
    setMicLevel(0);
  };

  // ── TTS ─────────────────────────────────────────────────────────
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
      u.onend   = () => { onEnd?.(); };
      u.onerror = () => { onEnd?.(); };
      synthRef.current.speak(u);
    };
    if (synthRef.current.getVoices().length) fire();
    else { synthRef.current.onvoiceschanged = () => { synthRef.current.onvoiceschanged = null; fire(); }; }
  }, []);

  // ── Start interview ─────────────────────────────────────────────
  const startInterview = async () => {
    setStarting(true); setError("");
    try {
      const fd = new FormData();
      fd.append("fullName", candidateData.fullName || "Candidate");
      fd.append("position", candidateData.position || "General");
      fd.append("email",    candidateData.email    || "");
      fd.append("phone",    candidateData.phone    || "");
      if (candidateData.resume) fd.append("resume", candidateData.resume);

      const res  = await fetch("http://localhost:5000/api/candidates/apply", { method: "POST", body: fd });
      const data = await res.json();

      setSessionId(data.candidateId);
      setCurrentQuestion(data.question);
      setQuestionNumber(data.questionNumber);
      setTotalQuestions(data.totalQuestions);

      // Start face monitoring once interview begins
      startFaceMonitoring();
      askQuestion(data.question);
    } catch {
      setError("Cannot reach backend. Make sure Flask is running on port 5000.");
    } finally { setStarting(false); }
  };

  // ── Ask question ────────────────────────────────────────────────
  const askQuestion = (q) => {
    setPhase("speaking");
    transcriptRef.current = "";
    setTranscript("");
    speak(q, () => beginListening());
  };

  // ── Speech recognition ──────────────────────────────────────────
  const beginListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setError("Speech recognition not supported. Use Chrome or Edge."); return; }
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

    rec.onend = () => {
      if (recognitionRef.current === rec && phaseRef.current === "listening") {
        try { rec.start(); } catch {}
      }
    };

    recognitionRef.current = rec;
    try { rec.start(); } catch (err) { setError("Could not start mic: " + err.message); }
  };

  // ── Submit answer ───────────────────────────────────────────────
  const doSubmit = useCallback(async (forcedText, recRef) => {
    clearInterval(timerRef.current);
    stopAudio();
    const rec = recRef || recognitionRef.current;
    recognitionRef.current = null;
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
        clearInterval(faceCheckRef.current); // stop face monitoring when done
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
  }, [sessionId, currentQuestion, speak]);

  const handleDoneEarly = () => {
    clearInterval(timerRef.current);
    doSubmit(transcriptRef.current, recognitionRef.current);
  };

  // Timer ring
  const R = 24, C = 2 * Math.PI * R;
  const pct = timeLeft / ANSWER_TIME;
  const timerColor = timeLeft > 30 ? "#2563eb" : timeLeft > 10 ? "#f59e0b" : "#ef4444";

  // Waveform bars
  const bars = Array.from({ length: 12 }, (_, i) => {
    const threshold = (i / 12) * 100;
    const active = micLevel > threshold;
    return Math.min(36, active ? 8 + (micLevel - threshold) * 0.5 : 4);
  });

  // ── Camera denied ───────────────────────────────────────────────
  if (camState === "denied") {
    return (
      <div className="iv-fullpage">
        <div className="iv-card iv-center-card" style={{ maxWidth: 480, gap: 16 }}>
          <div style={{ fontSize: 48 }}>📷</div>
          <h2 className="iv-title">Camera Access Needed</h2>
          <p className="iv-subtitle">
            Your browser blocked camera access. To fix this:
          </p>
          <ol className="iv-fix-steps">
            <li>Click the <strong>camera icon</strong> 📷 in your browser's address bar</li>
            <li>Select <strong>"Always allow"</strong> for localhost</li>
            <li>Click <strong>Reload</strong> below</li>
          </ol>
          <button className="iv-btn" onClick={() => window.location.reload()}>
            Reload Page
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="iv-root">
      {/* Hidden canvas for face detection */}
      <canvas ref={canvasRef} style={{ display: "none" }} />

      {/* Camera PiP */}
      <div className={`iv-pip ${camState === "ready" ? "" : "iv-pip--loading"}`}>
        <video ref={videoRef} autoPlay muted playsInline className="iv-pip-video" />
        <div className={`iv-pip-dot ${faceWarning ? "iv-pip-dot--warn" : ""}`}>
          {phase === "setup"
            ? personReady ? "● Person detected" : "⟳ Looking for you…"
            : faceWarning
            ? "⚠ Face not detected!"
            : camState === "ready" ? "● Live" : "⟳ Camera…"}
        </div>
      </div>

      {/* Face warning banner during interview */}
      {faceWarning && phase !== "setup" && phase !== "done" && (
        <div className="iv-face-warning">
          ⚠️ Face not detected — please stay in frame or the interview will be terminated
        </div>
      )}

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

            {/* Person detection status */}
            <div className={`iv-person-status ${personReady ? "iv-person-status--ok" : "iv-person-status--waiting"}`}>
              {personReady
                ? "✓ Person detected — you're good to go!"
                : "⟳ Make sure your face is visible in the camera…"}
            </div>

            {camState === "loading" && (
              <p className="iv-cam-waiting">⟳ Waiting for camera permission…</p>
            )}
            {error && <p className="iv-error">{error}</p>}
            <button
              className="iv-btn"
              onClick={startInterview}
              disabled={camState !== "ready" || starting || !personReady}
            >
              {starting
                ? <span className="iv-spinner" />
                : !personReady
                ? "Waiting for face detection…"
                : "Start Interview →"}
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
                <div key={i} className="iv-ai-bar"
                  style={{ animationDelay: `${i * 0.09}s`, "--bh": `${h * 6}px` }} />
              ))}
              <span>AI is reading the question…</span>
            </div>
          </div>
        )}

        {/* ── LISTENING ── */}
        {phase === "listening" && (
          <div className="iv-card iv-listen-card">
            <div className="iv-listen-top">
              <div className="iv-q-meta">Q {questionNumber} / {totalQuestions}</div>
              <div className="iv-timer">
                <svg width="64" height="64" viewBox="0 0 64 64" style={{ display: "block" }}>
                  <circle cx="32" cy="32" r={R} fill="none" stroke="#e5e7eb" strokeWidth="5" />
                  <circle cx="32" cy="32" r={R} fill="none" stroke={timerColor} strokeWidth="5"
                    strokeDasharray={`${C * pct} ${C}`} strokeLinecap="round"
                    transform="rotate(-90 32 32)"
                    style={{ transition: "stroke-dasharray 1s linear, stroke 0.4s" }} />
                </svg>
                <span className="iv-timer-num" style={{ color: timerColor }}>{timeLeft}</span>
              </div>
            </div>

            <p className="iv-question">{currentQuestion}</p>

            <div className="iv-mic-wrap">
              <div className="iv-mic-icon-wrap">
                <div className="iv-mic-ripple"
                  style={{ opacity: micLevel > 5 ? 1 : 0.3, transform: `scale(${1 + micLevel / 200})` }} />
                <div className="iv-mic-btn">🎤</div>
              </div>
              <div className="iv-waveform">
                {bars.map((h, i) => (
                  <div key={i} className="iv-wave-bar"
                    style={{ height: `${h}px`, background: micLevel > (i / 12) * 100 ? "#2563eb" : "#d1d5db" }} />
                ))}
              </div>
            </div>

            <div className="iv-transcript">
              {transcript
                ? <span>{transcript}</span>
                : <span className="iv-transcript--empty">Your answer will appear here as you speak…</span>}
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