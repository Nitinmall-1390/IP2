"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Activity, Wifi, ShieldAlert, Eye, Settings, Check, Clock, Cpu } from "lucide-react";
import { useStore } from "@/lib/store";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Bar, ComposedChart } from "recharts";

export default function LiveDashboard() {
  const { isWsConnected, isDeviceOnline, telemetry } = useStore();
  const { attention, blinkRate, alertLevel, sensorRaw, wifiRSSI, uptime, freeHeap } = telemetry;
  
  const [history, setHistory] = useState<any[]>([]);

  // Fetch initial history
  useEffect(() => {
    fetch('/api/sensor-data')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setHistory(data);
      })
      .catch(console.error);
  }, []);

  // Append real-time data to chart
  useEffect(() => {
    setHistory(prev => {
      const newHistory = [...prev, { time: new Date().toLocaleTimeString(), attention, blinkRate }];
      if (newHistory.length > 600) newHistory.shift(); // keep last 600 points
      return newHistory;
    });
  }, [attention, blinkRate]);

  return (
    <section id="live-dashboard" className="section-wrapper py-24 px-6 min-h-screen flex flex-col items-center relative z-10">
      <div className="w-full max-w-6xl">
        <div className="text-center mb-12">
          <p className="text-xs font-mono tracking-[0.3em] uppercase mb-4 text-[#ff6e00]">02 — Interactive UI</p>
          <h2 className="text-4xl md:text-5xl font-black uppercase tracking-tight">
            Live <span className="text-glow-cyan" style={{ color: "var(--accent-cyan)" }}>Telemetry</span>
          </h2>
        </div>

        {/* Top Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="glow-card p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-mono">Uptime</p>
              <p className="font-mono font-bold text-slate-200">{uptime}s</p>
            </div>
            <Clock size={20} className="text-slate-600" />
          </div>
          <div className="glow-card p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-mono">WiFi RSSI</p>
              <p className="font-mono font-bold text-[#00e5ff]">{wifiRSSI} dBm</p>
            </div>
            <Wifi size={20} className="text-[#00e5ff]/50" />
          </div>
          <div className="glow-card p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-mono">Free Heap</p>
              <p className="font-mono font-bold text-[#39ff14]">{freeHeap}</p>
            </div>
            <Cpu size={20} className="text-[#39ff14]/50" />
          </div>
          <div className="glow-card p-4 flex items-center justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-mono">Sensor</p>
              <p className="font-mono font-bold" style={{ color: sensorRaw === 0 ? "#39ff14" : "#ff006e" }}>
                {sensorRaw === 0 ? "EYE DETECTED" : "NO DETECTION"}
              </p>
            </div>
            <Eye size={20} style={{ color: sensorRaw === 0 ? "#39ff14" : "#ff006e", opacity: 0.5 }} />
          </div>
        </div>

        {/* Main Telemetry Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Attention Score Gauge */}
          <div className="glow-card p-6 flex flex-col items-center justify-center md:col-span-1 relative overflow-hidden h-[300px]">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 absolute top-6 left-6">Attention Score</h2>
            
            <div className="relative w-40 h-40 mt-6">
              <svg viewBox="0 0 100 100" className="w-full h-full transform -rotate-90">
                <circle cx="50" cy="50" r="45" fill="none" stroke="#111827" strokeWidth="8" />
                <motion.circle 
                  cx="50" cy="50" r="45" fill="none" 
                  stroke={attention >= 80 ? "#39ff14" : attention >= 50 ? "#ff6e00" : "#ff006e"} 
                  strokeWidth="8" 
                  strokeDasharray={283}
                  animate={{ strokeDashoffset: 283 - (283 * attention) / 100 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-black font-mono" style={{ color: attention >= 80 ? "#39ff14" : attention >= 50 ? "#ff6e00" : "#ff006e" }}>
                  {Math.round(attention)}<span className="text-xl text-slate-500">%</span>
                </span>
              </div>
            </div>

            <div className="mt-4">
              <span className="px-4 py-1.5 rounded-full font-bold uppercase tracking-widest text-xs flex items-center gap-2"
                style={{
                  background: alertLevel === 'NONE' ? "rgba(57,255,20,0.1)" : alertLevel === 'WARNING' ? "rgba(255,110,0,0.1)" : "rgba(255,0,110,0.1)",
                  color: alertLevel === 'NONE' ? "#39ff14" : alertLevel === 'WARNING' ? "#ff6e00" : "#ff006e",
                  border: `1px solid ${alertLevel === 'NONE' ? "rgba(57,255,20,0.3)" : alertLevel === 'WARNING' ? "rgba(255,110,0,0.3)" : "rgba(255,0,110,0.3)"}`
                }}
              >
                {alertLevel === 'NONE' ? <Check size={14}/> : <ShieldAlert size={14} className={alertLevel === 'CRITICAL' ? 'animate-pulse' : ''}/>} 
                {alertLevel === 'NONE' ? 'Focused' : alertLevel}
              </span>
            </div>
          </div>

          {/* Real-time Chart */}
          <div className="glow-card p-6 md:col-span-2 h-[300px] flex flex-col">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">Attention & Blink Trend (Live)</h2>
            <div className="flex-1 w-full min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={history} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                  <XAxis dataKey="time" hide />
                  <YAxis yAxisId="left" domain={[0, 100]} stroke="#333" tick={{fill: '#666', fontSize: 10}} />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 40]} stroke="#333" tick={{fill: '#00e5ff', fontSize: 10}} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0a0e1a', borderColor: '#333', borderRadius: '8px' }}
                    itemStyle={{ color: '#fff', fontSize: '12px' }}
                    labelStyle={{ display: 'none' }}
                  />
                  <Bar yAxisId="right" dataKey="blinkRate" fill="#00e5ff" opacity={0.2} maxBarSize={4} />
                  <Line yAxisId="left" type="monotone" dataKey="attention" stroke="#39ff14" strokeWidth={2} dot={false} isAnimationActive={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
