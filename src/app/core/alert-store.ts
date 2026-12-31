import { Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import { AlertRequest, Person, Segment } from './models';
import { PolicyError, decide, expireOld, refusal, ruleFor, validateDraft } from './policy';

/** A clock that tests can replace. */
export const CLOCK = new InjectionToken<() => Date>('clock', {
  providedIn: 'root',
  factory: () => () => new Date(),
});

export const PEOPLE: Person[] = [
  { id: 'nadia', name: 'Nadia (editor)', role: 'editor' },
  { id: 'omar', name: 'Omar (editor)', role: 'editor' },
  { id: 'claire', name: 'Claire (chief editor)', role: 'chief' },
  { id: 'paul', name: 'Paul (audience manager)', role: 'manager' },
];

const STORAGE_KEY = 'pulse.alerts.v1';

@Injectable({ providedIn: 'root' })
export class AlertStore {
  private readonly now = inject(CLOCK);
  readonly people = PEOPLE;
  readonly me = signal<Person>(PEOPLE[0]);
  readonly requests = signal<AlertRequest[]>(this.load());
  readonly pending = computed(() => this.requests().filter((r) => r.status === 'pending'));
  readonly closed = computed(() =>
    this.requests()
      .filter((r) => r.status !== 'pending')
      .sort((a, b) => (b.closedAt ?? '').localeCompare(a.closedAt ?? '')),
  );
  readonly lastSent = computed(() => this.closed().find((r) => r.status === 'approved'));

  actAs(id: string): void {
    const person = this.people.find((p) => p.id === id);
    if (person) this.me.set(person);
  }

  /** Returns error codes, or an empty list when the request was created. */
  request(headline: string, body: string, segment: Segment): string[] {
    const problems = validateDraft(headline, body);
    if (problems.length) return problems;
    const at = this.now();
    const item: AlertRequest = {
      id: `a${at.getTime().toString(36)}${Math.floor(Math.random() * 1e4)}`,
      headline: headline.trim(),
      body: body.trim(),
      segment,
      requestedBy: this.me().id,
      requestedAt: at.toISOString(),
      status: 'pending',
      decisions: [],
      rule: ruleFor(at, segment),
    };
    this.save([item, ...this.requests()]);
    return [];
  }

  why(request: AlertRequest) {
    return refusal(request, this.me(), this.now(), this.people);
  }

  approve(id: string): AlertRequest {
    return this.update(id, (r) => decide(r, this.me(), 'approve', this.now(), this.people));
  }

  reject(id: string, reason: string): AlertRequest {
    return this.update(id, (r) => decide(r, this.me(), 'reject', this.now(), this.people, reason));
  }

  sweep(): void {
    const next = expireOld(this.requests(), this.now());
    if (next.some((r, i) => r !== this.requests()[i])) this.save(next);
  }

  person(id: string): Person | undefined {
    return this.people.find((p) => p.id === id);
  }

  reset(items: AlertRequest[] = []): void {
    this.save(items);
  }

  private update(id: string, change: (r: AlertRequest) => AlertRequest): AlertRequest {
    const current = this.requests().find((r) => r.id === id);
    if (!current) throw new PolicyError('not_pending');
    const updated = change(current);
    this.save(this.requests().map((r) => (r.id === id ? updated : r)));
    return updated;
  }

  private save(items: AlertRequest[]): void {
    this.requests.set(items);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage may be off */
    }
  }

  private load(): AlertRequest[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw) as AlertRequest[];
    } catch {
      /* ignore */
    }
    return sampleRequests(this.now());
  }
}

function sampleRequests(now: Date): AlertRequest[] {
  const minutesAgo = (m: number) => new Date(now.getTime() - m * 60_000);
  const make = (
    id: string,
    headline: string,
    segment: Segment,
    by: string,
    ago: number,
  ): AlertRequest => ({
    id,
    headline,
    body: '',
    segment,
    requestedBy: by,
    requestedAt: minutesAgo(ago).toISOString(),
    status: 'pending',
    decisions: [],
    rule: ruleFor(minutesAgo(ago), segment),
  });
  return [
    make('sample-1', 'Highway 1 closed east of Winnipeg after a collision', 'local', 'omar', 4),
    make('sample-2', 'Election results: polls are now closed across Manitoba', 'all', 'claire', 9),
  ];
}
