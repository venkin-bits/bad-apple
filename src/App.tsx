import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AsciiOptions,
  CHARSETS,
  ChapterMarker,
  CharsetId,
  DEFAULT_OPTIONS,
  PaletteId,
  VIDEO_DURATION,
  VIDEO_SRC,
  ViewMode,
  asciiRowsToText,
  findActiveChapter,
  getPaletteById,
} from './utils/asciiEngine';
import { Header } from './components/Header';
import { AsciiStage } from './components/AsciiStage';
import { ControlPanel } from './components/ControlPanel';
import { ChapterStrip } from './components/ChapterStrip';
import { CodeExportSection } from './components/CodeExportSection';

export default function App() {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [options, setOptions] = useState<AsciiOptions>(DEFAULT_OPTIONS);
  const [charsetId, setCharsetId] = useState<CharsetId>('badapple');
  const [paletteId, setPaletteId] = useState<PaletteId>('silver');
  const [viewMode, setViewMode] = useState<ViewMode>('ascii');

  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(VIDEO_DURATION);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [isLooping, setIsLooping] = useState(true);

  const [frameText, setFrameText] = useState('');
  const [frameDims, setFrameDims] = useState({ cols: DEFAULT_OPTIONS.cols, rows: 37 });
  const [headerCopied, setHeaderCopied] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const palette = useMemo(() => getPaletteById(paletteId), [paletteId]);
  const activeChapter = useMemo(() => findActiveChapter(currentTime), [currentTime]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2200);
  }, []);

  const handleSeek = useCallback((time: number) => {
    const video = videoRef.current;
    if (!video) return;
    const maxTime = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : VIDEO_DURATION;
    const target = Math.max(0, Math.min(maxTime, time));
    video.currentTime = target;
    setCurrentTime(target);
  }, []);

  const handleTogglePlay = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      try {
        await video.play();
        setIsPlaying(true);
      } catch {
        // Fallback muted autoplay if audio playback is blocked
        video.muted = true;
        setIsMuted(true);
        try {
          await video.play();
          setIsPlaying(true);
          showToast('Playing muted (click audio icon to unmute)');
        } catch {
          setIsPlaying(false);
        }
      }
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }, [showToast]);

  const handleRestart = useCallback(() => {
    handleSeek(0);
    const video = videoRef.current;
    if (video && video.paused) {
      video.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  }, [handleSeek]);

  const handleToggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && volume === 0) {
      video.volume = 0.7;
      setVolume(0.7);
    }
  }, [volume]);

  const handleVolumeChange = useCallback((nextVolume: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = nextVolume;
    setVolume(nextVolume);
    if (nextVolume > 0 && video.muted) {
      video.muted = false;
      setIsMuted(false);
    }
  }, []);

  const handleRateChange = useCallback((rate: number) => {
    const video = videoRef.current;
    if (video) video.playbackRate = rate;
    setPlaybackRate(rate);
  }, []);

  const handleToggleLoop = useCallback(() => {
    setIsLooping((prev) => {
      const next = !prev;
      if (videoRef.current) videoRef.current.loop = next;
      return next;
    });
  }, []);

  const handleCharsetChange = useCallback((id: CharsetId) => {
    setCharsetId(id);
    const preset = CHARSETS.find((c) => c.id === id);
    if (preset) {
      setOptions((prev) => ({ ...prev, charset: preset.chars }));
    }
  }, []);

  const handleOptionsChange = useCallback((patch: Partial<AsciiOptions>) => {
    setOptions((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleReset = useCallback(() => {
    setCharsetId('badapple');
    setPaletteId('silver');
    setViewMode('ascii');
    setOptions(DEFAULT_OPTIONS);
    showToast('Reset to default settings');
  }, [showToast]);

  const handleRowsCaptured = useCallback((rows: string[], cols: number, rowsCount: number) => {
    setFrameText(asciiRowsToText(rows));
    setFrameDims((prev) =>
      prev.cols === cols && prev.rows === rowsCount ? prev : { cols, rows: rowsCount },
    );
  }, []);

  const handleCopyText = useCallback(
    async (content: string, label: string) => {
      if (!content) return;
      try {
        await navigator.clipboard.writeText(content);
        showToast(`Copied ${label}`);
      } catch {
        // Fallback textarea copy for restricted clipboard permissions
        const textarea = document.createElement('textarea');
        textarea.value = content;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast(`Copied ${label}`);
      }
    },
    [showToast],
  );

  const handleCopyHeaderFrame = useCallback(() => {
    if (!frameText) return;
    void handleCopyText(frameText, 'ASCII frame');
    setHeaderCopied(true);
    window.setTimeout(() => setHeaderCopied(false), 1800);
  }, [frameText, handleCopyText]);

  const handleDownloadFile = useCallback(
    (content: string, filename: string, mimeType: string) => {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`Downloaded ${filename}`);
    },
    [showToast],
  );

  const handleSelectChapter = useCallback(
    (chapter: ChapterMarker) => {
      handleSeek(chapter.time);
    },
    [handleSeek],
  );

  // Respect URL ?t= and ?autostart=1 query parameters on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const startParam = Number(params.get('t'));
    const autostart = params.get('autostart') === '1';

    const video = videoRef.current;
    if (!video) return;

    const onLoaded = () => {
      setIsReady(true);
      if (Number.isFinite(video.duration) && video.duration > 0) {
        setDuration(video.duration);
      }
      if (Number.isFinite(startParam) && startParam >= 0 && params.has('t')) {
        video.currentTime = Math.min(startParam, video.duration || VIDEO_DURATION);
        setCurrentTime(video.currentTime);
      } else {
        // Show the iconic apple profile silhouette immediately on load
        video.currentTime = 8.5;
        setCurrentTime(8.5);
      }
      if (autostart) {
        video.muted = true;
        setIsMuted(true);
        video.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    };

    const onError = () => setHasError(true);
    const onTimeUpdate = () => setCurrentTime(video.currentTime);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      if (!video.loop) setIsPlaying(false);
    };

    video.volume = volume;
    video.loop = isLooping;

    video.addEventListener('loadeddata', onLoaded);
    video.addEventListener('error', onError);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('ended', onEnded);

    if (video.readyState >= 2) {
      onLoaded();
    }

    return () => {
      video.removeEventListener('loadeddata', onLoaded);
      video.removeEventListener('error', onError);
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('ended', onEnded);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA')
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        void handleTogglePlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleSeek(currentTime + 5);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleSeek(currentTime - 5);
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
      } else if (e.key === 'i' || e.key === 'I') {
        setOptions((prev) => ({ ...prev, invert: !prev.invert }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTogglePlay, handleSeek, currentTime, handleToggleMute]);

  return (
    <div
      className="min-h-screen bg-[#050505] text-[#F4F4F5]"
      data-playing={isPlaying ? 'true' : 'false'}
      data-ready={isReady ? 'true' : 'false'}
    >
      {/* Hidden source video element used for synchronized audio and canvas frame sampling */}
      <video
        ref={videoRef}
        src={VIDEO_SRC}
        preload="auto"
        playsInline
        crossOrigin="anonymous"
        className="sr-only"
      />

      <Header copied={headerCopied} onCopyFrame={handleCopyHeaderFrame} />

      <main>
        <AsciiStage
          videoRef={videoRef}
          options={options}
          palette={palette}
          viewMode={viewMode}
          isPlaying={isPlaying}
          isReady={isReady}
          hasError={hasError}
          currentTime={currentTime}
          duration={duration}
          isMuted={isMuted}
          volume={volume}
          playbackRate={playbackRate}
          isLooping={isLooping}
          activeChapter={activeChapter}
          onTogglePlay={() => void handleTogglePlay()}
          onSeek={handleSeek}
          onRestart={handleRestart}
          onToggleMute={handleToggleMute}
          onVolumeChange={handleVolumeChange}
          onRateChange={handleRateChange}
          onToggleLoop={handleToggleLoop}
          onRowsCaptured={handleRowsCaptured}
        />

        <ControlPanel
          options={options}
          charsetId={charsetId}
          paletteId={paletteId}
          viewMode={viewMode}
          onCharsetChange={handleCharsetChange}
          onPaletteChange={setPaletteId}
          onViewModeChange={setViewMode}
          onOptionsChange={handleOptionsChange}
          onReset={handleReset}
        />

        <ChapterStrip
          activeChapter={activeChapter}
          onSelectChapter={handleSelectChapter}
        />

        <CodeExportSection
          frameText={frameText}
          frameCols={frameDims.cols}
          frameRows={frameDims.rows}
          currentTime={currentTime}
          options={options}
          palette={palette}
          onCopyText={(content, label) => void handleCopyText(content, label)}
          onDownloadFile={handleDownloadFile}
        />
      </main>

      <footer className="border-t border-zinc-900 bg-[#050505]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-6 text-xs text-zinc-500 sm:px-6 lg:px-8">
          <span>Bad Apple!! (Ado Cover) · Client-side canvas ASCII recreation</span>
          <span>Shortcuts: Space play/pause · Arrows seek 5s · M mute · I invert</span>
        </div>
      </footer>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 rounded-md border border-zinc-700 bg-[#121216] px-4 py-2 text-xs font-medium text-zinc-100 shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
