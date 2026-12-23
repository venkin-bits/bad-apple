import { RotateCcw } from 'lucide-react';
import {
  AsciiOptions,
  CHARSETS,
  CharsetId,
  PALETTES,
  PaletteId,
  ViewMode,
} from '../utils/asciiEngine';

interface ControlPanelProps {
  options: AsciiOptions;
  charsetId: CharsetId;
  paletteId: PaletteId;
  viewMode: ViewMode;
  onCharsetChange: (id: CharsetId) => void;
  onPaletteChange: (id: PaletteId) => void;
  onViewModeChange: (mode: ViewMode) => void;
  onOptionsChange: (patch: Partial<AsciiOptions>) => void;
  onReset: () => void;
}

const VIEW_MODES: { id: ViewMode; label: string }[] = [
  { id: 'ascii', label: 'ASCII' },
  { id: 'compare', label: 'Compare Wipe' },
  { id: 'split', label: 'Side by Side' },
];

export function ControlPanel({
  options,
  charsetId,
  paletteId,
  viewMode,
  onCharsetChange,
  onPaletteChange,
  onViewModeChange,
  onOptionsChange,
  onReset,
}: ControlPanelProps) {
  return (
    <section
      id="controls"
      aria-label="ASCII rendering controls"
      className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-6 lg:px-8"
    >
      <div className="border-t border-zinc-800/80 pt-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-lg font-semibold tracking-tight text-zinc-100">
            Render Controls
          </h2>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] rounded-sm cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset defaults
          </button>
        </div>

        {/* Row 1: Mode, Character Set, Palette */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* View Mode */}
          <div className="lg:col-span-3">
            <span className="mb-2 block text-xs font-medium text-zinc-400">View mode</span>
            <div className="inline-flex w-full rounded-md border border-zinc-800 bg-[#0D0D10] p-1">
              {VIEW_MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onViewModeChange(mode.id)}
                  aria-pressed={viewMode === mode.id}
                  className={`flex-1 rounded px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    viewMode === mode.id
                      ? 'bg-zinc-100 text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {/* Character Set */}
          <div className="lg:col-span-5">
            <span className="mb-2 block text-xs font-medium text-zinc-400">Character set</span>
            <div className="flex flex-wrap gap-1.5">
              {CHARSETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onCharsetChange(preset.id)}
                  aria-pressed={charsetId === preset.id}
                  title={preset.note}
                  className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    charsetId === preset.id
                      ? 'border-[#E11D48] bg-[#E11D48]/15 text-white'
                      : 'border-zinc-800 bg-[#0D0D10] text-zinc-300 hover:border-zinc-700 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Palette */}
          <div className="lg:col-span-4">
            <span className="mb-2 block text-xs font-medium text-zinc-400">Palette</span>
            <div className="flex flex-wrap gap-2">
              {PALETTES.map((pal) => (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() => onPaletteChange(pal.id)}
                  aria-pressed={paletteId === pal.id}
                  className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    paletteId === pal.id
                      ? 'border-[#E11D48] bg-[#E11D48]/15 text-white'
                      : 'border-zinc-800 bg-[#0D0D10] text-zinc-300 hover:border-zinc-700 hover:text-white'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 rounded-full border border-zinc-600 shrink-0"
                    style={{ background: pal.swatch }}
                  />
                  {pal.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Row 2: Precision sliders & silhouette toggles */}
        <div className="mt-6 grid grid-cols-1 gap-6 border-t border-zinc-800/60 pt-5 sm:grid-cols-2 lg:grid-cols-4 items-end">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label htmlFor="cols-slider" className="font-medium text-zinc-300">
                Width (columns)
              </label>
              <span className="font-mono tabular-nums text-zinc-400">{options.cols}</span>
            </div>
            <input
              id="cols-slider"
              type="range"
              min={60}
              max={200}
              step={4}
              value={options.cols}
              onChange={(e) => onOptionsChange({ cols: Number(e.target.value) })}
              className="studio-slider w-full"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label htmlFor="contrast-slider" className="font-medium text-zinc-300">
                Contrast
              </label>
              <span className="font-mono tabular-nums text-zinc-400">
                {options.contrast.toFixed(2)}×
              </span>
            </div>
            <input
              id="contrast-slider"
              type="range"
              min={0.6}
              max={3.0}
              step={0.05}
              value={options.contrast}
              onChange={(e) => onOptionsChange({ contrast: Number(e.target.value) })}
              className="studio-slider w-full"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label htmlFor="threshold-slider" className="font-medium text-zinc-300">
                Silhouette snap
              </label>
              <span className="font-mono tabular-nums text-zinc-400">
                {Math.round(options.threshold * 100)}%
              </span>
            </div>
            <input
              id="threshold-slider"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={options.threshold}
              onChange={(e) => onOptionsChange({ threshold: Number(e.target.value) })}
              className="studio-slider w-full"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOptionsChange({ invert: !options.invert })}
              aria-pressed={options.invert}
              className={`flex-1 rounded-md border px-3 py-2 text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                options.invert
                  ? 'border-zinc-100 bg-zinc-100 text-zinc-950'
                  : 'border-zinc-800 bg-[#0D0D10] text-zinc-200 hover:border-zinc-600'
              }`}
            >
              Invert polarity
            </button>
            <button
              type="button"
              onClick={() => onOptionsChange({ edgeMode: !options.edgeMode })}
              aria-pressed={options.edgeMode}
              className={`flex-1 rounded-md border px-3 py-2 text-xs font-medium transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                options.edgeMode
                  ? 'border-[#E11D48] bg-[#E11D48]/15 text-white'
                  : 'border-zinc-800 bg-[#0D0D10] text-zinc-200 hover:border-zinc-600'
              }`}
            >
              Edge outlines
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
