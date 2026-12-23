import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateGridDimensions,
  computeLuminance,
  adjustLuminance,
  mapLumaToChar,
  imageDataToAsciiRows,
  asciiRowsToText,
  formatTimestamp,
  findActiveChapter,
  generatePythonCode,
  generateStandaloneHtmlCode,
  generateJsSnippet,
  DEFAULT_OPTIONS,
  PALETTES,
} from './asciiEngine';

test('calculateGridDimensions maintains 16:9 aspect with monospace ratio', () => {
  const dims = calculateGridDimensions(426, 240, 120, 0.54);
  assert.equal(dims.cols, 120);
  assert.equal(dims.rows, 37);

  const clamped = calculateGridDimensions(426, 240, 10, 0.54);
  assert.equal(clamped.cols, 20);
});

test('computeLuminance uses BT.709 weights and clamps bounds', () => {
  assert.equal(computeLuminance(0, 0, 0), 0);
  assert.ok(Math.abs(computeLuminance(255, 255, 255) - 1) < 1e-12);
  const green = computeLuminance(0, 255, 0);
  const red = computeLuminance(255, 0, 0);
  const blue = computeLuminance(0, 0, 255);
  assert.ok(green > red && red > blue);
});

test('adjustLuminance handles contrast, silhouette threshold, and invert', () => {
  assert.equal(adjustLuminance(0.2, 1.0, 0, 0.5, true), 0.8);
  assert.equal(adjustLuminance(0.3, 1.0, 1.0, 0.45, false), 0);
  assert.equal(adjustLuminance(0.6, 1.0, 1.0, 0.45, false), 1);
  assert.equal(adjustLuminance(0.6, 1.0, 1.0, 0.45, true), 0);
  assert.ok(adjustLuminance(0.7, 2.0, 0, 0.5, false) > 0.7);
});

test('mapLumaToChar maps extremes accurately and handles empty ramps', () => {
  assert.equal(mapLumaToChar(0, ' .#@'), ' ');
  assert.equal(mapLumaToChar(1, ' .#@'), '@');
  assert.equal(mapLumaToChar(0.5, ' 01'), '0');
  assert.equal(mapLumaToChar(1, ''), '@');
});

test('imageDataToAsciiRows converts RGBA buffer and handles edge mode', () => {
  // 4x3 image: left half black, right half white
  const pixels: number[] = [];
  for (let y = 0; y < 3; y++) {
    for (let x = 0; x < 4; x++) {
      const v = x < 2 ? 0 : 255;
      pixels.push(v, v, v, 255);
    }
  }

  const rows = imageDataToAsciiRows(pixels, 4, 3, {
    charset: ' @',
    contrast: 1,
    threshold: 0,
    cutoff: 0.5,
    invert: false,
    edgeMode: false,
  });
  assert.deepEqual(rows, ['  @@', '  @@', '  @@']);
  assert.equal(asciiRowsToText(rows), '  @@\n  @@\n  @@');

  const edgeRows = imageDataToAsciiRows(pixels, 4, 3, {
    charset: ' @',
    contrast: 1,
    threshold: 0,
    cutoff: 0.5,
    invert: false,
    edgeMode: true,
  });
  assert.equal(edgeRows.length, 3);
  assert.ok(edgeRows[1].includes('|'));
});

test('formatTimestamp formats mm:ss cleanly', () => {
  assert.equal(formatTimestamp(0), '0:00');
  assert.equal(formatTimestamp(8.9), '0:08');
  assert.equal(formatTimestamp(220.667), '3:40');
  assert.equal(formatTimestamp(-5), '0:00');
});

test('findActiveChapter tracks playback position across Bad Apple scenes', () => {
  assert.equal(findActiveChapter(0).id, 'intro');
  assert.equal(findActiveChapter(8.5).id, 'apple');
  assert.equal(findActiveChapter(144).id, 'parasol');
  assert.equal(findActiveChapter(217).id, 'credits');
});

test('code generators reflect active options and palette', () => {
  const opts = {
    ...DEFAULT_OPTIONS,
    cols: 144,
    charset: ' ░▒▓█',
    invert: true,
    contrast: 1.75,
  };
  const py = generatePythonCode(opts);
  assert.ok(py.includes('COLS = 144'));
  assert.ok(py.includes('INVERT = True'));
  assert.ok(py.includes('CONTRAST = 1.75'));
  assert.ok(py.includes('░▒▓█'));

  const html = generateStandaloneHtmlCode(opts, PALETTES[1]);
  assert.ok(html.includes('cols: 144'));
  assert.ok(html.includes('invert: true'));
  assert.ok(html.includes(PALETTES[1].bg));

  const js = generateJsSnippet(opts);
  assert.ok(js.includes('cols = 144'));
  assert.ok(js.includes('invert = true'));
});
