"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Square, RotateCcw, Coffee, Zap, Award, Clock } from "lucide-react";
import { useStore } from "@/lib/store";

type SessionPhase = "idle" | "focus" | "break" | "done";

interface SessionLog {
  startTime: string;
  duration: number; // seconds
  avgAttention: number;
  peakAttention: number;
  distractionCount: number;
}

const FOCUS_DURATION = 25 * 60; // 25 min
const BREAK_DURATION = 5 * 60;  // 5 min

export default function FocusSession() {
  const { telemetry } = useStore();
  const { attention } = telemetry;

  const [phase, setPhase] = useState<SessionPhase>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [target, setTarget] = useState(FOCUS_DURATION);
  const [sessions, setSessions] = useState<SessionLog[]>([]);
  const [streak, setStreak] = useState(0);
  const [customMin, setCustomMin] = useState(25);

  // Track attention during session
  const attentionSamples = useRef<number[]>([]);
  const distractionCount = useRef(0);
  const prevAttention = useRef(100);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Detect distractions
  useEffect(() => {
    if (phase !== "focus") return;
    if (prevAttention.current >= 60 && attention < 60) {
      distractionCount.current += 1;
    }
    prevAttention.current = attention;
    attentionSamples.current.push(attention);
  }, [attention, phase]);

  const start = (durationSec: number, p: "focus" | "break") => {
    attentionSamples.current = [];
    distractionCount.current = 0;
    setElapsed(0);
    setTarget(durationSec);
    setPhase(p);
  };

  useEffect(() => {
    if (phase === "idle" || phase === "done") {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    timerRef.current = setInterval(() => {
      setElapsed(prev => {
        const next = prev + 1;
        if (next >= target) {
          clearInterval(timerRef.current!);
          if (phase === "focus") {
            const samples = attentionSamples.current;
            const avg = samples.length ? samples.reduce((a, b) => a + b, 0) / samples.length : 100;
            const peak = samples.length ? Math.max(...samples) : 100;
            const log: SessionLog = {
              startTime: new Date().toLocaleTimeString(),
              duration: target,
              avgAttention: Math.round(avg),
              peakAttention: Math.round(peak),
              distractionCount: distractionCount.current,
            };
            setSessions(prev => [log, ...prev].slice(0, 5));
            setStreak(prev => prev + 1);
          }
          setPhase(phase === "focus" ? "break" : "done");
        }
        return next;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [phase, target]);

  const stop = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setPhase("idle");
    setElapsed(0);
  };

  const remaining = target - elapsed;
  const mm = String(Math.floor(remaining / 60)).padStart(2, "0");
  const ss = String(remaining % 60).padStart(2, "0");
  const pct = elapsed / target;
  const circumference = 2 * Math.PI * 54;

  const phaseColor = {
    idle: "#00e5ff",
    focus: attention >= 75 ? "#39ff14" : attention >= 50 ? "#ff6e00" : "#ff006e",
    break: "#7b2ff7",
    done: "#39ff14",
  }[phase];

  return (
    <section className="py-16 px-6 relative z-10 flex flex-col items-center" id="focus-session">
      <div className="w-full max-w-6xl">
        <div className="text-center mb-10">
          <p className="text-xs font-mono tracking-[0.3em] uppercase mb-3" style={{ color: "var(--accent-cyan)" }}>Focus Engine</p>
          <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-white">
            Pomodoro <span style={{ color: "#7b2ff7" }}>Session</span> Tracker
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Timer Card */}
          <div className="glow-card p-8 flex flex-col items-center justify-center lg:col-span-1 relative overflow-hidden">
            {/* Phase label */}
            <p className="text-xs font-mono tracking-widest uppercase mb-6" style={{ color: phaseColor }}>
              {phase === "idle" ? "Ready to Focus" : phase === "focus" ? "🔥 Focus Session" : phase === "break" ? "☕ Break Time" : "✅ Session Done!"}
            </p>

            {/* Circular progress */}
            <div className="relative w-44 h-44 mb-6">
              <svg viewBox="0 0 120 120" className="w-full h-full transform -rotate-90">
                <circle cx="60" cy="60" r="54" fill="none" stroke="#1a2035" strokeWidth="6" />
                <motion.circle
                  cx="60" cy="60" r="54" fill="none"
                  stroke={phaseColor}
                  strokeWidth="6"
                  strokeDasharray={circumference}
                  animate={{ strokeDashoffset: circumference * (1 - pct) }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  strokeLinecap="round"
                  style={{ filter: `drop-shadow(0 0 8px ${phaseColor})` }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-black font-mono" style={{ color: phaseColor }}>
                  {phase === "idle" ? "--:--" : `${mm}:${ss}`}
                </span>
                {phase !== "idle" && (
                  <span className="text-xs text-slate-500 font-mono mt-1">
                    {Math.round(pct * 100)}%
                  </span>
                )}
              </div>
            </div>

            {/* Streak */}
            {streak > 0 && (
              <div className="flex items-center gap-2 mb-4 px-3 py-1.5 rounded-full" style={{ background: "rgba(255,110,0,0.1)", border: "1px solid rgba(255,110,0,0.3)" }}>
                <Award size={14} style={{ color: "#ff6e00" }} />
                <span className="text-xs font-mono font-bold" style={{ color: "#ff6e00" }}>{streak} sessions today</span>
              </div>
            )}

            {/* Custom duration slider */}
            {phase === "idle" && (
              <div className="w-full mb-4">
                <div className="flex justify-between text-xs font-mono text-slate-500 mb-1">
                  <span>Duration</span>
                  <span style={{ color: "#00e5ff" }}>{customMin} min</span>
                </div>
                <input type="range" min={5} max={60} step={5} value={customMin}
                  onChange={e => setCustomMin(Number(e.target.value))}
                  className="w-full accent-[#00e5ff]" />
              </div>
            )}

            {/* Buttons */}
            <div className="flex gap-3 w-full">
              {phase === "idle" && (
                <button onClick={() => start(customMin * 60, "focus")}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded font-bold text-sm uppercase tracking-wider transition-all"
                  style={{ background: "rgba(57,255,20,0.1)", color: "#39ff14", border: "1px solid rgba(57,255,20,0.3)" }}>
                  <Play size={16} /> Start Focus
                </button>
              )}
              {phase === "break" && (
                <button onClick={() => start(BREAK_DURATION, "break")}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded font-bold text-sm uppercase tracking-wider"
                  style={{ background: "rgba(123,47,247,0.1)", color: "#7b2ff7", border: "1px solid rgba(123,47,247,0.3)" }}>
                  <Coffee size={16} /> Take Break
                </button>
              )}
              {phase === "done" && (
                <button onClick={() => { setPhase("idle"); setElapsed(0); }}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded font-bold text-sm uppercase tracking-wider"
                  style={{ background: "rgba(0,229,255,0.1)", color: "#00e5ff", border: "1px solid rgba(0,229,255,0.3)" }}>
                  <RotateCcw size={16} /> New Session
                </button>
              )}
              {(phase === "focus" || phase === "break") && (
                <button onClick={stop}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded font-bold text-sm uppercase tracking-wider"
                  style={{ background: "rgba(255,0,110,0.1)", color: "#ff006e", border: "1px solid rgba(255,0,110,0.3)" }}>
                  <Square size={16} />
                </button>
              )}
            </div>
          </div>

          {/* Session History */}
          <div className="glow-card p-6 lg:col-span-2 flex flex-col">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
              <Clock size={16} /> Session History
            </h3>

            {sessions.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 text-slate-600">
                <Zap size={32} className="opacity-30" />
                <p className="text-sm font-mono">Complete a session to see your stats here.</p>
              </div>
            ) : (
              <div className="space-y-3 overflow-y-auto max-h-72 custom-scrollbar">
                <AnimatePresence>
                  {sessions.map((s, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="p-4 rounded-lg border border-white/5"
                      style={{ background: "rgba(255,255,255,0.03)" }}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="text-xs font-mono text-slate-500">{s.startTime}</p>
                          <p className="font-bold text-slate-200">{Math.floor(s.duration / 60)}min session</p>
                        </div>
                        <div className="flex gap-2">
                          {[
                            { label: "Avg", val: `${s.avgAttention}%`, color: s.avgAttention >= 75 ? "#39ff14" : s.avgAttention >= 50 ? "#ff6e00" : "#ff006e" },
                            { label: "Peak", val: `${s.peakAttention}%`, color: "#00e5ff" },
                          ].map(stat => (
                            <div key={stat.label} className="text-center px-3 py-1 rounded" style={{ background: `${stat.color}12` }}>
                              <p className="text-[10px] text-slate-500">{stat.label}</p>
                              <p className="text-sm font-black font-mono" style={{ color: stat.color }}>{stat.val}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                      {/* Attention bar */}
                      <div className="w-full h-1.5 rounded-full bg-white/5">
                        <motion.div className="h-full rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${s.avgAttention}%` }}
                          style={{ background: s.avgAttention >= 75 ? "#39ff14" : s.avgAttention >= 50 ? "#ff6e00" : "#ff006e" }}
                        />
                      </div>
                      <p className="text-xs text-slate-600 mt-2 font-mono">
                        {s.distractionCount} distraction{s.distractionCount !== 1 ? "s" : ""} detected
                      </p>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
