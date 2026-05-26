"use client";

import { useRef, useEffect } from "react";
import { motion, useScroll, useTransform, useInView } from "framer-motion";
import { Cpu, ChevronDown, Wifi, Activity, ShieldCheck } from "lucide-react";

/* ── Starfield Canvas ─────────────────────────────────────── */
function StarfieldCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const stars = Array.from({ length: 200 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.5 + 0.2,
      a: Math.random(),
      speed: Math.random() * 0.3 + 0.05,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      stars.forEach((s) => {
        s.a += s.speed * 0.01;
        if (s.a > 1) s.a = 0;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 229, 255, ${Math.sin(s.a * Math.PI) * 0.8})`;
        ctx.fill();
      });
      animId = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full"
      style={{ opacity: 0.6 }}
    />
  );
}

/* ── Radar Sweep ──────────────────────────────────────────── */
function RadarSweep() {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <div className="relative w-[600px] h-[600px] opacity-20">
        <svg viewBox="0 0 600 600" className="w-full h-full">
          {[1, 2, 3, 4].map((i) => (
            <circle
              key={i}
              cx="300"
              cy="300"
              r={i * 70}
              fill="none"
              stroke="#00e5ff"
              strokeWidth="0.5"
              opacity="0.5"
            />
          ))}
          <line x1="300" y1="300" x2="300" y2="50" stroke="#00e5ff" strokeWidth="0.5" />
          <line x1="300" y1="300" x2="550" y2="300" stroke="#00e5ff" strokeWidth="0.5" />
          <line x1="300" y1="300" x2="300" y2="550" stroke="#00e5ff" strokeWidth="0.5" />
          <line x1="300" y1="300" x2="50" y2="300" stroke="#00e5ff" strokeWidth="0.5" />
          <g style={{ transformOrigin: "300px 300px", animation: "radarSweep 4s linear infinite" }}>
            <path
              d="M300 300 L300 50 A250 250 0 0 1 550 300 Z"
              fill="url(#radarGrad)"
              opacity="0.4"
            />
          </g>
          <defs>
            <radialGradient id="radarGrad" cx="100%" cy="0%" r="100%">
              <stop offset="0%" stopColor="#00e5ff" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#00e5ff" stopOpacity="0" />
            </radialGradient>
          </defs>
        </svg>
      </div>
    </div>
  );
}

/* ── ESP8266 Chip SVG ─────────────────────────────────────── */
function ChipSilhouette() {
  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center pointer-events-none"
      animate={{ rotate: 360 }}
      transition={{ duration: 80, repeat: Infinity, ease: "linear" }}
    >
      <svg
        viewBox="0 0 400 400"
        className="w-[500px] h-[500px] opacity-10"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect x="80" y="80" width="240" height="240" rx="16" stroke="#00e5ff" strokeWidth="2" />
        <rect x="100" y="100" width="200" height="200" rx="10" fill="#00e5ff" fillOpacity="0.05" stroke="#00e5ff" strokeWidth="1" />
        <rect x="130" y="130" width="140" height="140" rx="6" stroke="#00e5ff" strokeWidth="0.8" strokeDasharray="4 2" />
        {/* Pins left */}
        {[0,1,2,3,4,5,6,7].map(i => (
          <rect key={`l${i}`} x="40" y={115 + i * 25} width="38" height="10" rx="3" fill="#00e5ff" fillOpacity="0.5" />
        ))}
        {/* Pins right */}
        {[0,1,2,3,4,5,6,7].map(i => (
          <rect key={`r${i}`} x="322" y={115 + i * 25} width="38" height="10" rx="3" fill="#00e5ff" fillOpacity="0.5" />
        ))}
        {/* Pins top */}
        {[0,1,2,3,4].map(i => (
          <rect key={`t${i}`} x={120 + i * 35} y="40" width="10" height="38" rx="3" fill="#00e5ff" fillOpacity="0.5" />
        ))}
        {/* Pins bottom */}
        {[0,1,2,3,4].map(i => (
          <rect key={`b${i}`} x={120 + i * 35} y="322" width="10" height="38" rx="3" fill="#00e5ff" fillOpacity="0.5" />
        ))}
        <text x="200" y="205" textAnchor="middle" fill="#00e5ff" fontSize="14" fontFamily="monospace" opacity="0.7">ESP8266</text>
        <text x="200" y="222" textAnchor="middle" fill="#00e5ff" fontSize="9" fontFamily="monospace" opacity="0.5">NodeMCU</text>
      </svg>
    </motion.div>
  );
}

import { useStore } from "@/lib/store";

export default function Hero() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const { isDeviceOnline } = useStore();

  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "20%"]);
  const midY = useTransform(scrollYProgress, [0, 1], ["0%", "50%"]);
  const opacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [1, 1.15]);

  const titleRef = useRef(null);
  const titleInView = useInView(titleRef, { once: true });

  return (
    <section
      ref={ref}
      className="relative h-screen min-h-[700px] flex items-center justify-center overflow-hidden"
      aria-label="Hero section"
    >
      {/* Layer 1 — Deepest — Starfield + Chip */}
      <motion.div
        className="absolute inset-0"
        style={{ y: bgY, scale }}
      >
        <StarfieldCanvas />
        <ChipSilhouette />
      </motion.div>

      {/* Layer 2 — Mid — Radar */}
      <motion.div className="absolute inset-0" style={{ y: midY }}>
        <RadarSweep />
      </motion.div>

      {/* Layer 3 — Foreground — Content */}
      <motion.div
        className="relative z-10 text-center px-6 max-w-5xl mx-auto"
        style={{ opacity }}
        ref={titleRef}
      >
        {/* Overline */}
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={titleInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-xs font-mono tracking-[0.3em] uppercase mb-6"
          style={{ color: "var(--accent-cyan)" }}
        >
          ESP8266 · NodeMCU · Arduino
        </motion.p>

        {/* Main title */}
        <motion.h1
          initial={{ opacity: 0, y: 40 }}
          animate={titleInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black uppercase tracking-tight mb-6 leading-none"
        >
          <span className="text-glow-cyan" style={{ color: "var(--accent-cyan)" }}>ATTENTION</span>
          <br />
          <span style={{ color: "var(--text-primary)" }}>MONITORING</span>
          <br />
          <span style={{ color: "var(--text-muted)" }}>SYSTEM</span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 30 }}
          animate={titleInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, delay: 0.25 }}
          className="text-lg sm:text-xl font-light tracking-wide mb-10 max-w-2xl mx-auto"
          style={{ color: "var(--text-muted)" }}
        >
          ESP8266-Powered Real-Time Distraction Detection via IR Blink Analysis, WiFi Dashboard &amp; Adaptive Alert System
        </motion.p>

        {/* Connection Status & Pills */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={titleInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, delay: 0.4 }}
          className="flex flex-col items-center gap-4 mb-16"
        >
          {/* Live Device Status Indicator */}
          <div 
            className="flex items-center gap-2 px-4 py-2 rounded-full border mb-2 font-mono text-xs transition-colors"
            style={{ 
              borderColor: isDeviceOnline ? "rgba(57,255,20,0.4)" : "rgba(255,255,255,0.1)",
              background: isDeviceOnline ? "rgba(57,255,20,0.05)" : "transparent"
            }}
          >
            <span 
              className="w-2 h-2 rounded-full animate-pulse" 
              style={{ background: isDeviceOnline ? "#39ff14" : "#666" }}
            />
            <span style={{ color: isDeviceOnline ? "#39ff14" : "#888" }}>
              {isDeviceOnline ? "ESP8266 CONNECTED" : "DEVICE OFFLINE (MOCK DATA)"}
            </span>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            {[
              { label: "SENSOR ACTIVE", color: "#39ff14", icon: <Activity size={12} /> },
              { label: "WIFI CONNECTED", color: "#00e5ff", icon: <Wifi size={12} /> },
              { label: "MONITORING", color: "#7b2ff7", icon: <ShieldCheck size={12} /> },
            ].map((pill) => (
              <span
                key={pill.label}
                className="status-pill"
                style={{ color: pill.color, borderColor: pill.color, backgroundColor: `${pill.color}12` }}
              >
                <span className="status-dot" style={{ backgroundColor: pill.color }} />
                {pill.icon}
                {pill.label}
              </span>
            ))}
          </div>
        </motion.div>

        {/* Live Dashboard Action */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={titleInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, delay: 0.5 }}
          className="mb-16"
        >
          <a href="#live-dashboard" className="inline-flex items-center gap-3 px-8 py-4 bg-[#00e5ff]/10 text-[#00e5ff] border border-[#00e5ff]/30 hover:bg-[#00e5ff]/20 hover:scale-105 rounded font-black uppercase tracking-widest transition-all glow-box">
            <Activity size={20} />
            View Live Dashboard
          </a>
        </motion.div>

        {/* Scroll arrow */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={titleInView ? { opacity: 1 } : {}}
          transition={{ delay: 0.7 }}
          className="flex flex-col items-center gap-2"
        >
          <span className="text-xs font-mono tracking-widest" style={{ color: "var(--text-muted)" }}>SCROLL TO EXPLORE</span>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          >
            <ChevronDown size={24} style={{ color: "var(--accent-cyan)" }} />
          </motion.div>
        </motion.div>
      </motion.div>

      {/* Bottom gradient fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 pointer-events-none"
        style={{ background: "linear-gradient(to bottom, transparent, var(--bg-primary))" }} />
    </section>
  );
}
