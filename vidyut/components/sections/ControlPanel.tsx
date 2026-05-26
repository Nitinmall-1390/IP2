"use client";

import { useState } from "react";
import { Settings, Volume2, VolumeX, Activity } from "lucide-react";

export default function ControlPanel() {
  const [distractionThresh, setDistractionThresh] = useState(5);
  const [criticalThresh, setCriticalThresh] = useState(10);
  const [isMuted, setIsMuted] = useState(false);
  const [isCalibrating, setIsCalibrating] = useState(false);

  const handleThresholdUpdate = async () => {
    try {
      await fetch('/api/thresholds', {
        method: 'POST',
        body: JSON.stringify({
          distractionThreshold: distractionThresh * 1000,
          criticalThreshold: criticalThresh * 1000,
        })
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleMute = async () => {
    try {
      const nextState = !isMuted;
      setIsMuted(nextState);
      await fetch('/api/mute', {
        method: 'POST',
        body: JSON.stringify({ muted: nextState })
      });
    } catch (e) {
      setIsMuted(!isMuted); // revert
    }
  };

  const handleCalibrate = async () => {
    setIsCalibrating(true);
    try {
      await fetch('/api/calibrate', { method: 'POST' });
      setTimeout(() => setIsCalibrating(false), 5000);
    } catch (e) {
      setIsCalibrating(false);
    }
  };

  return (
    <section className="section-wrapper py-16 px-6 relative z-10 flex flex-col items-center">
      <div className="w-full max-w-4xl glow-card p-8">
        <div className="flex items-center gap-3 mb-8">
          <Settings size={24} className="text-[#00e5ff]" />
          <h2 className="text-xl font-bold uppercase tracking-widest text-slate-200">Device Control Panel</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Sliders */}
          <div className="space-y-6">
            <div>
              <div className="flex justify-between mb-2">
                <label className="text-xs font-mono text-slate-400 uppercase tracking-wider">Distraction Threshold</label>
                <span className="text-xs font-mono text-[#00e5ff]">{distractionThresh}s</span>
              </div>
              <input 
                type="range" min="1" max="15" value={distractionThresh} 
                onChange={(e) => setDistractionThresh(Number(e.target.value))}
                onMouseUp={handleThresholdUpdate}
                onTouchEnd={handleThresholdUpdate}
                className="w-full accent-[#00e5ff]"
              />
            </div>
            
            <div>
              <div className="flex justify-between mb-2">
                <label className="text-xs font-mono text-slate-400 uppercase tracking-wider">Critical Threshold</label>
                <span className="text-xs font-mono text-[#ff006e]">{criticalThresh}s</span>
              </div>
              <input 
                type="range" min="5" max="30" value={criticalThresh} 
                onChange={(e) => setCriticalThresh(Number(e.target.value))}
                onMouseUp={handleThresholdUpdate}
                onTouchEnd={handleThresholdUpdate}
                className="w-full accent-[#ff006e]"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-4 justify-center">
            <button 
              onClick={handleCalibrate}
              disabled={isCalibrating}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-[#00e5ff]/10 text-[#00e5ff] border border-[#00e5ff]/30 hover:bg-[#00e5ff]/20 rounded transition-all font-bold uppercase tracking-wider disabled:opacity-50"
            >
              <Activity size={18} className={isCalibrating ? "animate-spin" : ""} />
              {isCalibrating ? "Calibrating (5s)..." : "Trigger Calibration"}
            </button>

            <button 
              onClick={handleMute}
              className={`flex items-center justify-center gap-2 px-6 py-3 border rounded transition-all font-bold uppercase tracking-wider
                ${isMuted ? "bg-red-500/10 text-red-500 border-red-500/30" : "bg-slate-800/50 text-slate-300 border-slate-700"}
              `}
            >
              {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
              {isMuted ? "Buzzer Muted" : "Mute Buzzer"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
