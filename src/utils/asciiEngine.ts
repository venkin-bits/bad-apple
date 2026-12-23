export type CharsetId = 'classic' | 'badapple' | 'blocks' | 'dense' | 'binary' | 'minimal';
export type PaletteId = 'silver' | 'crimson' | 'paper' | 'phosphor';
export type ViewMode = 'ascii' | 'compare' | 'split';

export interface CharsetPreset {
  id: CharsetId;
  label: string;
  chars: string;
  note: string;
}

export interface PalettePreset {
  id: PaletteId;
  label: string;
  bg: string;
  fg: string;
  mid: string;
  accent: string;
  swatch: string;
}

export interface AsciiOptions {
  cols: number;
  charset: string;
  contrast: number;
  /** 0 disables hard silhouette snapping; 0.05..1 blends toward binary threshold */
  threshold: number;
  /** Center cutoff used when threshold > 0 */
  cutoff: number;
  invert: boolean;
  edgeMode: boolean;
  /** Monospace glyph width / height ratio (typically ~0.55) */
  charAspect: number;
}

export interface ChapterMarker {
  id: string;
  time: number;
  title: string;
  subtitle: string;
}

export const VIDEO_SRC = '/assets/aistudio/vidssave.com__Ado_Bad_Apple__________Cover__240P_c618e805.mp4';
export const VIDEO_DURATION = 220.667;

export const CHARSETS: CharsetPreset[] = [
  {
    id: 'badapple',
    label: 'Silhouette',
    chars: '  .::*#%@@',
    note: 'High-contrast ramp tuned for crisp black and white mist',
  },
  {
    id: 'classic',
    label: 'Classic',
    chars: ' .:-=+*#%@',
    note: 'Standard 10-step ASCII luminance ramp',
  },
  {
    id: 'blocks',
    label: 'Blocks',
    chars: ' ░▒▓█',
    note: 'Unicode shade blocks for dense tonal gradients',
  },
  {
    id: 'dense',
    label: 'Detailed',
    chars: " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
    note: '70-character ramp for fine studio lighting falloff',
  },
  {
    id: 'minimal',
    label: 'Minimal',
    chars: ' .oO@',
    note: 'Five bold geometric glyphs',
  },
  {
    id: 'binary',
    label: 'Binary',
    chars: ' 01',
    note: 'Two-symbol binary silhouette mask',
  },
];

export const PALETTES: PalettePreset[] = [
  {
    id: 'silver',
    label: 'Silver',
    bg: '#050505',
    fg: '#F4F4F5',
    mid: '#71717A',
    accent: '#E11D48',
    swatch: 'linear-gradient(135deg, #F4F4F5 50%, #050505 50%)',
  },
  {
    id: 'crimson',
    label: 'Crimson',
    bg: '#0A0406',
    fg: '#F4F4F5',
    mid: '#B91C1C',
    accent: '#E11D48',
    swatch: 'linear-gradient(135deg, #E11D48 50%, #0A0406 50%)',
  },
  {
    id: 'paper',
    label: 'Paper',
    bg: '#F4F4F0',
    fg: '#09090B',
    mid: '#52525B',
    accent: '#E11D48',
    swatch: 'linear-gradient(135deg, #09090B 50%, #F4F4F0 50%)',
  },
  {
    id: 'phosphor',
    label: 'Terminal',
    bg: '#040905',
    fg: '#4ADE80',
    mid: '#166534',
    accent: '#4ADE80',
    swatch: 'linear-gradient(135deg, #4ADE80 50%, #040905 50%)',
  },
];

export const BAD_APPLE_CHAPTERS: ChapterMarker[] = [
  { id: 'intro', time: 0, title: 'Spotlight Intro', subtitle: 'Silhouette emerges in haze' },
  { id: 'apple', time: 8.5, title: 'The Apple', subtitle: 'Profile bite transition' },
  { id: 'drop', time: 14.5, title: 'First Inversion', subtitle: 'Mic stand flash cut' },
  { id: 'verse', time: 30, title: 'Verse One', subtitle: 'Gestures against studio mist' },
  { id: 'prechorus', time: 56, title: 'Pre-Chorus', subtitle: 'Arms rising into contrast' },
  { id: 'bridge', time: 84, title: 'White Curtains', subtitle: 'Backlit draped stage' },
  { id: 'mirror-hands', time: 92.5, title: 'Mirror Touch', subtitle: 'Dual silhouettes meet' },
  { id: 'burst', time: 111, title: 'Inversion Burst', subtitle: 'High-tempo spinning cuts' },
  { id: 'parasol', time: 143.5, title: 'Parasol', subtitle: 'Umbrella shadow profile' },
  { id: 'duality', time: 153, title: 'Dual Profile', subtitle: 'Mirrored facing frames' },
  { id: 'finale', time: 181, title: 'Curtain Finale', subtitle: 'Reflective floor climax' },
  { id: 'horizon', time: 209, title: 'Horizon Spin', subtitle: 'Split black and white axis' },
  { id: 'credits', time: 216, title: 'Title Card', subtitle: 'Crimson Bad Apple!! end card' },
];

