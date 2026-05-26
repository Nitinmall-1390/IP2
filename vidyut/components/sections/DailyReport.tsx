"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useStore } from "@/lib/store";
import { Share2, Download, Trophy, Target, Zap, BarChart2 } from "lucide-react";

interface DailyStats {
  totalFocusTime: number; // seconds
  avgAttention: number;
  sessionsCompleted: number;
  longestStreak: number; // seconds of continuous focus
  distractionCount: number;
  grade: "S" | "A" | "B" | "C" | "D";
}

function getGrade(avg: number, distractions: number): DailyStats["grade"] {
  if (avg >= 85 && distractions <= 2) return "S";
  if (avg >= 75 && distractions <= 5) return "A";
  if (avg >= 60 && distractions <= 10) return "B";
  if (avg >= 45) return "C";
  return "D";
}

const GRADE_COLORS: Record<string, string> = {
  S: "#00e5ff",
  A: "#39ff14",
  B: "#7b2ff7",
  C: "#ff6e00",
  D: "#ff006e",
};

export default function DailyReport() {
  const { telemetry } = useStore();
  const { attention } = telemetry;

  const [allSamples, setAllSamples] = useState<number[]>([]);
  const [distractionCount, setDistractionCount] = useState(0);
  const [prevAttention, setPrevAttention] = useState(100);
  const [startTime] = useState(() => Date.now());
  const [longestStreak, setLongestStreak] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setAllSamples(prev => [...prev, attention]);
    if (prevAttention >= 60 && attention < 60) setDistractionCount(d => d + 1);
    if (attention >= 70) {
      setCurrentStreak(s => {
        const next = s + 1;
        setLongestStreak(l => Math.max(l, next));
        return next;
      });
    } else {
      setCurrentStreak(0);
    }
    setPrevAttention(attention);
  }, [attention]);

  const sessionDuration = Math.round((Date.now() - startTime) / 1000);
  const avgAttention = allSamples.length
    ? Math.round(allSamples.reduce((a, b) => a + b, 0) / allSamples.length)
    : 0;
  const grade = getGrade(avgAttention, distractionCount);
  const gradeColor = GRADE_COLORS[grade];

  const exportReport = () => {
    const report = {
      date: new Date().toLocaleDateString(),
      sessionDuration: `${Math.floor(sessionDuration / 60)}m ${sessionDuration % 60}s`,
      avgAttention: `${avgAttention}%`,
      grade,
      distractions: distractionCount,
      longestFocusStreak: `${Math.floor(longestStreak)}s`,
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vidyut-report-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  const copyShareText = () => {
    const text = `🧠 My Vidyut Focus Score Today:\nGrade: ${grade} | Avg: ${avgAttention}% | Distractions: ${distractionCount}\nPowered by ESP8266 + IR Attention Monitor`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const stats = [
    { icon: <BarChart2 size={18} />, label: "Session Time", val: `${Math.floor(sessionDuration / 60)}m ${sessionDuration % 60}s`, color: "#00e5ff" },
    { icon: <Target size={18} />, label: "Avg Attention", val: `${avgAttention}%`, color: avgAttention >= 75 ? "#39ff14" : avgAttention >= 50 ? "#ff6e00" : "#ff006e" },
    { icon: <Zap size={18} />, label: "Focus Streak", val: `${longestStreak}s`, color: "#7b2ff7" },
    { icon: <Trophy size={18} />, label: "Distractions", val: String(distractionCount), color: "#ff6e00" },
  ];

  return (
    <section className="py-16 px-6 relative z-10 flex flex-col items-center">
      <div className="w-full max-w-6xl">
        <div className="text-center mb-10">
          <p className="text-xs font-mono tracking-[0.3em] uppercase mb-3" style={{ color: "#ff6e00" }}>Session Analytics</p>
          <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-white">
            Daily <span style={{ color: "#ff6e00" }}>Report</span> Card
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Grade Card */}
          <div className="glow-card p-8 flex flex-col items-center justify-center text-center relative overflow-hidden"
            style={{ borderColor: `${gradeColor}30` }}>
            <div className="absolute inset-0 opacity-5" style={{ background: `radial-gradient(circle at center, ${gradeColor}, transparent 70%)` }} />
            
            <p className="text-xs font-mono uppercase tracking-widest text-slate-500 mb-4">Session Grade</p>

            <motion.div
              key={grade}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-[80px] font-black font-mono leading-none"
              style={{
                color: gradeColor,
                textShadow: `0 0 40px ${gradeColor}60, 0 0 80px ${gradeColor}30`,
              }}
            >
              {grade}
            </motion.div>

            <p className="text-slate-400 text-xs font-mono mt-3">
              {grade === "S" ? "Exceptional Focus" : grade === "A" ? "Great Session" : grade === "B" ? "Good Effort" : grade === "C" ? "Needs Improvement" : "Take a Break"}
            </p>

            {/* Share buttons */}
            <div className="flex gap-2 mt-5 w-full">
              <button onClick={copyShareText}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded text-xs font-mono font-bold uppercase transition-all"
                style={{ background: "rgba(0,229,255,0.1)", color: copied ? "#39ff14" : "#00e5ff", border: "1px solid rgba(0,229,255,0.2)" }}>
                <Share2 size={12} /> {copied ? "Copied!" : "Share"}
              </button>
              <button onClick={exportReport}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded text-xs font-mono font-bold uppercase transition-all"
                style={{ background: "rgba(123,47,247,0.1)", color: "#7b2ff7", border: "1px solid rgba(123,47,247,0.2)" }}>
                <Download size={12} /> Export
              </button>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="md:col-span-2 grid grid-cols-2 gap-4">
            {stats.map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="glow-card p-5 flex flex-col gap-3"
                style={{ borderColor: `${s.color}20` }}
              >
                <div className="flex items-center gap-2">
                  <div style={{ color: s.color }}>{s.icon}</div>
                  <p className="text-xs font-mono uppercase tracking-wider text-slate-500">{s.label}</p>
                </div>
                <p className="text-3xl font-black font-mono" style={{ color: s.color }}>{s.val}</p>
              </motion.div>
            ))}

            {/* Progress toward S-rank */}
            <div className="col-span-2 glow-card p-4">
              <div className="flex justify-between text-xs font-mono text-slate-500 mb-2">
                <span>Progress to S-Rank</span>
                <span style={{ color: "#00e5ff" }}>{avgAttention}% / 85%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/5">
                <motion.div className="h-full rounded-full"
                  animate={{ width: `${Math.min(100, (avgAttention / 85) * 100)}%` }}
                  style={{
                    background: avgAttention >= 85 ? "#00e5ff" : "#7b2ff7",
                    boxShadow: avgAttention >= 85 ? "0 0 8px #00e5ff" : "none",
                  }}
                />
              </div>
              <p className="text-[10px] text-slate-600 mt-1.5 font-mono">
                {avgAttention >= 85 ? "🎉 S-Rank achieved! Excellent focus!" : `Need ${85 - avgAttention}% more avg attention + ≤2 distractions`}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
