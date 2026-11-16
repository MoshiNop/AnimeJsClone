import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CORE_KEPT_MODULES,
  FUNDING_DISPLAY_LIMIT,
  FUNDING_GOAL,
  GITHUB_SPONSORS,
  MODULE_CHART_BARS,
} from './anime-site-data';
import {
  calculateBundleSizes,
  calculateFundingProgress,
  extractCssTranslateCoords,
  getInitialsMonogram,
  isSoftwareWebGLRenderer,
  snapScrollProgress,
  validateEmail,
} from './timeline-math';

test('calculateBundleSizes computes exact 27.13 KB total and 11.50 KB core sizes', () => {
  const result = calculateBundleSizes(MODULE_CHART_BARS, CORE_KEPT_MODULES);
  assert.equal(result.totalKb, 27.13);
  assert.equal(result.totalFormatted, '27.13');
  assert.equal(result.coreKeptKb, 11.5);
  assert.equal(result.coreKeptFormatted, '11.50');
  const sumPercentages = result.barsWithPercent.reduce((acc, b) => acc + b.widthPercent, 0);
  assert.ok(Math.abs(sumPercentages - 100) < 1e-6);
});

test('calculateFundingProgress handles 56/500 sponsors and 50 avatar display cap', () => {
  const result = calculateFundingProgress(GITHUB_SPONSORS.length, FUNDING_GOAL, FUNDING_DISPLAY_LIMIT);
  assert.equal(result.totalSponsors, 56);
  assert.equal(result.displayedSponsors, 50);
  assert.equal(result.percentLabel, '11.2%');
  assert.equal(result.percentRoundedLabel, '11%');
});

test('snapScrollProgress snaps to 1/65 steps and clamps [0, 1]', () => {
  assert.equal(snapScrollProgress(0, 100, 200), 0);
  assert.equal(snapScrollProgress(400, 100, 200), 1);
  assert.equal(snapScrollProgress(200, 100, 200), 0.5077);
  assert.equal(snapScrollProgress(100, 100, 0), 0);
});

test('extractCssTranslateCoords parses both CSS2DRenderer formats cleanly', () => {
  assert.deepEqual(
    extractCssTranslateCoords('translate(-50%, -50%) translate(124.5px, 310px)'),
    { x: 124.5, y: 310 }
  );
  assert.deepEqual(
    extractCssTranslateCoords('translate(-50%,-50%) translate(-42.25px,180.75px)'),
    { x: -42.25, y: 180.75 }
  );
  assert.equal(extractCssTranslateCoords(''), null);
});

test('isSoftwareWebGLRenderer identifies headless/software renderers and leaves GPUs untouched', () => {
  assert.equal(
    isSoftwareWebGLRenderer('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)))'),
    true
  );
  assert.equal(isSoftwareWebGLRenderer('llvmpipe (LLVM 15.0.7, 256 bits)'), true);
  assert.equal(isSoftwareWebGLRenderer('ANGLE (Apple, Apple M3 Pro, OpenGL 4.1)'), false);
  assert.equal(isSoftwareWebGLRenderer(null), false);
});

test('validateEmail and getInitialsMonogram handle valid, invalid, and single-word inputs', () => {
  assert.equal(validateEmail('julian@animejs.com'), true);
  assert.equal(validateEmail('invalid-email'), false);
  assert.equal(validateEmail('   '), false);
  assert.equal(getInitialsMonogram('Julian Garnier'), 'JG');
  assert.equal(getInitialsMonogram('Makio64'), 'MA');
});