export const DEFAULT_OPTIONS: AsciiOptions = {
  cols: 120,
  charset: CHARSETS[0].chars,
  contrast: 1.28,
  threshold: 0.25,
  cutoff: 0.45,
  invert: false,
  edgeMode: false,
  charAspect: 0.54,
};

export function clamp01(value: number): number {
  if (Number.isNaN(value)) return 0;
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/** ITU-R BT.709 perceptual luminance normalized to [0, 1]. */
export function computeLuminance(r: number, g: number, b: number): number {
  return clamp01((0.2126 * r + 0.7152 * g + 0.0722 * b) / 255);
}

/** Compute ASCII grid size preserving the video's visual aspect ratio. */
export function calculateGridDimensions(
  videoWidth: number,
  videoHeight: number,
  targetCols: number,
  charAspect = 0.54,
): { cols: number; rows: number } {
  const safeCols = Math.max(20, Math.min(240, Math.round(targetCols)));
  if (videoWidth <= 0 || videoHeight <= 0) {
    return { cols: safeCols, rows: Math.max(10, Math.round(safeCols * (9 / 16) * charAspect)) };
  }
  const aspect = videoHeight / videoWidth;
  const rows = Math.max(10, Math.round(safeCols * aspect * charAspect));
  return { cols: safeCols, rows };
}

/** Adjust luminance with contrast curve, optional silhouette threshold blend, and polarity inversion. */
export function adjustLuminance(
  luma: number,
  contrast: number,
  threshold = 0,
  cutoff = 0.45,
  invert = false,
): number {
  const centered = clamp01((clamp01(luma) - 0.5) * contrast + 0.5);
  const t = clamp01(threshold);
  let out = centered;
  if (t > 0) {
    const snapped = centered >= cutoff ? 1 : 0;
    out = centered * (1 - t) + snapped * t;
  }
  return invert ? 1 - out : out;
}

/** Map a normalized [0, 1] luminance value to a glyph in the ramp. */
export function mapLumaToChar(luma: number, charset: string): string {
  const ramp = charset.length > 0 ? charset : ' @';
  const index = Math.round(clamp01(luma) * (ramp.length - 1));
  return ramp[index] ?? ' ';
}

/**
 * Convert an RGBA pixel buffer (width * height * 4 bytes) into ASCII rows.
 * Supports optional Sobel edge outline mode for crisp Bad Apple silhouette contours.
 */
export function imageDataToAsciiRows(
  data: Uint8ClampedArray | number[],
  width: number,
  height: number,
  options: Pick<AsciiOptions, 'charset' | 'contrast' | 'threshold' | 'cutoff' | 'invert' | 'edgeMode'>,
): string[] {
  if (width <= 0 || height <= 0 || data.length < width * height * 4) {
    return [];
  }

  const lumas = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const offset = i * 4;
    const raw = computeLuminance(data[offset], data[offset + 1], data[offset + 2]);
    lumas[i] = adjustLuminance(raw, options.contrast, options.threshold, options.cutoff, options.invert);
  }

  const rows: string[] = new Array(height);

  if (!options.edgeMode) {
    for (let y = 0; y < height; y++) {
      let line = '';
      const rowOffset = y * width;
      for (let x = 0; x < width; x++) {
        line += mapLumaToChar(lumas[rowOffset + x], options.charset);
      }
      rows[y] = line;
    }
    return rows;
  }

  // Sobel edge operator with directional outline characters
  const edgeThreshold = 0.22;
  for (let y = 0; y < height; y++) {
    let line = '';
    for (let x = 0; x < width; x++) {
      if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        line += ' ';
        continue;
      }
      const tl = lumas[(y - 1) * width + (x - 1)];
      const tc = lumas[(y - 1) * width + x];
      const tr = lumas[(y - 1) * width + (x + 1)];
      const ml = lumas[y * width + (x - 1)];
      const mr = lumas[y * width + (x + 1)];
      const bl = lumas[(y + 1) * width + (x - 1)];
      const bc = lumas[(y + 1) * width + x];
      const br = lumas[(y + 1) * width + (x + 1)];

      const gx = -tl - 2 * ml - bl + tr + 2 * mr + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      const mag = Math.hypot(gx, gy);

      if (mag > edgeThreshold) {
        const angle = (Math.atan2(gy, gx) * 180) / Math.PI;
        const absAngle = Math.abs(angle);
        if (absAngle < 22.5 || absAngle > 157.5) {
          line += '|';
        } else if (absAngle > 67.5 && absAngle < 112.5) {
          line += '-';
        } else if (angle > 0) {
          line += '\\';
        } else {
          line += '/';
        }
      } else {
        line += lumas[y * width + x] > 0.85 ? '.' : ' ';
      }
    }
    rows[y] = line;
  }

  return rows;
}

