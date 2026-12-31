export type Role = 'editor' | 'chief' | 'manager';

export interface Person {
  id: string;
  name: string;
  role: Role;
}

export type Segment = 'all' | 'breaking' | 'local' | 'sports';

export type AlertStatus = 'pending' | 'approved' | 'rejected' | 'expired';

export interface Decision {
  by: string; // Person id
  verdict: 'approve' | 'reject';
  at: string; // ISO time
  reason?: string;
}

export interface AlertRequest {
  id: string;
  headline: string;
  body: string;
  segment: Segment;
  requestedBy: string;
  requestedAt: string;
  status: AlertStatus;
  decisions: Decision[];
  /** Rules that applied when the request was made, kept so the history stays readable. */
  rule: ApprovalRule;
  closedAt?: string;
}

export interface ApprovalRule {
  approvals: number;
  needsChief: boolean;
  afterHours: boolean;
}

export interface OfficeHours {
  timeZone: string;
  start: string; // "08:00"
  end: string; // "20:00"
  days: number[]; // 1 = Monday … 7 = Sunday
}

export interface Reading {
  at: number; // epoch ms
  readers: number;
}

export interface StoryStat {
  id: string;
  title: string;
  section: string;
  readers: number;
}
