import { Injectable, computed, signal } from '@angular/core';

export type Lang = 'en' | 'fr';

const EN = {
  appName: 'Pulse Desk',
  navLive: 'Live',
  navAlerts: 'Alerts',
  navHistory: 'History',
  actingAs: 'Acting as',
  liveReaders: 'Readers right now',
  peak: 'Peak (last hour)',
  average: 'Average',
  trend: 'Trend',
  topStories: 'Top stories now',
  section: 'Section',
  readers: 'Readers',
  lastAlert: 'Last push alert sent',
  never: 'none yet',
  pendingAlerts: 'Push alerts waiting',
  noPending: 'No alert is waiting for approval.',
  newAlert: 'Request a push alert',
  headline: 'Alert text',
  body: 'Extra line (optional)',
  segment: 'Audience',
  seg_all: 'All subscribers',
  seg_breaking: 'Breaking news subscribers',
  seg_local: 'Winnipeg and Manitoba',
  seg_sports: 'Sports',
  send: 'Send for approval',
  approve: 'Approve',
  reject: 'Stop it',
  rejectReason: 'Why should this alert not go out?',
  requestedBy: 'Requested by',
  expiresIn: 'Expires in {m} min',
  approvalsOf: '{n} of {total} approvals',
  ruleOffice: 'Office hours: one approval.',
  ruleAfter: 'After hours: two approvals, one from a chief editor.',
  ruleWide: 'All subscribers: two approvals.',
  status_pending: 'Waiting',
  status_approved: 'Approved and sent',
  status_rejected: 'Stopped',
  status_expired: 'Expired',
  why_not_pending: 'This request is closed.',
  why_expired: 'This request expired after 30 minutes.',
  why_own_request: 'You asked for this alert, so someone else must approve it.',
  why_already_decided: 'You already decided on this alert.',
  why_role_cannot_approve: 'Your role can watch but not approve alerts.',
  why_chief_needed: 'After hours, the last approval must come from a chief editor.',
  why_reason_required: 'Please give a reason.',
  err_headline_short: 'The alert text needs at least 10 characters.',
  err_headline_long: 'The alert text must fit in 90 characters.',
  err_body_long: 'The extra line must fit in 180 characters.',
  historyEmpty: 'No closed alerts yet.',
  officeNow: 'Office hours in Winnipeg',
  afterNow: 'After hours in Winnipeg',
  demoNote: 'Demo with simulated readers and sample people. No real newsroom data.',
  approved: 'Approved.',
  stopped: 'Alert stopped.',
  requested: 'Request sent.',
  approvalAdded: 'Approval added. One more is needed.',
};

const FR: Record<keyof typeof EN, string> = {
  appName: 'Pulse Desk',
  navLive: 'En direct',
  navAlerts: 'Alertes',
  navHistory: 'Historique',
  actingAs: 'Connecté·e comme',
  liveReaders: 'Lecteurs en ce moment',
  peak: 'Pointe (dernière heure)',
  average: 'Moyenne',
  trend: 'Tendance',
  topStories: 'Articles les plus lus',
  section: 'Rubrique',
  readers: 'Lecteurs',
  lastAlert: 'Dernière alerte envoyée',
  never: 'aucune',
  pendingAlerts: 'Alertes en attente',
  noPending: 'Aucune alerte n’attend d’approbation.',
  newAlert: 'Demander une alerte',
  headline: 'Texte de l’alerte',
  body: 'Ligne supplémentaire (facultatif)',
  segment: 'Public',
  seg_all: 'Tous les abonnés',
  seg_breaking: 'Abonnés aux nouvelles de dernière heure',
  seg_local: 'Winnipeg et Manitoba',
  seg_sports: 'Sports',
  send: 'Envoyer pour approbation',
  approve: 'Approuver',
  reject: 'Arrêter',
  rejectReason: 'Pourquoi cette alerte ne doit-elle pas partir ?',
  requestedBy: 'Demandée par',
  expiresIn: 'Expire dans {m} min',
  approvalsOf: '{n} approbation(s) sur {total}',
  ruleOffice: 'Heures de bureau : une approbation.',
  ruleAfter: 'Hors des heures de bureau : deux approbations, dont une d’un rédacteur en chef.',
  ruleWide: 'Tous les abonnés : deux approbations.',
  status_pending: 'En attente',
  status_approved: 'Approuvée et envoyée',
  status_rejected: 'Arrêtée',
  status_expired: 'Expirée',
  why_not_pending: 'Cette demande est fermée.',
  why_expired: 'Cette demande a expiré après 30 minutes.',
  why_own_request: 'Vous avez demandé cette alerte : quelqu’un d’autre doit l’approuver.',
  why_already_decided: 'Vous avez déjà décidé pour cette alerte.',
  why_role_cannot_approve: 'Votre rôle permet de suivre, pas d’approuver.',
  why_chief_needed:
    'Hors des heures de bureau, la dernière approbation doit venir d’un rédacteur en chef.',
  why_reason_required: 'Indiquez une raison.',
  err_headline_short: 'Le texte doit compter au moins 10 caractères.',
  err_headline_long: 'Le texte doit tenir en 90 caractères.',
  err_body_long: 'La ligne supplémentaire doit tenir en 180 caractères.',
  historyEmpty: 'Aucune alerte fermée pour l’instant.',
  officeNow: 'Heures de bureau à Winnipeg',
  afterNow: 'Hors des heures de bureau à Winnipeg',
  demoNote:
    'Démonstration avec des lecteurs simulés et des personnes fictives. Aucune donnée réelle.',
  approved: 'Approuvée.',
  stopped: 'Alerte arrêtée.',
  requested: 'Demande envoyée.',
  approvalAdded: 'Approbation ajoutée. Il en faut encore une.',
};

export type I18nKey = keyof typeof EN;
const DICTS: Record<Lang, Record<I18nKey, string>> = { en: EN, fr: FR };

@Injectable({ providedIn: 'root' })
export class I18n {
  readonly lang = signal<Lang>(readLang());
  readonly locale = computed(() => (this.lang() === 'fr' ? 'fr-CA' : 'en-CA'));

  t(key: I18nKey, params: Record<string, string | number> = {}): string {
    let text = DICTS[this.lang()][key] ?? EN[key] ?? key;
    for (const [k, v] of Object.entries(params)) text = text.replace(`{${k}}`, String(v));
    return text;
  }

  number(value: number): string {
    return new Intl.NumberFormat(this.locale()).format(value);
  }

  time(iso: string | number): string {
    return new Intl.DateTimeFormat(this.locale(), {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'America/Winnipeg',
    }).format(new Date(iso));
  }

  toggle(): void {
    const next: Lang = this.lang() === 'en' ? 'fr' : 'en';
    this.lang.set(next);
    try {
      localStorage.setItem('pulse.lang', next);
    } catch {
      /* storage may be off */
    }
  }
}

function readLang(): Lang {
  try {
    const saved = localStorage.getItem('pulse.lang');
    if (saved === 'en' || saved === 'fr') return saved;
  } catch {
    /* ignore */
  }
  return typeof navigator !== 'undefined' && navigator.language?.startsWith('fr') ? 'fr' : 'en';
}
