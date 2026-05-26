"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useStore } from "@/lib/store";
import { Sparkles, RefreshCw } from "lucide-react";

type Mood = "hyperfocused" | "focused" | "drifting" | "distracted" | "lost";

interface MoodConfig {
  label: string;
  emoji: string;
  tip: string;
  color: string;
  advice: string;
}

const MOODS: Record<Mood, MoodConfig> = {
  hyperfocused: {
    label: "HYPER FOCUSED",
    emoji: "⚡",
    tip: "You are in the zone!",
    color: "#00e5ff",
    advice: "Excellent! Don't break your flow. Consider starting a focus session.",
  },
  focused: {
    label: "FOCUSED",
    emoji: "🎯",
    tip: "Attention is strong",
    color: "#39ff14",
    advice: "Great focus. Keep your current environment and posture consistent.",
  },
  drifting: {
    label: "DRIFTING",
    emoji: "🌊",
    tip: "Attention starting to slip",
    color: "#ff6e00",
    advice: "Take a 30-second mindful breath. Adjust your posture and blink consciously.",
  },
  distracted: {
    label: "DISTRACTED",
    emoji: "⚠️",
    tip: "Multiple distractions detected",
    color: "#ff006e",
    advice: "Step away from your screen for 2 minutes. Splash water on your face.",
  },
  lost: {
    label: "LOST",
    emoji: "💤",
    tip: "Critical attention loss",
    color: "#ff006e",
    advice: "Time for a break! Stand up, stretch, or take a short walk.",
  },
};

const TIPS_BY_MOOD: Record<Mood, string[]> = {
  hyperfocused: [
    "You're crushing it! 🚀 Flow state detected.",
    "Peak performance — all systems optimal.",
    "IR sensor confirms: eye contact is consistent.",
    "Blink rate is healthy. Keep going.",
  ],
  focused: [
    "Solid focus window. Keep your environment quiet.",
    "Attention is stable. A great time for deep work.",
    "Try to avoid checking your phone.",
    "Your blink rate suggests healthy concentration.",
  ],
  drifting: [
    "Tip: Reduce screen brightness slightly.",
    "Try the 20-20-20 rule: look 20ft away for 20s.",
    "A sip of water can help restore focus.",
    "Consider enabling Brown Noise in the sound engine.",
  ],
  distracted: [
    "Alert: Extended eye-off-screen time detected.",
    "Consider removing phone from your desk.",
    "Try focusing on a single task only.",
    "Take 3 deep breaths and re-anchor to your work.",
  ],
  lost: [
    "Mandatory break recommended.",
    "Fatigue detected — consider a power nap.",
    "Hydrate and step outside for fresh air.",
    "You've been working hard. Rest is productive too.",
  ],
};

function getMood(attention: number): Mood {
  if (attention >= 90) return "hyperfocused";
  if (attention >= 70) return "focused";
  if (attention >= 50) return "drifting";
  if (attention >= 30) return "distracted";
  return "lost";
}

export default function MoodCoach() {
  const { telemetry } = useStore();
  const { attention } = telemetry;

  const [mood, setMood] = useState<Mood>("focused");
  const [tip, setTip] = useState("");
  const [tipIdx, setTipIdx] = useState(0);

  const rotateTip = (m: Mood, idx: number) => {
    const tips = TIPS_BY_MOOD[m];
    setTip(tips[idx % tips.length]);
    setTipIdx(i => i + 1);
  };

  useEffect(() => {
    const m = getMood(attention);
    setMood(m);
    rotateTip(m, tipIdx);
  }, [attention]);

  // Auto-rotate tip every 8s
  useEffect(() => {
    const t = setInterval(() => rotateTip(mood, tipIdx), 8000);
    return () => clearInterval(t);
  }, [mood, tipIdx]);

  const cfg = MOODS[mood];

  return (
    <section className="py-16 px-6 relative z-10 flex flex-col items-center">
      <div className="w-full max-w-6xl">
        <div className="text-center mb-10">
          <p className="text-xs font-mono tracking-[0.3em] uppercase mb-3" style={{ color: cfg.color }}>AI Mood Coach</p>
          <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-white">
            Real-Time <span style={{ color: cfg.color }}>Coaching</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Mood Card */}
          <AnimatePresence mode="wait">
            <motion.div
              key={mood}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.4 }}
              className="glow-card p-8 flex flex-col items-center justify-center text-center min-h-[250px] relative overflow-hidden"
              style={{ borderColor: `${cfg.color}30` }}
            >
              {/* BG glow */}
              <div className="absolute inset-0 opacity-5" style={{ background: `radial-gradient(circle at center, ${cfg.color}, transparent 70%)` }} />
              
              <motion.div
                className="text-6xl mb-4"
                animate={{ scale: [1, 1.15, 1], rotate: [0, 5, -5, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              >
                {cfg.emoji}
              </motion.div>

              <div className="px-4 py-1.5 rounded-full text-xs font-mono font-bold uppercase tracking-widest mb-3"
                style={{ background: `${cfg.color}18`, color: cfg.color, border: `1px solid ${cfg.color}40` }}>
                {cfg.label}
              </div>

              <p className="text-slate-400 text-sm">{cfg.tip}</p>
              <p className="text-2xl font-black font-mono mt-3" style={{ color: cfg.color }}>
                {Math.round(attention)}%
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Advice + Tip */}
          <div className="flex flex-col gap-4">
            {/* Advice */}
            <div className="glow-card p-5 flex-1"
              style={{ borderColor: `${cfg.color}20` }}>
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={14} style={{ color: cfg.color }} />
                <p className="text-xs font-mono uppercase tracking-widest text-slate-500">AI Recommendation</p>
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={mood}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="text-slate-200 text-sm leading-relaxed"
                >
                  {cfg.advice}
                </motion.p>
              </AnimatePresence>
            </div>

            {/* Rotating Tip */}
            <div className="glow-card p-5" style={{ borderColor: `${cfg.color}15` }}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: cfg.color }} />
                  <p className="text-xs font-mono uppercase tracking-widest text-slate-500">Live Insight</p>
                </div>
                <button onClick={() => rotateTip(mood, tipIdx)} className="text-slate-600 hover:text-slate-400 transition-colors">
                  <RefreshCw size={12} />
                </button>
              </div>
              <AnimatePresence mode="wait">
                <motion.p
                  key={tip}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="text-sm font-mono" style={{ color: cfg.color }}
                >
                  {tip}
                </motion.p>
              </AnimatePresence>
            </div>

            {/* Mood spectrum */}
            <div className="glow-card p-4 flex items-center gap-2">
              {(Object.entries(MOODS) as [Mood, MoodConfig][]).map(([m, c]) => (
                <div key={m} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full h-2 rounded-full transition-all"
                    style={{
                      background: c.color,
                      opacity: m === mood ? 1 : 0.2,
                      boxShadow: m === mood ? `0 0 8px ${c.color}` : "none",
                    }} />
                  <span className="text-[8px] font-mono text-slate-600 hidden md:block">{c.emoji}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
