import {
  baseline,
  nextReading,
  seeded,
  sparkPath,
  spikeBoost,
  splitAcrossStories,
  summary,
} from './audience';

describe('audience simulation', () => {
  it('is repeatable with the same seed', () => {
    const a = seeded(42);
    const b = seeded(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });

  it('follows the day: evenings busier than 3 a.m.', () => {
    const opts = { peak: 10_000, noise: 0 };
    expect(baseline(20, 0, opts)).toBe(10_000);
    expect(baseline(3, 0, opts)).toBeLessThan(1_000);
  });

  it('a push alert brings a jump that fades', () => {
    expect(spikeBoost(-1, 100)).toBe(0);
    expect(spikeBoost(0, 100)).toBe(100);
    expect(spikeBoost(20, 100)).toBeLessThan(10);
  });

  it('never goes below zero', () => {
    const r = nextReading(undefined, new Date(2026, 0, 1, 3), () => 0, { peak: 10, noise: 1 });
    expect(r.readers).toBe(0);
  });

  it('summarises the window', () => {
    const readings = [100, 100, 200, 200].map((readers, i) => ({ at: i, readers }));
    expect(summary(readings)).toEqual({ current: 200, peak: 200, average: 150, trend: 100 });
    expect(summary([])).toEqual({ current: 0, peak: 0, average: 0, trend: 0 });
  });

  it('shares the live total between stories, biggest first', () => {
    const stories = [
      { id: 'a', title: 'A', section: 'x', readers: 0 },
      { id: 'b', title: 'B', section: 'x', readers: 0 },
    ];
    const out = splitAcrossStories(1000, stories, [1, 3], () => 0.5);
    expect(out.map((s) => s.id)).toEqual(['b', 'a']);
    expect(out[0].readers + out[1].readers).toBe(1000);
  });

  it('draws a sparkline path', () => {
    expect(sparkPath([1], 100, 10)).toBe('');
    expect(sparkPath([0, 10], 100, 10)).toBe('M0.0,8.0 L100.0,2.0');
  });
});
