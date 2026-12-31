import { Reading, StoryStat } from './models';

/** Small seeded random generator (mulberry32) so the demo data is the same on every run and in tests. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Typical share of the daily peak by hour (0–23): quiet at night, busy at breakfast and evening. */
const DAY_CURVE = [
  0.12, 0.08, 0.06, 0.05, 0.06, 0.1, 0.28, 0.55, 0.78, 0.72, 0.66, 0.64, 0.7, 0.66, 0.6, 0.58, 0.62,
  0.72, 0.85, 0.95, 1, 0.82, 0.55, 0.3,
];

export interface SimOptions {
  peak: number; // readers at the busiest minute
  noise: number; // 0–1
}

/** Expected readers for a moment, before noise and spikes. */
export function baseline(hour: number, minute: number, opts: SimOptions): number {
  const now = DAY_CURVE[hour % 24];
  const next = DAY_CURVE[(hour + 1) % 24];
  return opts.peak * (now + (next - now) * (minute / 60));
}

/** A push alert brings a jump that fades over about 20 minutes. */
export function spikeBoost(minutesSinceAlert: number, size: number): number {
  if (minutesSinceAlert < 0) return 0;
  return size * Math.exp(-minutesSinceAlert / 8);
}

export function nextReading(
  prev: Reading | undefined,
  at: Date,
  rand: () => number,
  opts: SimOptions,
  alertAt?: number,
): Reading {
  const base = baseline(at.getHours(), at.getMinutes(), opts);
  const spike = alertAt ? spikeBoost((at.getTime() - alertAt) / 60_000, opts.peak * 0.6) : 0;
  const target = base + spike;
  const smoothed = prev ? prev.readers * 0.7 + target * 0.3 : target;
  const jitter = 1 + (rand() - 0.5) * 2 * opts.noise;
  return { at: at.getTime(), readers: Math.max(0, Math.round(smoothed * jitter)) };
}

export function summary(readings: Reading[]): {
  current: number;
  peak: number;
  average: number;
  trend: number;
} {
  if (!readings.length) return { current: 0, peak: 0, average: 0, trend: 0 };
  const values = readings.map((r) => r.readers);
  const current = values[values.length - 1];
  const half = Math.max(1, Math.floor(values.length / 2));
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const before = avg(values.slice(0, half));
  const after = avg(values.slice(-half));
  return {
    current,
    peak: Math.max(...values),
    average: Math.round(avg(values)),
    trend: before === 0 ? 0 : Math.round(((after - before) / before) * 100),
  };
}

/** Share the live total between stories, keeping each story's weight but adding a little movement. */
export function splitAcrossStories(
  total: number,
  stories: StoryStat[],
  weights: number[],
  rand: () => number,
): StoryStat[] {
  const moved = weights.map((w) => w * (0.9 + rand() * 0.2));
  const sum = moved.reduce((a, b) => a + b, 0) || 1;
  return stories
    .map((s, i) => ({ ...s, readers: Math.round((total * moved[i]) / sum) }))
    .sort((a, b) => b.readers - a.readers);
}

/** SVG path for a sparkline that fills a width × height box. */
export function sparkPath(values: number[], width: number, height: number): string {
  if (values.length < 2) return '';
  const max = Math.max(...values) || 1;
  const min = Math.min(...values);
  const span = max - min || 1;
  const step = width / (values.length - 1);
  return values
    .map(
      (v, i) =>
        `${i === 0 ? 'M' : 'L'}${(i * step).toFixed(1)},${(height - ((v - min) / span) * (height - 4) - 2).toFixed(1)}`,
    )
    .join(' ');
}
