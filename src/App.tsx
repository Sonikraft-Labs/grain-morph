import React, { useState, useEffect, useRef, useCallback } from "react";
import { Play, Pause, Sliders, Waves, Zap, Volume2, VolumeX, RefreshCw, Music, Disc, Radio } from "lucide-react";

interface GrainParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  group: "a" | "b";
  phase: number;
}

const PROMPT_PAIRS = [
  {
    name: "Tape ↔ Glass",
    promptA: "Warm analog tape pad, soft low-end hum",
    promptB: "Crystalline granular chimes, airy shimmer",
    x: 0.42,
    y: 0.64,
    freqA: 146.83,
    freqB: 440,
  },
  {
    name: "Sub ↔ Glitch",
    promptA: "Deep sub bass drone, saturated warmth",
    promptB: "Crisp metallic micro-clicks, fast scatter",
    x: 0.68,
    y: 0.35,
    freqA: 98,
    freqB: 587.33,
  },
  {
    name: "Velvet ↔ Mist",
    promptA: "Lush bowed strings, dark chamber reverb",
    promptB: "Breathy synth mist, high harmonic drift",
    x: 0.28,
    y: 0.78,
    freqA: 196,
    freqB: 523.25,
  },
];

export default function Component() {
  const [promptA, setPromptA] = useState(PROMPT_PAIRS[0].promptA);
  const [promptB, setPromptB] = useState(PROMPT_PAIRS[0].promptB);
  const [morphPos, setMorphPos] = useState({ x: PROMPT_PAIRS[0].x, y: PROMPT_PAIRS[0].y });
  const [activePreset, setActivePreset] = useState(0);
  const [audioActive, setAudioActive] = useState(false);

  const morphRef = useRef(morphPos);
  morphRef.current = morphPos;

  const audioActiveRef = useRef(audioActive);
  audioActiveRef.current = audioActive;

  const activePresetRef = useRef(activePreset);
  activePresetRef.current = activePreset;

  const padRef = useRef<HTMLDivElement | null>(null);
  const padRectRef = useRef<DOMRect | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const grainTimerRef = useRef<number | null>(null);

  const triggerGrain = useCallback(() => {
    const ctx = audioCtxRef.current;
    const master = masterGainRef.current;
    if (!ctx || !master || ctx.state !== "running") return;

    const { x, y } = morphRef.current;
    const pair = PROMPT_PAIRS[activePresetRef.current] ?? PROMPT_PAIRS[0];
    const now = ctx.currentTime;

    const weightB = x;
    const weightA = 1 - x;
    const useB = Math.random() < weightB;

    const grainDur = useB ? 0.045 + (1 - y) * 0.08 : 0.14 + (1 - y) * 0.14;
    const intervals = useB ? [1, 1.25, 1.5, 2] : [0.5, 0.75, 1, 1.5];
    const ratio = intervals[Math.floor(Math.random() * intervals.length)];
    const baseFreq = useB ? pair.freqB : pair.freqA;
    const jitter = (Math.random() - 0.5) * y * (useB ? 36 : 8);
    const freq = Math.max(55, baseFreq * ratio + jitter);

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    const pan = ctx.createStereoPanner();

    osc.type = useB ? "triangle" : "sine";
    osc.frequency.setValueAtTime(freq, now);

    filter.type = useB ? "bandpass" : "lowpass";
    filter.frequency.setValueAtTime(useB ? freq * (1.3 + y * 1.5) : 320 + y * 650, now);
    filter.Q.setValueAtTime(useB ? 2.4 : 0.9, now);

    pan.pan.setValueAtTime((useB ? 0.25 : -0.25) + (Math.random() - 0.5) * 0.9, now);

    const mixGain = useB ? 0.04 + weightB * 0.05 : 0.05 + weightA * 0.06;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(mixGain, now + grainDur * 0.35);
    env.gain.exponentialRampToValueAtTime(0.0001, now + grainDur);

    osc.connect(filter);
    filter.connect(env);
    env.connect(pan);
    pan.connect(master);

    osc.start(now);
    osc.stop(now + grainDur + 0.02);
  }, []);

  const startAudio = useCallback(async () => {
    try {
      if (!audioCtxRef.current) {
        const ctx = new AudioContext();
        const master = ctx.createGain();
        master.gain.value = 0.5;
        master.connect(ctx.destination);
        audioCtxRef.current = ctx;
        masterGainRef.current = master;
      }
      if (audioCtxRef.current.state === "suspended") {
        await audioCtxRef.current.resume();
      }
      setAudioActive(true);
    } catch {
      setAudioActive(false);
    }
  }, []);

  const stopAudio = useCallback(() => {
    setAudioActive(false);
    if (grainTimerRef.current !== null) {
      window.clearInterval(grainTimerRef.current);
      grainTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!audioActive) {
      if (grainTimerRef.current !== null) {
        window.clearInterval(grainTimerRef.current);
        grainTimerRef.current = null;
      }
      return;
    }

    triggerGrain();
    grainTimerRef.current = window.setInterval(() => {
      if (audioActiveRef.current) {
        triggerGrain();
      }
    }, 65);

    return () => {
      if (grainTimerRef.current !== null) {
        window.clearInterval(grainTimerRef.current);
        grainTimerRef.current = null;
      }
    };
  }, [audioActive, triggerGrain]);

  useEffect(() => {
    return () => {
      if (grainTimerRef.current !== null) {
        window.clearInterval(grainTimerRef.current);
      }
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const particles: GrainParticle[] = Array.from({ length: 68 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0035,
      vy: (Math.random() - 0.5) * 0.0035,
      size: 1.6 + (i % 4) * 0.85,
      alpha: 0.35 + Math.random() * 0.55,
      group: i % 2 === 0 ? "a" : "b",
      phase: Math.random() * Math.PI * 2,
    }));

    let animId = 0;
    let t = 0;

    const render = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.floor(rect.width * dpr));
      const targetH = Math.max(1, Math.floor(rect.height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;

      ctx.clearRect(0, 0, w, h);

      const { x: mx, y: my } = morphRef.current;
      const targetX = mx * w;
      const targetY = (1 - my) * h;

      // Subtle coordinate grid
      ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
      ctx.lineWidth = 1;
      const steps = 6;
      for (let i = 1; i < steps; i++) {
        const gx = (w / steps) * i;
        const gy = (h / steps) * i;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Dual-texture focal glow blending cyan (A) -> violet (B)
      const blendedHue = 190 + mx * 75;
      const grad = ctx.createRadialGradient(targetX, targetY, 4, targetX, targetY, w * 0.45);
      grad.addColorStop(0, `hsla(${blendedHue}, 88%, 62%, ${audioActiveRef.current ? 0.24 : 0.14})`);
      grad.addColorStop(1, "hsla(220, 88%, 50%, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      t += audioActiveRef.current ? 0.05 : 0.02;

      const scatterRadius = 0.07 + my * 0.24;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const angle = p.phase + t * (0.65 + my * 1.45);
        const anchorX = p.group === "a" ? mx * 0.85 + 0.05 : mx * 0.85 + 0.1;
        const orbitX = anchorX + Math.cos(angle + i * 0.3) * scatterRadius * (0.4 + (i % 5) * 0.14);
        const orbitY = 1 - my + Math.sin(angle * 1.15 + i * 0.2) * scatterRadius * (0.4 + (i % 4) * 0.16);

        p.x += (orbitX - p.x) * 0.08 + p.vx;
        p.y += (orbitY - p.y) * 0.08 + p.vy;

        if (p.x < 0.02 || p.x > 0.98) p.vx *= -1;
        if (p.y < 0.02 || p.y > 0.98) p.vy *= -1;

        const px = p.x * w;
        const py = p.y * h;
        const dominance = p.group === "a" ? 1 - mx * 0.65 : 0.35 + mx * 0.65;
        const pulse = audioActiveRef.current ? 1 + Math.sin(t * 3 + p.phase) * 0.3 : 1;
        const radius = p.size * (0.7 + dominance * 0.5) * pulse;
        const hue = p.group === "a" ? 188 : 265;

        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${hue}, 88%, 68%, ${p.alpha * dominance})`;
        ctx.fill();
      }

      // Crosshair lines
      ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(targetX, 0);
      ctx.lineTo(targetX, h);
      ctx.moveTo(0, targetY);
      ctx.lineTo(w, targetY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  const updateMorphFromPointer = (clientX: number, clientY: number) => {
    const rect = padRectRef.current;
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, 1 - (clientY - rect.top) / rect.height));
    setMorphPos({ x, y });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    padRectRef.current = e.currentTarget.getBoundingClientRect();
    updateMorphFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    updateMorphFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const applyPreset = (idx: number) => {
    setActivePreset(idx);
    const pair = PROMPT_PAIRS[idx];
    setPromptA(pair.promptA);
    setPromptB(pair.promptB);
    setMorphPos({ x: pair.x, y: pair.y });
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const blendB = Math.round(morphPos.x * 100);
  const blendA = 100 - blendB;
  const grainIntensity = Math.round(morphPos.y * 100);

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-zinc-950 text-zinc-100 selection:bg-cyan-500/30 selection:text-cyan-100">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-48 left-1/3 w-170 h-95 rounded-full bg-cyan-500/10 blur-[130px]" />
        <div className="absolute -top-36 right-1/4 w-130 h-85 rounded-full bg-violet-500/10 blur-[130px]" />
      </div>

      <div className="relative z-10 w-full max-w-6xl mx-auto px-6 py-6 flex flex-col gap-20">
        {/* Navigation */}
        <header className="w-full flex items-center justify-between py-2 border-b border-zinc-800/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-700/80 flex items-center justify-center">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="7" cy="12" r="2.5" fill="#22D3EE" />
                <circle cx="12.5" cy="8.5" r="1.7" fill="#A78BFA" />
                <circle cx="12.5" cy="15.5" r="1.7" fill="#38BDF8" />
                <circle cx="18" cy="12" r="2.5" fill="#A78BFA" />
              </svg>
            </div>
            <span className="text-sm font-semibold tracking-wider uppercase text-zinc-100">
              Grain Morph
            </span>
          </div>

          <nav className="hidden sm:flex items-center gap-8 text-sm text-zinc-400">
            <button
              onClick={() => scrollToSection("features")}
              className="hover:text-zinc-100 transition-colors cursor-pointer"
            >
              Features
            </button>
            <button
              onClick={() => scrollToSection("workflow")}
              className="hover:text-zinc-100 transition-colors cursor-pointer"
            >
              How It Works
            </button>
            <button
              onClick={() => scrollToSection("specs")}
              className="hover:text-zinc-100 transition-colors cursor-pointer"
            >
              XY Engine
            </button>
          </nav>

          <a
            href="https://www.flowmusic.app/space/d812f02e-65f9-4116-9782-a3b7021591c8"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-full bg-zinc-100 text-zinc-950 text-xs font-semibold tracking-wide hover:bg-cyan-300 transition-colors cursor-pointer"
          >
            Launch App
          </a>
        </header>

        {/* Hero Section */}
        <section
          id="hero-demo"
          className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pt-2"
        >
          <div className="lg:col-span-6 flex flex-col items-start gap-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-xs font-medium text-cyan-300">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              Dual-Prompt Texture Morphing
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.08] text-zinc-50">
              Morph two texture prompts on one XY pad.
            </h1>

            <p className="text-base sm:text-lg text-zinc-400 leading-relaxed max-w-xl">
              Describe any two sonic textures—from warm analog pads to shimmering percussion—morph between them on an interactive XY surface, and record your performance directly to WAV.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                onClick={audioActive ? stopAudio : startAudio}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-cyan-400 text-zinc-950 text-sm font-semibold hover:bg-cyan-300 transition-colors cursor-pointer"
              >
                {audioActive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {audioActive ? "Pause XY Preview" : "Try Live XY Preview"}
              </button>
              <button
                onClick={() => scrollToSection("workflow")}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-sm font-medium hover:border-zinc-700 hover:bg-zinc-800/80 transition-colors cursor-pointer"
              >
                See How It Works
              </button>
            </div>

            <div className="flex items-center gap-6 pt-3 text-xs text-zinc-500">
              <span>2 Texture Prompts</span>
              <span className="w-1 h-1 rounded-full bg-zinc-700" />
              <span>Continuous XY Interpolation</span>
              <span className="w-1 h-1 rounded-full bg-zinc-700" />
              <span>Record to WAV</span>
            </div>
          </div>

          {/* Interactive Dual-Prompt XY Morph Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-4 shadow-2xl flex flex-col gap-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-zinc-800/80">
                <div className="flex items-center gap-2">
                  <Waves className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-medium text-zinc-300 tracking-wide uppercase">
                    XY Texture Morpher
                  </span>
                </div>

                <button
                  onClick={audioActive ? stopAudio : startAudio}
                  aria-label={audioActive ? "Mute preview" : "Play preview"}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    audioActive
                      ? "bg-cyan-500/15 border-cyan-500/40 text-cyan-300"
                      : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {audioActive ? (
                    <Volume2 className="w-3.5 h-3.5" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5" />
                  )}
                  {audioActive ? "Audio On" : "Audio Off"}
                </button>
              </div>

              {/* Dual Texture Prompt Slots */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-zinc-950/90 border border-zinc-800 px-3 py-2 flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
                      Texture A
                    </span>
                    <span className="text-[10px] font-mono text-zinc-400">{blendA}%</span>
                  </div>
                  <input
                    type="text"
                    value={promptA}
                    onChange={(e) => setPromptA(e.target.value)}
                    aria-label="Texture A prompt"
                    className="bg-transparent text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none truncate"
                  />
                </div>

                <div className="rounded-xl bg-zinc-950/90 border border-zinc-800 px-3 py-2 flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-violet-400">
                      Texture B
                    </span>
                    <span className="text-[10px] font-mono text-zinc-400">{blendB}%</span>
                  </div>
                  <input
                    type="text"
                    value={promptB}
                    onChange={(e) => setPromptB(e.target.value)}
                    aria-label="Texture B prompt"
                    className="bg-transparent text-xs text-zinc-100 placeholder-zinc-600 focus:outline-none truncate"
                  />
                </div>
              </div>

              {/* Interactive XY Pad */}
              <div
                ref={padRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                className="relative w-full h-60 sm:h-64 rounded-xl bg-zinc-950 border border-zinc-800/90 overflow-hidden cursor-crosshair touch-none select-none"
              >
                <canvas ref={canvasRef} className="w-full h-full block" />

                {/* Interactive Cursor Handle */}
                <div
                  style={{
                    left: `${morphPos.x * 100}%`,
                    top: `${(1 - morphPos.y) * 100}%`,
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                >
                  <div className="w-5 h-5 rounded-full border-2 border-zinc-100 bg-cyan-400/25 shadow-[0_0_20px_rgba(56,189,248,0.55)]" />
                </div>

                {/* Axis Readouts */}
                <span className="absolute bottom-2.5 left-3 text-[11px] font-mono text-zinc-400 pointer-events-none">
                  A {blendA}% / B {blendB}%
                </span>
                <span className="absolute top-2.5 right-3 text-[11px] font-mono text-zinc-400 pointer-events-none">
                  TEXTURE DENSITY: {grainIntensity}%
                </span>
              </div>

              {/* Preset Pairs Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-1.5">
                  {PROMPT_PAIRS.map((pair, idx) => (
                    <button
                      key={pair.name}
                      onClick={() => applyPreset(idx)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        activePreset === idx
                          ? "bg-zinc-800 text-zinc-100 border border-zinc-700"
                          : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 border border-transparent"
                      }`}
                    >
                      {pair.name}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-zinc-500">
                  Drag pad to morph A ↔ B
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="flex flex-col gap-8">
          <div className="flex flex-col gap-2 max-w-xl">
            <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
              Capabilities
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-100">
              Built for expressive prompt-to-sound blending.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800/90 p-6 flex flex-col gap-4">
              <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-cyan-400">
                <Sliders className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-medium text-zinc-100">Dual Texture Prompts</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Write two distinct sonic descriptions into Slot A and Slot B—combine acoustic warmth with synthetic grit in seconds.
              </p>
            </div>

            <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800/90 p-6 flex flex-col gap-4">
              <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-violet-400">
                <RefreshCw className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-medium text-zinc-100">Continuous XY Pad</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Sweep horizontally to interpolate prompt weights and vertically to control texture density, brightness, and grain motion.
              </p>
            </div>

            <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800/90 p-6 flex flex-col gap-4">
              <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-cyan-400">
                <Zap className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-medium text-zinc-100">Record to WAV</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Capture evolving transitions and hybrid midpoints straight to lossless WAV files ready for your DAW, sampler, or live sets.
              </p>
            </div>
          </div>
        </section>

        {/* Workflow Steps */}
        <section
          id="workflow"
          className="rounded-2xl bg-zinc-900/40 border border-zinc-800/80 p-8 sm:p-10 flex flex-col gap-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800/80 pb-6">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
                How It Works
              </span>
              <h2 className="text-2xl font-semibold tracking-tight text-zinc-100 mt-1">
                Two prompts in, infinite textures out.
              </h2>
            </div>
            <span className="text-xs font-mono text-zinc-500">3-STEP WORKFLOW</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-mono text-cyan-400">01 / PROMPT A &amp; B</span>
              <h3 className="text-base font-medium text-zinc-100">Set Two Sound Prompts</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Type any two texture prompts—pair organic field ambiences with metallic synths or sub drones.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-mono text-violet-400">02 / MORPH SPACE</span>
              <h3 className="text-base font-medium text-zinc-100">Glide Across the XY Pad</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Drag across the X-axis to blend Texture A into Texture B while shaping density on the Y-axis.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-mono text-cyan-400">03 / RECORD &amp; EXPORT</span>
              <h3 className="text-base font-medium text-zinc-100">Capture Live to WAV</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Perform live movements or lock any hybrid midpoint, then hit record to export clean WAV audio straight from your browser.
              </p>
            </div>
          </div>
        </section>

        {/* Engine Controls */}
        <section className="flex flex-col gap-8">
          <div className="flex flex-col gap-2 max-w-xl">
            <span className="text-xs font-semibold uppercase tracking-widest text-cyan-400">
              Engine Controls
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-100">
              Sculpt every grain with studio precision.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800/90 p-6 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-cyan-400">
                  <Pause className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-medium text-zinc-100">Freeze</h3>
              </div>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Locks the grain playhead onto your exact Y-axis slice with zero position jitter so you can sustain a steady harmonic drone from either buffer.
              </p>
            </div>

            <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800/90 p-6 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-violet-400">
                  <RefreshCw className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-medium text-zinc-100">Reverse Grain</h3>
              </div>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Sets the probability (0–100%) that each spawned grain plays backward from a pre-reversed copy of the audio for tape-reversed swells.
              </p>
            </div>

            <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800/90 p-6 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-cyan-400">
                  <Music className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-medium text-zinc-100">Pitch Quantize</h3>
              </div>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Snaps Thermal Drift&apos;s random pitch scatter onto musical intervals (Minor, Pentatonic, or Fifths) instead of free chromatic detuning.
              </p>
            </div>

            <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800/90 p-6 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-violet-400">
                  <Waves className="w-4 h-4" />
                </div>
                <h3 className="text-lg font-medium text-zinc-100">Shimmer Reverb</h3>
              </div>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Feeds a stereo convolution tail with high-shelf air and octave-up shimmer grains to melt transitions together.
              </p>
            </div>
          </div>
        </section>

        {/* Custom Audio & Automation */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800/90 p-6 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-cyan-400">
                <Disc className="w-4 h-4" />
              </div>
              <h3 className="text-lg font-medium text-zinc-100">Drag &amp; Drop Audio Files</h3>
            </div>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Bring your own sounds by dragging and dropping local audio files straight into either slot—morph custom stems, field recordings, or one-shots together on the XY pad.
            </p>
          </div>

          <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800/90 p-6 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-center text-violet-400">
                <Radio className="w-4 h-4" />
              </div>
              <h3 className="text-lg font-medium text-zinc-100">Interval Morph Automation</h3>
            </div>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Automate sound morphing across whatever chosen interval you want—run hands-free rhythmic sweeps, slow evolving drifts, or timed A/B transitions while you play or record.
            </p>
          </div>
        </section>

        {/* Bottom CTA */}
        <section
          id="specs"
          className="rounded-2xl bg-linear-to-br from-zinc-900 via-zinc-900 to-violet-950/30 border border-zinc-800 p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8"
        >
          <div className="flex flex-col gap-3 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-50">
              Two prompts. Infinite in-between.
            </h2>
            <p className="text-sm sm:text-base text-zinc-400">
              Real-time A/B prompt interpolation, 60fps grain-cloud visualization, and direct WAV recording right in your browser.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                scrollToSection("hero-demo");
                if (!audioActive) startAudio();
              }}
              className="px-6 py-3 rounded-xl bg-zinc-100 text-zinc-950 text-sm font-semibold hover:bg-cyan-300 transition-colors cursor-pointer"
            >
              Try XY Preview
            </button>
          </div>
        </section>

        {/* Minimal Footer */}
        <footer className="w-full pt-4 pb-6 border-t border-zinc-800/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <span>Grain Morph — Dual-Prompt XY Texture Morpher</span>
          <span>Made with ❤️ By The Sonikraft Labs Team</span>
        </footer>
      </div>
    </div>
  );
}