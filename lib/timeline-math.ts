export interface BundleBarInput {
  className: string;
  size: number;
}

export interface BundleComputationResult<T extends BundleBarInput = BundleBarInput> {
  totalKb: number;
  totalFormatted: string;
  coreKeptKb: number;
  coreKeptFormatted: string;
  barsWithPercent: Array<T & { widthPercent: number; isCoreKept: boolean }>;
}

export interface FundingProgressResult {
  totalSponsors: number;
  displayedSponsors: number;
  goal: number;
  percentExact: number;
  percentLabel: string;
  percentRoundedLabel: string;
}

export function formatKbSize(value: number): string {
  return value.toFixed(2);
}

export function calculateBundleSizes<T extends BundleBarInput>(
  bars: T[],
  coreKeptModules: string[]
): BundleComputationResult<T> {
  const coreSet = new Set(coreKeptModules);
  const totalRaw = bars.reduce((sum, bar) => sum + bar.size, 0);
  const totalKb = Math.round(totalRaw * 100) / 100;
  let coreRaw = 0;

  const barsWithPercent = bars.map((bar) => {
    const isCoreKept = coreSet.has(bar.className);
    if (isCoreKept) {
      coreRaw += bar.size;
    }
    const widthPercent = totalRaw > 0 ? (bar.size / totalRaw) * 100 : 0;
    return {
      ...bar,
      widthPercent,
      isCoreKept,
    };
  });

  const coreKeptKb = Math.round(coreRaw * 100) / 100;
  return {
    totalKb,
    totalFormatted: formatKbSize(totalKb),
    coreKeptKb,
    coreKeptFormatted: formatKbSize(coreKeptKb),
    barsWithPercent,
  };
}

export function calculateFundingProgress(
  sponsorCount: number,
  goal: number,
  displayLimit = 50
): FundingProgressResult {
  const safeGoal = goal > 0 ? goal : 1;
  const displayedSponsors = Math.min(Math.max(0, sponsorCount), displayLimit);
  const percentExact = (Math.max(0, sponsorCount) / safeGoal) * 100;
  const roundedPercent = Math.round(percentExact * 10) / 10;
  return {
    totalSponsors: Math.max(0, sponsorCount),
    displayedSponsors,
    goal: safeGoal,
    percentExact,
    percentLabel: `${roundedPercent}%`,
    percentRoundedLabel: `${Math.round(percentExact)}%`,
  };
}

export function snapScrollProgress(clientX: number, rectLeft: number, rectWidth: number): number {
  if (rectWidth <= 0) return 0;
  const raw = (clientX - rectLeft) / rectWidth;
  const step = 1 / 65;
  const snapped = Math.round(raw / step) * step;
  const rounded = Math.round(snapped * 10000) / 10000;
  return Math.min(1, Math.max(0, rounded));
}

export function validateEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function isSoftwareWebGLRenderer(rendererString: string | null | undefined): boolean {
  if (!rendererString) return false;
  return /(SwiftShader|llvmpipe|softpipe|Software|Basic Render)/i.test(rendererString);
}

export function extractCssTranslateCoords(transformValue: string | null | undefined): {
  x: number;
  y: number;
} | null {
  if (!transformValue) return null;
  const matches = [
    ...transformValue.matchAll(/translate\(\s*([+-]?\d*\.?\d+(?:e[+-]?\d+)?)px\s*,\s*([+-]?\d*\.?\d+(?:e[+-]?\d+)?)px\s*\)/gi),
  ];
  if (matches.length > 0) {
    const last = matches[matches.length - 1];
    const x = Number.parseFloat(last[1]);
    const y = Number.parseFloat(last[2]);
    if (Number.isFinite(x) && Number.isFinite(y)) {
      return { x, y };
    }
  }
  return null;
}

export function getInitialsMonogram(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'A';
  const parts = cleaned.split(/[\s_-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}
