import { AlertRequest, ApprovalRule, Decision, OfficeHours, Person, Segment } from './models';

/** Demo newsroom rules. Office hours are in Winnipeg time. */
export const OFFICE_HOURS: OfficeHours = {
  timeZone: 'America/Winnipeg',
  start: '08:00',
  end: '20:00',
  days: [1, 2, 3, 4, 5],
};
export const REQUEST_TTL_MINUTES = 30;
export const MAX_HEADLINE = 90;
export const MAX_BODY = 180;

const WEEKDAYS: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

/** Weekday (1–7) and minutes since midnight in the newsroom's time zone. */
export function localClock(date: Date, timeZone: string): { weekday: number; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return {
    weekday: WEEKDAYS[get('weekday')],
    minutes: Number(get('hour')) * 60 + Number(get('minute')),
  };
}

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export function isOfficeHours(date: Date, hours: OfficeHours = OFFICE_HOURS): boolean {
  const { weekday, minutes } = localClock(date, hours.timeZone);
  return (
    hours.days.includes(weekday) &&
    minutes >= toMinutes(hours.start) &&
    minutes < toMinutes(hours.end)
  );
}

/**
 * How many approvals a push alert needs.
 * - Office hours: one editor or chief.
 * - After hours and weekends: two people, and one of them must be a chief editor.
 * - An alert to every subscriber ("all") always needs two, whatever the time.
 */
export function ruleFor(
  date: Date,
  segment: Segment,
  hours: OfficeHours = OFFICE_HOURS,
): ApprovalRule {
  const afterHours = !isOfficeHours(date, hours);
  const wide = segment === 'all';
  return { approvals: afterHours || wide ? 2 : 1, needsChief: afterHours, afterHours };
}

export type Refusal =
  | 'not_pending'
  | 'expired'
  | 'own_request'
  | 'already_decided'
  | 'role_cannot_approve'
  | 'chief_needed'
  | 'reason_required';

export function isExpired(request: AlertRequest, now: Date): boolean {
  return now.getTime() - new Date(request.requestedAt).getTime() > REQUEST_TTL_MINUTES * 60_000;
}

/** Why this person can't decide on this request right now, or null if they can. */
export function refusal(
  request: AlertRequest,
  person: Person,
  now: Date,
  people: Person[],
): Refusal | null {
  if (request.status !== 'pending') return 'not_pending';
  if (isExpired(request, now)) return 'expired';
  if (request.requestedBy === person.id) return 'own_request';
  if (request.decisions.some((d) => d.by === person.id)) return 'already_decided';
  if (person.role === 'manager') return 'role_cannot_approve';
  const remaining = request.rule.approvals - approvalsOf(request).length;
  const chiefSoFar = approvalsOf(request).some((d) => roleOf(d.by, people) === 'chief');
  if (request.rule.needsChief && !chiefSoFar && remaining === 1 && person.role !== 'chief')
    return 'chief_needed';
  return null;
}

export function decide(
  request: AlertRequest,
  person: Person,
  verdict: Decision['verdict'],
  now: Date,
  people: Person[],
  reason = '',
): AlertRequest {
  const blocked = refusal(request, person, now, people);
  if (blocked === 'chief_needed' && verdict === 'reject') {
    // Anyone allowed to approve may still stop an alert.
  } else if (blocked) {
    throw new PolicyError(blocked);
  }
  if (verdict === 'reject' && !reason.trim()) throw new PolicyError('reason_required');
  const decisions = [
    ...request.decisions,
    { by: person.id, verdict, at: now.toISOString(), reason: reason.trim() || undefined },
  ];
  const next: AlertRequest = { ...request, decisions };
  if (verdict === 'reject') return { ...next, status: 'rejected', closedAt: now.toISOString() };
  const approvals = decisions.filter((d) => d.verdict === 'approve');
  const chiefOk =
    !request.rule.needsChief || approvals.some((d) => roleOf(d.by, people) === 'chief');
  if (approvals.length >= request.rule.approvals && chiefOk)
    return { ...next, status: 'approved', closedAt: now.toISOString() };
  return next;
}

export function expireOld(requests: AlertRequest[], now: Date): AlertRequest[] {
  return requests.map((r) =>
    r.status === 'pending' && isExpired(r, now)
      ? { ...r, status: 'expired', closedAt: now.toISOString() }
      : r,
  );
}

export function validateDraft(headline: string, body: string): string[] {
  const problems: string[] = [];
  if (headline.trim().length < 10) problems.push('headline_short');
  if (headline.length > MAX_HEADLINE) problems.push('headline_long');
  if (body.length > MAX_BODY) problems.push('body_long');
  return problems;
}

export class PolicyError extends Error {
  constructor(readonly code: Refusal) {
    super(code);
  }
}

const approvalsOf = (r: AlertRequest) => r.decisions.filter((d) => d.verdict === 'approve');
const roleOf = (id: string, people: Person[]) => people.find((p) => p.id === id)?.role;
