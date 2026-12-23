import { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import {
  AsciiOptions,
  PalettePreset,
  formatTimestamp,
  generateJsSnippet,
  generatePythonCode,
  generateStandaloneHtmlCode,
} from '../utils/asciiEngine';

type ExportTab = 'frame' | 'python' | 'html' | 'js';

interface CodeExportSectionProps {
  frameText: string;
  frameCols: number;
  frameRows: number;
  currentTime: number;
  options: AsciiOptions;
  palette: PalettePreset;
  onCopyText: (content: string, label: string) => void;
  onDownloadFile: (content: string, filename: string, mimeType: string) => void;
}

const TABS: { id: ExportTab; label: string }[] = [
  { id: 'frame', label: 'Current Frame (.txt)' },
  { id: 'python', label: 'Python Player (.py)' },
  { id: 'html', label: 'Standalone HTML (.html)' },
  { id: 'js', label: 'TypeScript Converter (.ts)' },
];

export function CodeExportSection({
  frameText,
  frameCols,
  frameRows,
  currentTime,
  options,
  palette,
  onCopyText,
  onDownloadFile,
}: CodeExportSectionProps) {
  const [activeTab, setActiveTab] = useState<ExportTab>('frame');
  const [localCopied, setLocalCopied] = useState(false);

  const activePayload = useMemo(() => {
    const timeTag = formatTimestamp(currentTime).replace(':', 'm') + 's';
    switch (activeTab) {
      case 'frame':
        return {
          content: frameText || 'Press play or seek to capture the current ASCII frame.',
          filename: `bad-apple-frame-${timeTag}.txt`,
          mimeType: 'text/plain;charset=utf-8',
          label: 'ASCII frame text',
          meta: `${frameCols} × ${frameRows} chars · ${formatTimestamp(currentTime)}`,
        };
      case 'python':
        return {
          content: generatePythonCode(options),
          filename: 'bad_apple_ascii.py',
          mimeType: 'text/x-python;charset=utf-8',
          label: 'Python ASCII script',
          meta: `OpenCV terminal player · ${options.cols} cols`,
        };
      case 'html':
        return {
          content: generateStandaloneHtmlCode(options, palette),
          filename: 'bad_apple_ascii.html',
          mimeType: 'text/html;charset=utf-8',
          label: 'Standalone HTML player',
          meta: `Self-contained browser player · ${palette.label} palette`,
        };
      case 'js':
        return {
          content: generateJsSnippet(options),
          filename: 'frameToAscii.ts',
          mimeType: 'text/plain;charset=utf-8',
          label: 'TypeScript converter',
          meta: `Canvas sampler function · ${options.cols} cols`,
        };
    }
  }, [activeTab, frameText, frameCols, frameRows, currentTime, options, palette]);

  const handleCopy = () => {
    onCopyText(activePayload.content, activePayload.label);
    setLocalCopied(true);
    window.setTimeout(() => setLocalCopied(false), 1800);
  };

  return (
    <section
      id="code"
      aria-label="ASCII frame text and source code"
      className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="border-t border-zinc-800/80 pt-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-tight text-zinc-100">
              ASCII Text &amp; Source Code
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Copy the live ASCII frame directly or grab runnable code pre-configured with your current render settings.
            </p>
          </div>
          <span className="font-mono text-xs text-zinc-400">{activePayload.meta}</span>
        </div>

        {/* Tab strip + actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-lg border border-zinc-800 bg-[#0D0D10] px-3 py-2.5">
          <div role="tablist" aria-label="Export format" className="flex flex-wrap gap-1">
            {TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-zinc-100 text-zinc-950'
                      : 'text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-100 transition-colors duration-150 hover:border-zinc-500 whitespace-nowrap cursor-pointer"
            >
              {localCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#4ADE80]" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                onDownloadFile(activePayload.content, activePayload.filename, activePayload.mimeType)
              }
              className="inline-flex items-center gap-1.5 rounded-md bg-[#E11D48] px-3 py-1.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#BE123C] whitespace-nowrap cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download
            </button>
          </div>
        </div>

        {/* Code / ASCII Frame preview */}
        <div className="rounded-b-lg border-x border-b border-zinc-800 bg-[#070709]">
          <pre
            data-testid="export-preview"
            className={`code-scroll overflow-auto p-4 font-mono text-zinc-200 leading-[1.05] ${
              activeTab === 'frame'
                ? 'max-h-[460px] text-[7px] sm:text-[9px] lg:text-[10px] tracking-[0.02em] whitespace-pre'
                : 'max-h-[460px] text-xs leading-relaxed whitespace-pre'
            }`}
          >
            {activePayload.content}
          </pre>
        </div>
      </div>
    </section>
  );
}
