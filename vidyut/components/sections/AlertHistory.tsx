"use client";

import { useEffect, useState } from "react";
import { AlertCircle, ShieldAlert } from "lucide-react";

interface Alert {
  id: number;
  alertType: string;
  message: string;
  duration: number;
  resolved: boolean;
  createdAt: string;
}

export default function AlertHistory() {
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    // Poll alerts every 5 seconds
    const fetchAlerts = () => {
      fetch('/api/alerts')
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) setAlerts(data);
        })
        .catch(() => {});
    };

    fetchAlerts();
    const interval = setInterval(fetchAlerts, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="section-wrapper py-16 px-6 relative z-10 flex flex-col items-center">
      <div className="w-full max-w-4xl glow-card p-6">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
          <AlertCircle size={16} /> Alert History Log
        </h2>
        
        <div className="bg-[#050a0f] border border-white/5 rounded p-2 h-64 overflow-y-auto font-mono text-xs custom-scrollbar">
          {alerts.length === 0 ? (
            <div className="text-slate-600 italic p-4 text-center mt-10">No alerts recorded in database...</div>
          ) : (
            alerts.map((alert) => (
              <div key={alert.id} className="mb-2 p-3 bg-white/5 rounded border border-white/5 flex flex-col sm:flex-row sm:items-center gap-3 hover:bg-white/10 transition-colors">
                <span className="text-slate-500 shrink-0 w-32">
                  {new Date(alert.createdAt).toLocaleTimeString()}
                </span>
                <span 
                  className="px-2 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider shrink-0"
                  style={{
                    backgroundColor: alert.alertType === 'CRITICAL' ? 'rgba(255,0,110,0.2)' : 'rgba(255,110,0,0.2)',
                    color: alert.alertType === 'CRITICAL' ? '#ff006e' : '#ff6e00',
                  }}
                >
                  {alert.alertType}
                </span>
                <span className="text-slate-300 flex-1 truncate">
                  {alert.message}
                </span>
                <span className="text-slate-500 shrink-0">
                  {alert.resolved ? 'Resolved' : 'Active'} • {alert.duration}s
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
