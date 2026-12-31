import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { CLOCK } from './alert-store';
import { nextReading, seeded, splitAcrossStories, summary } from './audience';
import { Reading, StoryStat } from './models';

const STORIES: StoryStat[] = [
  { id: 's1', title: 'Spring flood watch along the Red River', section: 'Local', readers: 0 },
  { id: 's2', title: 'Jets win in overtime at home', section: 'Sports', readers: 0 },
  { id: 's3', title: 'New bus routes start Monday', section: 'City', readers: 0 },
  { id: 's4', title: 'Province announces school funding', section: 'Politics', readers: 0 },
  { id: 's5', title: 'Weekend weather: cold snap ahead', section: 'Weather', readers: 0 },
];
const WEIGHTS = [5, 3, 2, 2, 1.5];
const WINDOW = 60; // readings kept (one per tick)

/** Simulated live audience. A real version would read an analytics stream; the component code would not change. */
@Injectable({ providedIn: 'root' })
export class AudienceFeed {
  private readonly now = inject(CLOCK);
  private readonly rand = seeded(2026);
  private alertAt?: number;
  private timer?: ReturnType<typeof setInterval>;

  readonly readings = signal<Reading[]>([]);
  readonly stats = computed(() => summary(this.readings()));
  readonly stories = signal<StoryStat[]>(STORIES);
  readonly series = computed(() => this.readings().map((r) => r.readers));

  constructor() {
    // Fill the last hour so the chart is not empty on first load (one point per minute).
    const end = this.now().getTime();
    const history: Reading[] = [];
    for (let i = WINDOW - 1; i >= 0; i--)
      history.push(this.make(history.at(-1), new Date(end - i * 60_000)));
    this.readings.set(history);
    this.stories.set(splitAcrossStories(history.at(-1)!.readers, STORIES, WEIGHTS, this.rand));
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  start(intervalMs = 3000): void {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), intervalMs);
  }

  stop(): void {
    clearInterval(this.timer);
    this.timer = undefined;
  }

  tick(at: Date = this.now()): void {
    const next = this.make(this.readings().at(-1), at);
    this.readings.update((rs) => [...rs.slice(-(WINDOW - 1)), next]);
    this.stories.set(splitAcrossStories(next.readers, STORIES, WEIGHTS, this.rand));
  }

  /** Called when an alert goes out, so the chart shows the jump it brings. */
  alertSent(at: Date = this.now()): void {
    this.alertAt = at.getTime();
  }

  private make(prev: Reading | undefined, at: Date): Reading {
    return nextReading(prev, at, this.rand, { peak: 18_000, noise: 0.04 }, this.alertAt);
  }
}
