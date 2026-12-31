import { AlertRequest, Person } from './models';
import {
  OFFICE_HOURS,
  PolicyError,
  decide,
  expireOld,
  isOfficeHours,
  localClock,
  refusal,
  ruleFor,
  validateDraft,
} from './policy';

// The times below are chosen to stay on the same side of the rule whether Winnipeg is at UTC-5 or UTC-6,
// so the tests don't depend on the time-zone database of the machine running them.
const TUE_10AM = new Date('2026-12-29T16:00:00Z'); // Tuesday morning in Winnipeg
const TUE_11PM = new Date('2026-12-30T05:00:00Z'); // Tuesday 23:00 or Wednesday 00:00 in Winnipeg
const SAT_NOON = new Date('2027-01-02T18:00:00Z'); // Saturday in Winnipeg
const UTC_HOURS = { ...OFFICE_HOURS, timeZone: 'UTC' };

const people: Person[] = [
  { id: 'e1', name: 'Editor 1', role: 'editor' },
  { id: 'e2', name: 'Editor 2', role: 'editor' },
  { id: 'c1', name: 'Chief', role: 'chief' },
  { id: 'm1', name: 'Manager', role: 'manager' },
];
const [e1, e2, c1, m1] = people;

function request(at: Date, segment: AlertRequest['segment'] = 'breaking', by = 'e1'): AlertRequest {
  return {
    id: 'r1',
    headline: 'Test alert headline',
    body: '',
    segment,
    requestedBy: by,
    requestedAt: at.toISOString(),
    status: 'pending',
    decisions: [],
    rule: ruleFor(at, segment),
  };
}

describe('office hours', () => {
  it('reads the clock in a given time zone', () => {
    expect(localClock(new Date('2026-12-29T10:30:00Z'), 'UTC')).toEqual({
      weekday: 2,
      minutes: 630,
    });
    expect(localClock(new Date('2027-01-03T23:59:00Z'), 'UTC')).toEqual({
      weekday: 7,
      minutes: 23 * 60 + 59,
    });
  });

  it('knows office hours from evenings and weekends in Winnipeg', () => {
    expect(isOfficeHours(TUE_10AM)).toBe(true);
    expect(isOfficeHours(TUE_11PM)).toBe(false);
    expect(isOfficeHours(SAT_NOON)).toBe(false);
  });

  it('opens at 08:00 and treats 20:00 as after hours', () => {
    expect(isOfficeHours(new Date('2026-12-28T07:59:00Z'), UTC_HOURS)).toBe(false);
    expect(isOfficeHours(new Date('2026-12-28T08:00:00Z'), UTC_HOURS)).toBe(true);
    expect(isOfficeHours(new Date('2026-12-28T19:59:00Z'), UTC_HOURS)).toBe(true);
    expect(isOfficeHours(new Date('2026-12-28T20:00:00Z'), UTC_HOURS)).toBe(false);
  });
});

describe('approval rules', () => {
  it('needs one approval in office hours', () => {
    expect(ruleFor(TUE_10AM, 'breaking')).toEqual({
      approvals: 1,
      needsChief: false,
      afterHours: false,
    });
  });

  it('needs two approvals with a chief after hours', () => {
    expect(ruleFor(TUE_11PM, 'local')).toEqual({
      approvals: 2,
      needsChief: true,
      afterHours: true,
    });
  });

  it('always needs two approvals for every subscriber', () => {
    expect(ruleFor(TUE_10AM, 'all').approvals).toBe(2);
  });
});

describe('deciding', () => {
  it('approves with one editor in office hours', () => {
    const done = decide(request(TUE_10AM), e2, 'approve', TUE_10AM, people);
    expect(done.status).toBe('approved');
    expect(done.closedAt).toBe(TUE_10AM.toISOString());
  });

  it('never lets someone approve their own alert', () => {
    expect(refusal(request(TUE_10AM), e1, TUE_10AM, people)).toBe('own_request');
    expect(() => decide(request(TUE_10AM), e1, 'approve', TUE_10AM, people)).toThrow(PolicyError);
  });

  it('does not let a manager approve', () => {
    expect(refusal(request(TUE_10AM), m1, TUE_10AM, people)).toBe('role_cannot_approve');
  });

  it('after hours, waits for a chief as the second approval', () => {
    const first = decide(request(TUE_11PM), e2, 'approve', TUE_11PM, people);
    expect(first.status).toBe('pending');
    expect(refusal(first, e2, TUE_11PM, people)).toBe('already_decided');
    const done = decide(first, c1, 'approve', TUE_11PM, people);
    expect(done.status).toBe('approved');
  });

  it('after hours, a second editor cannot finish without a chief', () => {
    const first = decide(request(TUE_11PM, 'breaking', 'm1'), e1, 'approve', TUE_11PM, people);
    expect(refusal(first, e2, TUE_11PM, people)).toBe('chief_needed');
  });

  it('a chief can approve first, then any editor finishes', () => {
    const first = decide(request(TUE_11PM), c1, 'approve', TUE_11PM, people);
    expect(decide(first, e2, 'approve', TUE_11PM, people).status).toBe('approved');
  });

  it('one rejection stops the alert and needs a reason', () => {
    expect(() => decide(request(TUE_10AM), e2, 'reject', TUE_10AM, people)).toThrow(PolicyError);
    const stopped = decide(request(TUE_10AM), e2, 'reject', TUE_10AM, people, 'Not confirmed yet');
    expect(stopped.status).toBe('rejected');
    expect(stopped.decisions[0].reason).toBe('Not confirmed yet');
  });

  it('expires requests after 30 minutes', () => {
    const later = new Date(TUE_10AM.getTime() + 31 * 60_000);
    expect(refusal(request(TUE_10AM), e2, later, people)).toBe('expired');
    expect(expireOld([request(TUE_10AM)], later)[0].status).toBe('expired');
    expect(expireOld([request(TUE_10AM)], TUE_10AM)[0].status).toBe('pending');
  });
});

describe('draft checks', () => {
  it('checks the alert length', () => {
    expect(validateDraft('Short', '')).toEqual(['headline_short']);
    expect(validateDraft('x'.repeat(91), 'y'.repeat(181))).toEqual(['headline_long', 'body_long']);
    expect(validateDraft('Highway 1 closed east of Winnipeg', '')).toEqual([]);
  });
});
