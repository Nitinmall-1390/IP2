"use client";

import { useRef, useEffect } from "react";
import { motion, useInView } from "framer-motion";
import { GitBranch, BookOpen, Heart, FileText, Cpu } from "lucide-react";

function ParticleCanvas() {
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

    const particles = Array.from({ length: 60 }, () => ({
      x: Math.random() * (canvas.width || 800),
      y: Math.random() * (canvas.height || 200) + (canvas.height || 200),
      r: Math.random() * 2 + 0.5,
      speed: Math.random() * 0.4 + 0.1,
      opacity: Math.random() * 0.5 + 0.1,
      color: Math.random() > 0.5 ? "#00e5ff" : "#39ff14",
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.y -= p.speed;
        p.opacity -= 0.001;
        if (p.y < 0 || p.opacity <= 0) {
          p.y = canvas.height + 10;
          p.x = Math.random() * canvas.width;
          p.opacity = Math.random() * 0.5 + 0.1;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color + Math.floor(p.opacity * 255).toString(16).padStart(2, "0");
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
      className="absolute inset-0 w-full h-full pointer-events-none"
    />
  );
}

export default function Footer() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });

  return (
    <footer
      className="section-wrapper relative pt-24 pb-12 px-6 overflow-hidden"
      aria-label="Site footer"
    >
      {/* Particle fade-out */}
      <div className="absolute inset-0 pointer-events-none">
        <ParticleCanvas />
        {/* Gradient overlay at top to blend with page */}
        <div
          className="absolute top-0 left-0 right-0 h-32"
          style={{ background: "linear-gradient(to bottom, var(--bg-primary), transparent)" }}
        />
      </div>

      {/* Top divider */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-2/3 h-px"
        style={{
          background: "linear-gradient(90deg, transparent, rgba(0,229,255,0.4), transparent)",
          boxShadow: "0 0 20px rgba(0,229,255,0.2)",
        }}
      />

      <div className="relative max-w-6xl mx-auto" ref={ref}>
        {/* Logo + tagline */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7 }}
          className="text-center mb-12"
        >
          <div className="flex items-center justify-center gap-3 mb-4">
            <Cpu size={28} style={{ color: "var(--accent-cyan)" }} />
            <h2
              className="text-2xl font-black uppercase tracking-widest"
              style={{ color: "var(--text-primary)" }}
            >
              Attention Monitor
            </h2>
          </div>
          <p className="font-mono text-xs tracking-[0.3em] uppercase" style={{ color: "var(--text-muted)" }}>
            v1.0 · ESP8266 NodeMCU · IR Blink Detection
          </p>
        </motion.div>

        {/* Links */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="flex flex-wrap justify-center gap-4 mb-16"
        >
          {[
            { icon: <GitBranch size={16} />, label: "GitHub Repo", href: "#" },
            { icon: <BookOpen size={16} />, label: "Documentation", href: "#" },
            { icon: <FileText size={16} />, label: "MIT License", href: "#" },
          ].map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-mono transition-all"
              style={{
                border: "1px solid rgba(0,229,255,0.3)",
                color: "var(--accent-cyan)",
                background: "rgba(0,229,255,0.05)",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.background = "rgba(0,229,255,0.12)";
                (e.currentTarget as HTMLElement).style.boxShadow = "var(--glow-cyan)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.background = "rgba(0,229,255,0.05)";
                (e.currentTarget as HTMLElement).style.boxShadow = "none";
              }}
            >
              {link.icon}
              {link.label}
            </a>
          ))}
        </motion.div>

        {/* Tech stack chips */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ delay: 0.3 }}
          className="flex flex-wrap justify-center gap-2 mb-12"
        >
          {[
            "ESP8266", "Arduino C++", "WebSocket", "mDNS", "OTA", 
            "IR Sensor", "OLED SSD1306", "ArduinoJson", "EEPROM"
          ].map((tech, i) => (
            <motion.span
              key={tech}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={inView ? { opacity: 1, scale: 1 } : {}}
              transition={{ delay: 0.3 + i * 0.04 }}
              className="text-xs font-mono px-3 py-1 rounded-full"
              style={{
                background: "rgba(0,229,255,0.06)",
                border: "1px solid rgba(0,229,255,0.12)",
                color: "var(--text-muted)",
              }}
            >
              {tech}
            </motion.span>
          ))}
        </motion.div>

        {/* Built with love */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ delay: 0.4 }}
          className="text-center"
        >
          <div
            className="flex items-center justify-center gap-2 text-sm font-mono mb-3"
            style={{ color: "var(--text-muted)" }}
          >
            Built with ESP8266
            <Heart
              size={14}
              className="heartbeat"
              fill="#ff006e"
              style={{ color: "#ff006e" }}
            />
            &amp; Next.js
          </div>
          <p className="text-xs" style={{ color: "rgba(148,163,184,0.5)" }}>
            © 2024 Vidyut Systems · MIT License · Open Source
          </p>
        </motion.div>
      </div>
    </footer>
  );
}
