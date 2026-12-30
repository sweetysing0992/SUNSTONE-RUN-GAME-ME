import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { RunnerEngine } from './game/runnerEngine';
import { HudSnapshot, loadPersistedStats } from './game/types';

function SunCoinIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="10" fill="#F5C542" stroke="#9A6208" strokeWidth="1.75" />
      <circle cx="12" cy="12" r="6.8" fill="#D98A16" opacity="0.55" />
      <path
        d="M12 6.8L13.55 10.45L17.2 12L13.55 13.55L12 17.2L10.45 13.55L6.8 12L10.45 10.45L12 6.8Z"
        fill="#FFF3B0"
      />
    </svg>
  );
}

const initialStats = loadPersistedStats();

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  score: 0,
  coins: 0,
  distance: 0,
  speed: 16,
  bestScore: initialStats.bestScore,
  totalCoins: initialStats.totalCoins,
  isNewBest: false,
  muted: initialStats.muted,
  streak: 0,
  webglError: false,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RunnerEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [showHint, setShowHint] = useState(true);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new RunnerEngine(container, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (hud.phase === 'playing') {
      setShowHint(true);
      const timer = window.setTimeout(() => setShowHint(false), 3200);
      return () => window.clearTimeout(timer);
    }
  }, [hud.phase]);

  const handlePlay = () => {
    engineRef.current?.startRun();
  };

  const handlePauseToggle = () => {
    if (hud.phase === 'playing') {
      engineRef.current?.pauseRun();
    } else if (hud.phase === 'paused') {
      engineRef.current?.resumeRun();
    }
  };

  const handleMuteToggle = () => {
    engineRef.current?.toggleMute();
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#1e1a12] text-[#f7f0e1]">
      {/* Isolated WebGL canvas container */}
      <div
        ref={mountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="Sunstone Run 3D game canvas"
      />

      {/* WebGL unavailable fallback */}
      {hud.webglError && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-[#1e1a12]">
          <div className="max-w-sm text-center space-y-3">
            <h1 className="font-display text-4xl font-extrabold tracking-wide text-[#f5c542]">
              Sunstone Run
            </h1>
            <p className="text-sm text-[#e6dac0]">
              This device could not start 3D graphics. Please enable hardware acceleration or try a newer browser.
            </p>
          </div>
        </div>
      )}

      {/* Active Gameplay Top HUD (Score + Coins clearly visible at the top) */}
      {(hud.phase === 'playing' || hud.phase === 'paused') && (
        <header className="pointer-events-none absolute top-0 left-0 right-0 z-20 pt-safe px-safe">
          <div className="flex items-start justify-between gap-4 max-w-4xl mx-auto">
            {/* Score readout */}
            <div className="flex flex-col">
              <div className="text-[11px] font-medium text-[#f5e7c6]/85 tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                Score
              </div>
              <div className="font-display text-4xl sm:text-5xl font-extrabold leading-none tracking-tight text-white tabular-nums drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]">
                {hud.score.toLocaleString()}
              </div>
              {hud.bestScore > 0 && (
                <div className="mt-1 text-xs font-medium text-[#f5d88e]/90 tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                  Best {hud.bestScore.toLocaleString()}
                </div>
              )}
            </div>

            {/* Coin count + compact controls */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div
                className="flex items-center gap-1.5 pr-2 py-1 rounded-xl bg-[#1a140c]/60 border border-[#f5c542]/25 px-3"
                aria-label={`${hud.coins} coins collected`}
              >
                <SunCoinIcon className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                <span className="font-display text-3xl sm:text-4xl font-extrabold leading-none text-[#ffe27a] tabular-nums">
                  {hud.coins.toLocaleString()}
                </span>
              </div>

              <button
                type="button"
                onClick={handleMuteToggle}
                aria-label={hud.muted ? 'Unmute sound' : 'Mute sound'}
                className="pointer-events-auto flex items-center justify-center w-11 h-11 rounded-xl bg-[#1a140c]/60 border border-white/15 text-[#f7f0e1] active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-[#f5c542]"
              >
                {hud.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={handlePauseToggle}
                aria-label={hud.phase === 'paused' ? 'Resume game' : 'Pause game'}
                className="pointer-events-auto flex items-center justify-center w-11 h-11 rounded-xl bg-[#1a140c]/60 border border-white/15 text-[#f7f0e1] active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-[#f5c542]"
              >
                {hud.phase === 'paused' ? <Play className="w-5 h-5 fill-current" /> : <Pause className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Brief non-intrusive gesture prompt on run start */}
      {hud.phase === 'playing' && showHint && (
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-10 pb-safe px-safe flex justify-center transition-opacity duration-300">
          <div className="px-4 py-2 rounded-xl bg-[#1a140c]/65 text-xs sm:text-sm font-medium text-[#f7ebd1] tracking-wide whitespace-nowrap">
            Swipe left / right · Tap to jump
          </div>
        </div>
      )}

      {/* Frameless Title Overlay directly over live sunlit temple world */}
      {hud.phase === 'title' && !hud.webglError && (
        <div className="absolute inset-0 z-20 flex flex-col justify-between pt-safe pb-safe px-safe bg-gradient-to-b from-[#1b150c]/55 via-transparent to-[#1a130a]/72 pointer-events-none">
          <div className="flex items-start justify-between max-w-4xl w-full mx-auto">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-[#f7ebd1] drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
              <span>Best {hud.bestScore.toLocaleString()}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <SunCoinIcon className="w-4 h-4" />
                {hud.totalCoins.toLocaleString()}
              </span>
            </div>
            <button
              type="button"
              onClick={handleMuteToggle}
              aria-label={hud.muted ? 'Unmute sound' : 'Mute sound'}
              className="pointer-events-auto flex items-center justify-center w-11 h-11 rounded-xl bg-[#1a140c]/58 border border-white/15 text-[#f7f0e1] active:scale-95 transition-transform focus-visible:outline-2 focus-visible:outline-[#f5c542]"
            >
              {hud.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>

          <div className="flex flex-col items-center text-center mt-4 mb-auto">
            <h1 className="font-display text-6xl sm:text-7xl md:text-8xl font-extrabold leading-[0.9] tracking-wide text-[#fff8e6] drop-shadow-[0_6px_18px_rgba(24,14,4,0.85)] text-balance">
              Sunstone Run
            </h1>
          </div>

          <div className="flex flex-col items-center gap-4 mb-4 sm:mb-8">
            <button
              type="button"
              onClick={handlePlay}
              className="pointer-events-auto min-w-[216px] min-h-[56px] px-10 py-3.5 rounded-2xl bg-[#f5b62b] hover:bg-[#ffc745] active:scale-[0.97] text-[#1c1408] font-display text-3xl font-extrabold tracking-wider shadow-[0_8px_24px_rgba(0,0,0,0.42)] transition-transform flex items-center justify-center gap-2.5 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <Play className="w-6 h-6 fill-current" />
              Play
            </button>
            <p className="text-xs sm:text-sm font-medium text-[#f5e7c6]/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
              Swipe left or right to switch lanes · Tap to jump
            </p>
          </div>
        </div>
      )}

      {/* Pause Overlay */}
      {hud.phase === 'paused' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-[#140f08]/68">
          <div className="w-full max-w-xs rounded-3xl bg-[#241c12] border border-[#f5c542]/25 p-6 text-center space-y-5 shadow-[0_20px_50px_rgba(0,0,0,0.6)]">
            <h2 className="font-display text-5xl font-extrabold tracking-wide text-[#fff4d4]">
              Paused
            </h2>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={handlePauseToggle}
                className="w-full min-h-[52px] px-6 py-3 rounded-2xl bg-[#f5b62b] hover:bg-[#ffc745] active:scale-[0.98] text-[#1c1408] font-display text-2xl font-extrabold tracking-wide flex items-center justify-center gap-2 transition-transform"
              >
                <Play className="w-5 h-5 fill-current" />
                Resume
              </button>
              <button
                type="button"
                onClick={handlePlay}
                className="w-full min-h-[48px] px-6 py-2.5 rounded-2xl bg-[#362a1a] hover:bg-[#443522] active:scale-[0.98] text-[#f7ebd1] font-medium text-sm flex items-center justify-center gap-2 transition-transform"
              >
                <RotateCcw className="w-4 h-4" />
                Restart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Summary Overlay */}
      {hud.phase === 'gameover' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-[#140f08]/72">
          <div className="w-full max-w-sm rounded-3xl bg-[#241c12] border border-[#f5c542]/30 p-7 text-center shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
            <div className="space-y-1">
              {hud.isNewBest && (
                <div className="text-xs font-semibold text-[#f5c542] tracking-wide">
                  New Best Score
                </div>
              )}
              <h2 className="font-display text-5xl font-extrabold leading-none tracking-wide text-[#fff6dc]">
                Run Over
              </h2>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 py-5 border-y border-white/10">
              <div className="flex flex-col items-center">
                <span className="text-xs text-[#d6c7a8]">Score</span>
                <span className="font-display text-4xl font-extrabold text-white tabular-nums mt-0.5">
                  {hud.score.toLocaleString()}
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs text-[#d6c7a8]">Coins</span>
                <span className="inline-flex items-center gap-1.5 font-display text-4xl font-extrabold text-[#ffe27a] tabular-nums mt-0.5">
                  <SunCoinIcon className="w-5 h-5" />
                  {hud.coins.toLocaleString()}
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs text-[#d6c7a8]">Distance</span>
                <span className="font-display text-3xl font-bold text-[#f0e4c8] tabular-nums mt-0.5">
                  {hud.distance.toLocaleString()} m
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-xs text-[#d6c7a8]">Best</span>
                <span className="font-display text-3xl font-bold text-[#f5d88e] tabular-nums mt-0.5">
                  {hud.bestScore.toLocaleString()}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handlePlay}
              className="mt-6 w-full min-h-[56px] px-8 py-3.5 rounded-2xl bg-[#f5b62b] hover:bg-[#ffc745] active:scale-[0.98] text-[#1c1408] font-display text-3xl font-extrabold tracking-wider flex items-center justify-center gap-2.5 shadow-[0_8px_20px_rgba(0,0,0,0.35)] transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <RotateCcw className="w-5 h-5 stroke-[2.5]" />
              Play Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