export function asciiRowsToText(rows: string[]): string {
  return rows.join('\n');
}

export function formatTimestamp(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function findActiveChapter(time: number, chapters: ChapterMarker[] = BAD_APPLE_CHAPTERS): ChapterMarker {
  let active = chapters[0];
  for (const chapter of chapters) {
    if (time >= chapter.time - 0.15) {
      active = chapter;
    } else {
      break;
    }
  }
  return active;
}

export function getPaletteById(id: PaletteId): PalettePreset {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

function escapeSingleQuotedPython(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function escapeJsonForScript(str: string): string {
  return JSON.stringify(str).replace(/</g, '\\u003c');
}

/** Generate a runnable Python OpenCV terminal ASCII player matching current settings. */
export function generatePythonCode(options: AsciiOptions): string {
  const escapedCharset = escapeSingleQuotedPython(options.charset);
  return `import os
import sys
import time
import cv2
import numpy as np

# Bad Apple!! ASCII Player
VIDEO_PATH = "bad_apple.mp4"
COLS = ${options.cols}
CHARSET = '${escapedCharset}'
CONTRAST = ${options.contrast.toFixed(2)}
THRESHOLD = ${options.threshold.toFixed(2)}
CUTOFF = ${options.cutoff.toFixed(2)}
INVERT = ${options.invert ? 'True' : 'False'}
CHAR_ASPECT = ${options.charAspect.toFixed(2)}


def frame_to_ascii(frame: np.ndarray) -> str:
    h, w = frame.shape[:2]
    rows = max(10, int(COLS * (h / w) * CHAR_ASPECT))
    small = cv2.resize(frame, (COLS, rows), interpolation=cv2.INTER_AREA)
    gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255.0

    # Contrast & optional silhouette threshold snap
    gray = np.clip((gray - 0.5) * CONTRAST + 0.5, 0.0, 1.0)
    if THRESHOLD > 0:
        snapped = (gray >= CUTOFF).astype(np.float32)
        gray = gray * (1.0 - THRESHOLD) + snapped * THRESHOLD
    if INVERT:
        gray = 1.0 - gray

    indices = np.round(gray * (len(CHARSET) - 1)).astype(np.int32)
    chars = np.array(list(CHARSET))
    return "\\n".join("".join(row) for row in chars[indices])


def main() -> None:
    if not os.path.exists(VIDEO_PATH):
        print(f"Missing video file: {VIDEO_PATH}", file=sys.stderr)
        sys.exit(1)

    cap = cv2.VideoCapture(VIDEO_PATH)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    frame_delay = 1.0 / fps

    sys.stdout.write("\\x1b[2J\\x1b[?25l")  # clear screen & hide cursor
    try:
        while True:
            t0 = time.perf_counter()
            ok, frame = cap.read()
            if not ok:
                break
            ascii_frame = frame_to_ascii(frame)
            sys.stdout.write("\\x1b[H" + ascii_frame)
            sys.stdout.flush()
            remaining = frame_delay - (time.perf_counter() - t0)
            if remaining > 0:
                time.sleep(remaining)
    finally:
        cap.release()
        sys.stdout.write("\\x1b[?25h\\n")


if __name__ == "__main__":
    main()
`;
}

/** Generate a self-contained single-file HTML ASCII player matching current settings. */
export function generateStandaloneHtmlCode(options: AsciiOptions, palette: PalettePreset): string {
  const safeChars = escapeJsonForScript(options.charset);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Bad Apple!! ASCII</title>
  <style>
    * { box-sizing: border-box; margin: 0; }
    body {
      background: ${palette.bg};
      color: ${palette.fg};
      font-family: "JetBrains Mono", ui-monospace, monospace;
      min-height: 100vh;
      display: grid;
      place-items: center;
      gap: 16px;
      padding: 24px;
    }
    pre {
      font-size: clamp(4px, 0.72vw, 11px);
      line-height: 1.0;
      letter-spacing: 0.04em;
      white-space: pre;
    }
    .bar { display: flex; gap: 12px; align-items: center; font-family: system-ui, sans-serif; font-size: 13px; }
    button, input[type="file"] { color: ${palette.fg}; background: transparent; border: 1px solid ${palette.mid}; padding: 6px 12px; cursor: pointer; }
  </style>
</head>
<body>
  <pre id="ascii">Drop or select bad_apple.mp4 to play.</pre>
  <div class="bar">
    <input id="picker" type="file" accept="video/*" />
    <button id="toggle">Play / Pause</button>
  </div>
  <video id="video" playsinline crossorigin="anonymous" hidden></video>
  <script>
    const CONFIG = {
      cols: ${options.cols},
      chars: ${safeChars},
      contrast: ${options.contrast.toFixed(2)},
      threshold: ${options.threshold.toFixed(2)},
      cutoff: ${options.cutoff.toFixed(2)},
      invert: ${options.invert},
      charAspect: ${options.charAspect.toFixed(2)},
    };
    const video = document.getElementById("video");
    const pre = document.getElementById("ascii");
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

    function render() {
      if (video.videoWidth > 0) {
        const rows = Math.max(10, Math.round(CONFIG.cols * (video.videoHeight / video.videoWidth) * CONFIG.charAspect));
        canvas.width = CONFIG.cols;
        canvas.height = rows;
        ctx.drawImage(video, 0, 0, CONFIG.cols, rows);
        const data = ctx.getImageData(0, 0, CONFIG.cols, rows).data;
        let out = "";
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < CONFIG.cols; x++) {
            const i = (y * CONFIG.cols + x) * 4;
            let l = clamp01((0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255);
            l = clamp01((l - 0.5) * CONFIG.contrast + 0.5);
            if (CONFIG.threshold > 0) {
              const snap = l >= CONFIG.cutoff ? 1 : 0;
              l = l * (1 - CONFIG.threshold) + snap * CONFIG.threshold;
            }
            if (CONFIG.invert) l = 1 - l;
            out += CONFIG.chars[Math.round(l * (CONFIG.chars.length - 1))];
          }
          out += "\\n";
        }
        pre.textContent = out;
      }
      if (!video.paused && !video.ended) requestAnimationFrame(render);
    }

    document.getElementById("picker").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      video.src = URL.createObjectURL(file);
      video.play();
    });
    document.getElementById("toggle").addEventListener("click", () => {
      if (video.paused) video.play(); else video.pause();
    });
    video.addEventListener("play", render);
    video.addEventListener("loadeddata", render);
  </script>
</body>
</html>
`;
}

/** Generate a minimal reusable JS/TS converter snippet matching current settings. */
export function generateJsSnippet(options: AsciiOptions): string {
  const safeChars = escapeJsonForScript(options.charset);
  return `export function frameToAscii(
  video: HTMLVideoElement,
  cols = ${options.cols},
  chars = ${safeChars},
  contrast = ${options.contrast.toFixed(2)},
  threshold = ${options.threshold.toFixed(2)},
  cutoff = ${options.cutoff.toFixed(2)},
  invert = ${options.invert},
): string {
  const rows = Math.max(10, Math.round(cols * (video.videoHeight / video.videoWidth) * ${options.charAspect.toFixed(2)}));
  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(video, 0, 0, cols, rows);

  const { data } = ctx.getImageData(0, 0, cols, rows);
  const lines: string[] = [];

  for (let y = 0; y < rows; y++) {
    let line = "";
    for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4;
      let l = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
      l = Math.max(0, Math.min(1, (l - 0.5) * contrast + 0.5));
      if (threshold > 0) {
        const snap = l >= cutoff ? 1 : 0;
        l = l * (1 - threshold) + snap * threshold;
      }
      if (invert) l = 1 - l;
      line += chars[Math.round(l * (chars.length - 1))];
    }
    lines.push(line);
  }
  return lines.join("\\n");
}
`;
}
