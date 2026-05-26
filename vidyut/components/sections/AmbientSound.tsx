"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useStore } from "@/lib/store";

// Ambient noise types
type NoiseType = "off" | "brown" | "white" | "pink" | "rain";

const NOISE_LABELS: Record<NoiseType, string> = {
  off: "Off",
  brown: "🌊 Brown Noise",
  white: "📻 White Noise",
  pink: "🌸 Pink Noise",
  rain: "🌧️ Rain",
};

function generateBrownNoise(ctx: AudioContext, length: number) {
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    lastOut = (lastOut + 0.02 * white) / 1.02;
    data[i] = lastOut * 3.5;
  }
  return buffer;
}

function generateWhiteNoise(ctx: AudioContext, length: number) {
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function generatePinkNoise(ctx: AudioContext, length: number) {
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;
  }
  return buffer;
}

export default function AmbientSoundEngine() {
  const { telemetry } = useStore();
  const { attention, alertLevel } = telemetry;

  const [noiseType, setNoiseType] = useState<NoiseType>("off");
  const [volume, setVolume] = useState(0.3);
  const [autoMode, setAutoMode] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const isPlayingRef = useRef(false);

  const stopNoise = () => {
    if (sourceRef.current) {
      sourceRef.current.stop();
      sourceRef.current = null;
    }
    isPlayingRef.current = false;
  };

  const playNoise = (type: NoiseType, vol: number) => {
    if (type === "off") { stopNoise(); return; }

    if (!audioCtxRef.current || audioCtxRef.current.state === "closed") {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") ctx.resume();

    stopNoise();

    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 4; // 4 second loopable buffer
    let buffer: AudioBuffer;

    if (type === "white") buffer = generateWhiteNoise(ctx, length);
    else if (type === "pink") buffer = generatePinkNoise(ctx, length);
    else buffer = generateBrownNoise(ctx, length); // rain uses brown-ish too

    const gain = ctx.createGain();
    gain.gain.value = vol;
    gainRef.current = gain;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start();
    sourceRef.current = source;
    isPlayingRef.current = true;
  };

  // Update volume live
  useEffect(() => {
    if (gainRef.current) gainRef.current.gain.value = volume;
  }, [volume]);

  // Trigger on type change
  useEffect(() => {
    if (noiseType !== "off") playNoise(noiseType, volume);
    else stopNoise();
    return () => {};
  }, [noiseType]);

  // Auto-mode: switch noise based on attention
  useEffect(() => {
    if (!autoMode) return;
    if (alertLevel === "CRITICAL") setNoiseType("brown");
    else if (alertLevel === "WARNING") setNoiseType("pink");
    else setNoiseType("white");
  }, [alertLevel, autoMode]);

  // Cleanup
  useEffect(() => {
    return () => { stopNoise(); audioCtxRef.current?.close(); };
  }, []);

  // Orb color based on attention
  const orbColor = attention >= 75 ? "#39ff14" : attention >= 50 ? "#ff6e00" : "#ff006e";
  const orbSize = 60 + (attention / 100) * 40; // 60–100px

  return (
    <section className="py-16 px-6 relative z-10 flex flex-col items-center">
      <div className="w-full max-w-6xl">
        <div className="text-center mb-10">
          <p className="text-xs font-mono tracking-[0.3em] uppercase mb-3 text-[#7b2ff7]">Ambient Engine</p>
          <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-white">
            Focus <span style={{ color: "#7b2ff7" }}>Sound</span> & Mood
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Mood Orb */}
          <div className="glow-card p-8 flex flex-col items-center justify-center min-h-[280px] relative overflow-hidden">
            <p className="text-xs font-mono tracking-widest uppercase text-slate-500 mb-6">Attention Orb (Live)</p>

            {/* Pulsing rings */}
            <div className="relative flex items-center justify-center w-48 h-48">
              {[1, 2, 3].map(i => (
                <motion.div key={i}
                  className="absolute rounded-full"
                  style={{ border: `1px solid ${orbColor}` }}
                  animate={{
                    width: [`${orbSize + i * 20}px`, `${orbSize + i * 30}px`, `${orbSize + i * 20}px`],
                    height: [`${orbSize + i * 20}px`, `${orbSize + i * 30}px`, `${orbSize + i * 20}px`],
                    opacity: [0.4 - i * 0.1, 0, 0.4 - i * 0.1],
                  }}
                  transition={{ duration: 2 + i * 0.5, repeat: Infinity, ease: "easeInOut" }}
                />
              ))}
              {/* Core orb */}
              <motion.div
                className="rounded-full flex items-center justify-center"
                animate={{
                  width: [`${orbSize}px`, `${orbSize + 8}px`, `${orbSize}px`],
                  height: [`${orbSize}px`, `${orbSize + 8}px`, `${orbSize}px`],
                  boxShadow: [
                    `0 0 20px ${orbColor}40, 0 0 60px ${orbColor}20`,
                    `0 0 40px ${orbColor}80, 0 0 80px ${orbColor}40`,
                    `0 0 20px ${orbColor}40, 0 0 60px ${orbColor}20`,
                  ],
                  backgroundColor: `${orbColor}25`,
                }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              >
                <span className="text-2xl font-black font-mono" style={{ color: orbColor }}>
                  {Math.round(attention)}%
                </span>
              </motion.div>
            </div>

            <p className="text-xs text-slate-500 font-mono mt-4">
              {attention >= 75 ? "Deep focus — optimal state" : attention >= 50 ? "Attention drifting" : "Focus lost — alerts active"}
            </p>
          </div>

          {/* Sound Controls */}
          <div className="glow-card p-6 flex flex-col gap-5">
            <p className="text-xs font-mono tracking-widest uppercase text-slate-500">Sound Environment</p>

            {/* Noise selector */}
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(NOISE_LABELS) as NoiseType[]).map(type => (
                <button key={type}
                  onClick={() => setNoiseType(type)}
                  className="py-2.5 px-3 rounded text-xs font-mono font-bold uppercase tracking-wider transition-all text-left"
                  style={{
                    background: noiseType === type ? "rgba(0,229,255,0.15)" : "rgba(255,255,255,0.03)",
                    border: noiseType === type ? "1px solid rgba(0,229,255,0.5)" : "1px solid rgba(255,255,255,0.07)",
                    color: noiseType === type ? "#00e5ff" : "#666",
                  }}
                >
                  {NOISE_LABELS[type]}
                </button>
              ))}
            </div>

            {/* Volume slider */}
            <div>
              <div className="flex justify-between text-xs font-mono text-slate-500 mb-2">
                <span>Volume</span>
                <span style={{ color: "#00e5ff" }}>{Math.round(volume * 100)}%</span>
              </div>
              <input type="range" min={0} max={1} step={0.02} value={volume}
                onChange={e => setVolume(Number(e.target.value))}
                disabled={noiseType === "off"}
                className="w-full accent-[#00e5ff]" />
            </div>

            {/* Auto mode */}
            <div className="flex items-center justify-between p-3 rounded-lg"
              style={{ background: autoMode ? "rgba(123,47,247,0.1)" : "rgba(255,255,255,0.03)", border: autoMode ? "1px solid rgba(123,47,247,0.3)" : "1px solid rgba(255,255,255,0.07)" }}>
              <div>
                <p className="text-xs font-bold text-slate-300">Auto-Adapt Mode</p>
                <p className="text-[10px] text-slate-600 mt-0.5">Switches noise type based on attention level</p>
              </div>
              <button onClick={() => setAutoMode(v => !v)}
                className="w-10 h-5 rounded-full relative transition-all"
                style={{ background: autoMode ? "#7b2ff7" : "#333" }}>
                <motion.div className="absolute top-0.5 w-4 h-4 rounded-full bg-white"
                  animate={{ left: autoMode ? "22px" : "2px" }}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              </button>
            </div>

            {noiseType !== "off" && (
              <AnimatePresence>
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                  className="flex items-center gap-2 text-xs font-mono text-slate-500">
                  <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: "#39ff14" }} />
                  Playing: {NOISE_LABELS[noiseType]}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
