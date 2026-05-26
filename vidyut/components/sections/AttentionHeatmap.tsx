"use client";

import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { TrendingUp, TrendingDown, Minus, Brain } from "lucide-react";

// Heatmap: 60 cells = last 60 seconds
const CELLS = 60;

export default function AttentionHeatmap() {
  const { telemetry } = useStore();
  const { attention } = telemetry;

  const [cells, setCells] = useState<number[]>(Array(CELLS).fill(-1));
  const [stats, setStats] = useState({
    avg: 0,
    peak: 0,
    low: 100,
    trend: "stable" as "up" | "down" | "stable",
    totalSamples: 0,
  });

  // Track trend
  const windowRef = useRef<number[]>([]);

  useEffect(() => {
    setCells(prev => {
      const next = [...prev.slice(1), attention];
      return next;
    });

    windowRef.current = [...windowRef.current, attention].slice(-10);
    const w = windowRef.current;
    const half = Math.floor(w.length / 2);
    const firstHalf = w.slice(0, half);
    const secondHalf = w.slice(half);
    const avgFirst = firstHalf.reduce((a, b) => a + b, 0) / (firstHalf.length || 1);
    const avgSecond = secondHalf.reduce((a, b) => a + b, 0) / (secondHalf.length || 1);
    const trend = avgSecond - avgFirst > 3 ? "up" : avgFirst - avgSecond > 3 ? "down" : "stable";

    setStats(prev => {
      const validCells = cells.filter(c => c >= 0);
      if (!validCells.length) return prev;
      const avg = Math.round(validCells.reduce((a, b) => a + b, 0) / validCells.length);
      const peak = Math.round(Math.max(...validCells));
      const low = Math.round(Math.min(...validCells));
      return { avg, peak, low, trend, totalSamples: prev.totalSamples + 1 };
    });
  }, [attention]);

  const getCellColor = (val: number) => {
    if (val < 0) return "rgba(255,255,255,0.04)";
    if (val >= 80) return `rgba(57,255,20,${0.4 + (val - 80) / 100})`;
    if (val >= 60) return `rgba(255,110,0,${0.3 + (val - 60) / 100})`;
    if (val >= 40) return `rgba(255,0,110,${0.3 + (val - 40) / 100})`;
    return "rgba(255,0,110,0.6)";
  };

  const TrendIcon = stats.trend === "up" ? TrendingUp : stats.trend === "down" ? TrendingDown : Minus;
  const trendColor = stats.trend === "up" ? "#39ff14" : stats.trend === "down" ? "#ff006e" : "#00e5ff";

  return (
    <section className="py-16 px-6 relative z-10 flex flex-col items-center">
      <div className="w-full max-w-6xl">
        <div className="text-center mb-10">
          <p className="text-xs font-mono tracking-[0.3em] uppercase mb-3 text-[#ff6e00]">Attention Analytics</p>
          <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-white">
            Live <span style={{ color: "#ff6e00" }}>Heatmap</span> & Insights
          </h2>
        </div>

        <div className="glow-card p-6">
          {/* Stats row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: "60s Average", val: `${stats.avg}%`, color: stats.avg >= 75 ? "#39ff14" : stats.avg >= 50 ? "#ff6e00" : "#ff006e" },
              { label: "Peak", val: `${stats.peak}%`, color: "#00e5ff" },
              { label: "Low Point", val: `${stats.low}%`, color: "#ff6e00" },
              { label: "Trend", val: stats.trend.toUpperCase(), color: trendColor, icon: <TrendIcon size={14} /> },
            ].map((s, i) => (
              <div key={i} className="text-center p-3 rounded-lg" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <p className="text-[10px] uppercase tracking-widest text-slate-600 mb-1">{s.label}</p>
                <p className="text-lg font-black font-mono flex items-center justify-center gap-1.5" style={{ color: s.color }}>
                  {s.icon}{s.val}
                </p>
              </div>
            ))}
          </div>

          {/* Heatmap grid */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-mono text-slate-500 uppercase tracking-wider">Last 60 Seconds — Attention Intensity</p>
              <div className="flex items-center gap-3 text-[10px] font-mono text-slate-600">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded" style={{ background: "#39ff14" }} />80–100%</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded" style={{ background: "#ff6e00" }} />60–79%</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded" style={{ background: "#ff006e" }} />&lt;60%</span>
              </div>
            </div>
            <div
              className="grid gap-1 w-full"
              style={{ gridTemplateColumns: `repeat(${CELLS}, 1fr)` }}
            >
              {cells.map((val, i) => (
                <div
                  key={i}
                  title={val >= 0 ? `${Math.round(val)}%` : "No data"}
                  className="rounded-sm transition-colors"
                  style={{
                    height: "28px",
                    background: getCellColor(val),
                    boxShadow: val >= 80 ? "0 0 4px rgba(57,255,20,0.3)" : undefined,
                  }}
                />
              ))}
            </div>
            <div className="flex justify-between text-[10px] font-mono text-slate-600 mt-2">
              <span>← 60s ago</span>
              <span>Now →</span>
            </div>
          </div>

          {/* Insight badges */}
          <div className="mt-5 flex flex-wrap gap-2">
            {stats.avg >= 80 && (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold" style={{ background: "rgba(57,255,20,0.1)", color: "#39ff14", border: "1px solid rgba(57,255,20,0.2)" }}>
                <Brain size={12} /> Deep Focus State
              </span>
            )}
            {stats.trend === "up" && (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold" style={{ background: "rgba(0,229,255,0.1)", color: "#00e5ff", border: "1px solid rgba(0,229,255,0.2)" }}>
                <TrendingUp size={12} /> Improving Focus
              </span>
            )}
            {stats.trend === "down" && (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold" style={{ background: "rgba(255,0,110,0.1)", color: "#ff006e", border: "1px solid rgba(255,0,110,0.2)" }}>
                <TrendingDown size={12} /> Focus Declining
              </span>
            )}
            {stats.peak === 100 && (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold" style={{ background: "rgba(255,110,0,0.1)", color: "#ff6e00", border: "1px solid rgba(255,110,0,0.2)" }}>
                ⚡ Peak Performance
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
