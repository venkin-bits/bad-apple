import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AsciiOptions,
  BAD_APPLE_CHAPTERS,
  ChapterMarker,
  PalettePreset,
  ViewMode,
  calculateGridDimensions,
  formatTimestamp,
  imageDataToAsciiRows,
} from '../utils/asciiEngine';

interface AsciiStageProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  options: AsciiOptions;
  palette: PalettePreset;
  viewMode: ViewMode;
  isPlaying: boolean;
  isReady: boolean;
  hasError: boolean;
  currentTime: number;
  duration: number;
  isMuted: boolean;
  volume: number;
  playbackRate: number;
  isLooping: boolean;
  activeChapter: ChapterMarker;
  onTogglePlay: () => void;
  onSeek: (time: number) => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onVolumeChange: (volume: number) => void;
  onRateChange: (rate: number) => void;
  onToggleLoop: () => void;
  onRowsCaptured: (rows: string[], cols: number, rowsCount: number) => void;
}

const SPEED_OPTIONS = [0.5, 1, 1.25, 1.5, 2];

export function AsciiStage({
  videoRef,
  options,
  palette,
  viewMode,
  isPlaying,
  isReady,
  hasError,
  currentTime,
  duration,
  isMuted,
  volume,
  playbackRate,
  isLooping,
  activeChapter,
  onTogglePlay,
  onSeek,
  onRestart,
  onToggleMute,
  onVolumeChange,
  onRateChange,
  onToggleLoop,
  onRowsCaptured,
}: AsciiStageProps) {
  const stageContainerRef = useRef<HTMLDivElement | null>(null);
  const asciiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sourceCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sampleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const optionsRef = useRef(options);
  const paletteRef = useRef(palette);
  const viewModeRef = useRef(viewMode);
  const onRowsCapturedRef = useRef(onRowsCaptured);
  const lastCaptureAtRef = useRef(0);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [wipePercent, setWipePercent] = useState(50);
  const [isDraggingWipe, setIsDraggingWipe] = useState(false);
  const [gridReadout, setGridReadout] = useState<{ cols: number; rows: number }>({
    cols: options.cols,
    rows: 37,
  });

  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  useEffect(() => {
    paletteRef.current = palette;
  }, [palette]);

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  useEffect(() => {
    onRowsCapturedRef.current = onRowsCaptured;
  }, [onRowsCaptured]);

  const drawFrame = useCallback((forceCapture = false) => {
    const video = videoRef.current;
    const asciiCanvas = asciiCanvasRef.current;
    if (!video || !asciiCanvas || video.readyState < 2 || video.videoWidth <= 0) {
      return;
    }

    const opts = optionsRef.current;
    const pal = paletteRef.current;
    const mode = viewModeRef.current;

    if (!sampleCanvasRef.current) {
      sampleCanvasRef.current = document.createElement('canvas');
    }
    const sampleCanvas = sampleCanvasRef.current;
    const { cols, rows } = calculateGridDimensions(
      video.videoWidth,
      video.videoHeight,
      opts.cols,
      opts.charAspect,
    );

    if (sampleCanvas.width !== cols || sampleCanvas.height !== rows) {
      sampleCanvas.width = cols;
      sampleCanvas.height = rows;
    }

    const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    if (!sampleCtx) return;

    sampleCtx.drawImage(video, 0, 0, cols, rows);
    const { data } = sampleCtx.getImageData(0, 0, cols, rows);

    const asciiRows = imageDataToAsciiRows(data, cols, rows, opts);

    // Resize display canvas sharply to container dimensions
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const logicalWidth = mode === 'split' ? 768 : 1280;
    const logicalHeight = Math.round(logicalWidth * (video.videoHeight / video.videoWidth));

    if (asciiCanvas.width !== logicalWidth * dpr || asciiCanvas.height !== logicalHeight * dpr) {
      asciiCanvas.width = logicalWidth * dpr;
      asciiCanvas.height = logicalHeight * dpr;
    }

    const ctx = asciiCanvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Background polarity matches invert state for Paper/Silver authenticity
    const useInvertedBg = opts.invert && pal.id !== 'paper';
    const bgColor = useInvertedBg ? (pal.id === 'silver' ? '#F4F4F5' : pal.fg) : pal.bg;
    const fgColor = useInvertedBg ? pal.bg : pal.fg;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, logicalWidth, logicalHeight);

    const cellW = logicalWidth / cols;
    const cellH = logicalHeight / rows;
    const fontSize = Math.max(4, Math.min(cellH * 1.12, cellW * 1.92));

    ctx.font = `600 ${fontSize.toFixed(2)}px "JetBrains Mono", ui-monospace, monospace`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    // Crisp monochrome or subtle crimson mid-tone separation
    if (pal.id === 'crimson' && !opts.edgeMode) {
      const charStep = Math.max(1, opts.charset.length - 1);
      for (let y = 0; y < rows; y++) {
        const line = asciiRows[y];
        const py = y * cellH + (cellH - fontSize) * 0.5;
        for (let x = 0; x < cols; x++) {
          const ch = line[x];
          if (ch === ' ') continue;
          const idx = opts.charset.indexOf(ch);
          const ratio = idx >= 0 ? idx / charStep : 0.5;
          ctx.fillStyle = ratio > 0.72 ? pal.fg : ratio > 0.35 ? '#E11D48' : '#7F1D1D';
          ctx.fillText(ch, x * cellW, py);
        }
      }
    } else {
      ctx.fillStyle = fgColor;
      for (let y = 0; y < rows; y++) {
        const py = y * cellH + (cellH - fontSize) * 0.5;
        ctx.fillText(asciiRows[y], 0, py, logicalWidth);
      }
    }
    ctx.restore();

    // Draw reference video onto overlay/split canvas when needed
    const sourceCanvas = sourceCanvasRef.current;
    if (sourceCanvas && (mode === 'compare' || mode === 'split')) {
      if (sourceCanvas.width !== logicalWidth || sourceCanvas.height !== logicalHeight) {
        sourceCanvas.width = logicalWidth;
        sourceCanvas.height = logicalHeight;
      }
      const sCtx = sourceCanvas.getContext('2d');
      if (sCtx) {
        sCtx.drawImage(video, 0, 0, logicalWidth, logicalHeight);
      }
    }

    const now = performance.now();
    if (forceCapture || now - lastCaptureAtRef.current > 240) {
      lastCaptureAtRef.current = now;
      setGridReadout((prev) =>
        prev.cols === cols && prev.rows === rows ? prev : { cols, rows },
      );
      onRowsCapturedRef.current(asciiRows, cols, rows);
    }
  }, [videoRef]);

  // Continuous render loop while playing
  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      drawFrame(false);
      if (isPlaying) {
        rafId = requestAnimationFrame(tick);
      }
    };
    if (isPlaying) {
      rafId = requestAnimationFrame(tick);
    } else {
      drawFrame(true);
    }
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isPlaying, drawFrame]);

  // Listen directly to video decode/seek events so paused seeking always renders crisp frames
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const handleVideoFrame = () => drawFrame(true);
    video.addEventListener('seeked', handleVideoFrame);
    video.addEventListener('loadeddata', handleVideoFrame);
    video.addEventListener('canplay', handleVideoFrame);
    if (video.readyState >= 2) {
      handleVideoFrame();
    }
    return () => {
      video.removeEventListener('seeked', handleVideoFrame);
      video.removeEventListener('loadeddata', handleVideoFrame);
      video.removeEventListener('canplay', handleVideoFrame);
    };
  }, [videoRef, drawFrame]);

  // Redraw immediately when tuning options, palette, view mode, or current time changes
  useEffect(() => {
    drawFrame(true);
  }, [options, palette, viewMode, currentTime, isReady, drawFrame]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const toggleFullscreen = async () => {
    const el = stageContainerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial inside restricted iframes
    }
  };

  const updateWipeFromPointer = (clientX: number, rect: DOMRect) => {
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setWipePercent(Math.max(4, Math.min(96, pct)));
  };

  const safeDuration = duration > 0 ? duration : 220.667;
  const progressPercent = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));

  return (
    <section
      id="stage"
      aria-label="ASCII video stage"
      className="mx-auto max-w-[1440px] px-4 pt-6 sm:px-6 lg:px-8"
    >
      {/* Compact editorial masthead */}
      <div
        className={`mx-auto mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 transition-[max-width] duration-200 ${
          viewMode === 'split' ? 'max-w-[1440px]' : 'max-w-[1040px]'
        }`}
      >
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1
            className="font-display text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl"
            style={{ textWrap: 'balance' }}
          >
            Bad Apple!! — Ado Cover
          </h1>
          <span className="text-sm text-zinc-400">
            Real-time monochrome ASCII recreation
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-zinc-400">
          <span>{activeChapter.title}</span>
          <span aria-hidden="true">·</span>
          <span>
            {gridReadout.cols} × {gridReadout.rows} chars
          </span>
        </div>
      </div>

      {/* Main Cinema Viewport */}
      <div
        ref={stageContainerRef}
        className={`relative mx-auto overflow-hidden rounded-lg border border-zinc-800 bg-[#050505] transition-[max-width] duration-200 ${
          isFullscreen
            ? 'flex max-w-none flex-col justify-center rounded-none border-none'
            : viewMode === 'split'
              ? 'max-w-[1440px]'
              : 'max-w-[1040px]'
        }`}
      >
        <div
          className={`relative w-full ${
            viewMode === 'split'
              ? 'grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-zinc-800'
              : 'aspect-video'
          }`}
        >
          {/* ASCII Surface */}
          <div
            className={`relative overflow-hidden bg-[#050505] ${
              viewMode === 'split' ? 'aspect-video' : 'h-full w-full'
            }`}
          >
            <canvas
              ref={asciiCanvasRef}
              data-testid="ascii-canvas"
              className="block h-full w-full object-contain cursor-pointer"
              onClick={() => {
                if (viewMode !== 'compare') onTogglePlay();
              }}
              aria-label="Live ASCII art recreation canvas"
            />
            {viewMode === 'split' && (
              <div className="pointer-events-none absolute top-3 left-3 bg-black/75 px-2 py-0.5 font-mono text-[11px] text-zinc-200">
                ASCII Output
              </div>
            )}
          </div>

          {/* Original Video Surface (Side-by-Side) */}
          {viewMode === 'split' && (
            <div className="relative aspect-video overflow-hidden bg-black">
              <canvas
                ref={sourceCanvasRef}
                data-testid="source-canvas"
                className="block h-full w-full object-contain cursor-pointer"
                onClick={onTogglePlay}
                aria-label="Original Bad Apple video frame"
              />
              <div className="pointer-events-none absolute top-3 left-3 bg-black/75 px-2 py-0.5 font-mono text-[11px] text-zinc-200">
                Original Video
              </div>
            </div>
          )}

          {/* Split Wipe Overlay (Compare Mode) */}
          {viewMode === 'compare' && (
            <div
              className="absolute inset-0 select-none touch-none"
              onPointerDown={(e) => {
                setIsDraggingWipe(true);
                e.currentTarget.setPointerCapture(e.pointerId);
                updateWipeFromPointer(e.clientX, e.currentTarget.getBoundingClientRect());
              }}
              onPointerMove={(e) => {
                if (!isDraggingWipe) return;
                updateWipeFromPointer(e.clientX, e.currentTarget.getBoundingClientRect());
              }}
              onPointerUp={() => setIsDraggingWipe(false)}
              onPointerCancel={() => setIsDraggingWipe(false)}
            >
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - wipePercent}% 0 0)` }}
              >
                <canvas
                  ref={sourceCanvasRef}
                  data-testid="compare-source-canvas"
                  className="block h-full w-full object-contain"
                  aria-label="Original video wipe comparison layer"
                />
                <div className="pointer-events-none absolute top-3 left-3 bg-black/75 px-2 py-0.5 font-mono text-[11px] text-zinc-200">
                  Original
                </div>
              </div>
              <div className="pointer-events-none absolute top-3 right-3 bg-black/75 px-2 py-0.5 font-mono text-[11px] text-zinc-200">
                ASCII
              </div>
              <div
                className="pointer-events-none absolute inset-y-0 w-px bg-[#E11D48]"
                style={{ left: `${wipePercent}%` }}
              >
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-9 w-9 rounded-full border border-[#E11D48] bg-[#050505]/90 flex items-center justify-center text-[11px] font-mono text-zinc-100">
                  ↔
                </div>
              </div>
            </div>
          )}

          {/* Loading or Error States */}
          {!isReady && !hasError && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#050505]/85">
              <p className="font-mono text-sm text-zinc-300">Loading video frames...</p>
            </div>
          )}

          {hasError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#050505]/95 p-6 text-center">
              <p className="text-sm font-medium text-zinc-100">
                Could not load the Bad Apple video file.
              </p>
              <p className="text-xs text-zinc-400">
                Reload the page to retry decoding the local video asset.
              </p>
            </div>
          )}

          {/* Subtle corner Play button overlay when paused on desktop */}
          {isReady && !isPlaying && !hasError && viewMode === 'ascii' && (
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label="Play video"
              className="group absolute bottom-5 right-5 hidden sm:inline-flex items-center gap-2 rounded-md border border-zinc-700/90 bg-black/80 px-4 py-2 text-xs font-semibold text-zinc-100 backdrop-blur-sm transition-all duration-150 hover:border-[#E11D48] hover:bg-[#E11D48] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Play with audio
            </button>
          )}
        </div>

        {/* Transport Bar */}
        <div className="border-t border-zinc-800/90 bg-[#0B0B0D] px-4 py-3 sm:px-5">
          {/* Timeline scrubber with chapter markers */}
          <div className="relative mb-2.5 flex items-center">
            <div className="relative h-5 w-full flex items-center">
              <div className="absolute inset-x-0 h-1 rounded-full bg-zinc-800" />
              <div
                className="absolute left-0 h-1 rounded-full bg-[#E11D48]"
                style={{ width: `${progressPercent}%` }}
              />
              {BAD_APPLE_CHAPTERS.map((chapter) => {
                const pos = Math.min(100, Math.max(0, (chapter.time / safeDuration) * 100));
                if (chapter.time === 0) return null;
                return (
                  <span
                    key={chapter.id}
                    aria-hidden="true"
                    title={`${formatTimestamp(chapter.time)} · ${chapter.title}`}
                    className="pointer-events-none absolute h-2.5 w-px bg-zinc-500/80"
                    style={{ left: `${pos}%` }}
                  />
                );
              })}
              <input
                type="range"
                min={0}
                max={safeDuration}
                step={0.1}
                value={currentTime}
                onChange={(e) => onSeek(Number(e.target.value))}
                aria-label="Seek timeline"
                className="studio-slider relative z-10 w-full opacity-90"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Left playback cluster */}
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-zinc-100 text-zinc-950 transition-colors duration-150 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4 fill-current translate-x-[1px]" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={onRestart}
                aria-label="Restart video"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md text-zinc-400 transition-colors duration-150 hover:bg-zinc-800/80 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="font-mono text-xs tabular-nums text-zinc-300 whitespace-nowrap">
                <span data-testid="time-current">{formatTimestamp(currentTime)}</span>
                <span className="text-zinc-600 mx-1">/</span>
                <span className="text-zinc-500">{formatTimestamp(safeDuration)}</span>
              </div>
            </div>

            {/* Right audio, speed, loop & fullscreen cluster */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md text-zinc-400 transition-colors duration-150 hover:bg-zinc-800/80 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] cursor-pointer"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => onVolumeChange(Number(e.target.value))}
                  aria-label="Volume"
                  className="studio-slider hidden w-20 sm:block"
                />
              </div>

              <label className="sr-only" htmlFor="speed-select">
                Playback speed
              </label>
              <select
                id="speed-select"
                value={playbackRate}
                onChange={(e) => onRateChange(Number(e.target.value))}
                className="h-9 rounded-md border border-zinc-800 bg-[#121216] px-2.5 font-mono text-xs text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] cursor-pointer"
              >
                {SPEED_OPTIONS.map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}x
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={onToggleLoop}
                aria-label={isLooping ? 'Disable loop' : 'Enable loop'}
                aria-pressed={isLooping}
                className={`inline-flex h-10 w-10 items-center justify-center rounded-md transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] cursor-pointer ${
                  isLooping
                    ? 'bg-[#E11D48]/15 text-[#F43F5E]'
                    : 'text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-100'
                }`}
              >
                <Repeat className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-md text-zinc-400 transition-colors duration-150 hover:bg-zinc-800/80 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
