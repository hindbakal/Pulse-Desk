import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { AlertStore, CLOCK } from '../core/alert-store';
import { AudienceFeed } from '../core/audience-feed';
import { I18n, I18nKey } from '../core/i18n';
import { AlertRequest, Segment } from '../core/models';
import { MAX_BODY, MAX_HEADLINE, PolicyError, REQUEST_TTL_MINUTES } from '../core/policy';

@Component({
  selector: 'app-alerts',
  template: `
    <h1>{{ i18n.t('pendingAlerts') }}</h1>
    @for (r of store.pending(); track r.id) {
      <article class="card alert" [attr.data-id]="r.id">
        <div class="row">
          <span class="pill">{{ i18n.t(segKey(r.segment)) }}</span>
          <span class="muted small">{{ i18n.t('expiresIn', { m: minutesLeft(r) }) }}</span>
        </div>
        <h2>{{ r.headline }}</h2>
        @if (r.body) {
          <p>{{ r.body }}</p>
        }
        <p class="muted small">
          {{ i18n.t('requestedBy') }} {{ store.person(r.requestedBy)?.name }} ·
          {{ i18n.time(r.requestedAt) }}
        </p>
        <p class="rule">
          {{ ruleText(r) }}
          <strong>{{ i18n.t('approvalsOf', { n: approvals(r), total: r.rule.approvals }) }}</strong>
        </p>
        @if (store.why(r); as why) {
          <p class="muted small" data-testid="why">{{ i18n.t(whyKey(why)) }}</p>
        }
        <div class="row">
          <button type="button" (click)="approve(r)" [disabled]="!!store.why(r)">
            {{ i18n.t('approve') }}
          </button>
          <button type="button" class="danger" (click)="reject(r)" [disabled]="cannotReject(r)">
            {{ i18n.t('reject') }}
          </button>
        </div>
      </article>
    } @empty {
      <p class="muted">{{ i18n.t('noPending') }}</p>
    }

    <form class="card" (submit)="$event.preventDefault(); send()">
      <h2>{{ i18n.t('newAlert') }}</h2>
      <label for="headline"
        >{{ i18n.t('headline') }} ({{ headline().length }}/{{ maxHeadline }})</label
      >
      <input
        id="headline"
        [value]="headline()"
        (input)="headline.set($any($event.target).value)"
        maxlength="120"
      />
      <label for="body">{{ i18n.t('body') }}</label>
      <textarea
        id="body"
        rows="2"
        [value]="body()"
        (input)="body.set($any($event.target).value)"
        [attr.maxlength]="maxBody + 20"
      ></textarea>
      <label for="segment">{{ i18n.t('segment') }}</label>
      <select id="segment" [value]="segment()" (change)="segment.set($any($event.target).value)">
        @for (s of segments; track s) {
          <option [value]="s">{{ i18n.t(segKey(s)) }}</option>
        }
      </select>
      @for (e of errors(); track e) {
        <p class="error">{{ i18n.t(errKey(e)) }}</p>
      }
      <p>
        <button type="submit">{{ i18n.t('send') }}</button>
      </p>
    </form>
    @if (message()) {
      <div class="toast" role="status">{{ message() }}</div>
    }
  `,
})
export class AlertsPage implements OnInit, OnDestroy {
  protected readonly i18n = inject(I18n);
  protected readonly store = inject(AlertStore);
  private readonly feed = inject(AudienceFeed);
  private readonly now = inject(CLOCK);
  private sweeper?: ReturnType<typeof setInterval>;

  protected readonly segments: Segment[] = ['breaking', 'local', 'sports', 'all'];
  protected readonly maxHeadline = MAX_HEADLINE;
  protected readonly maxBody = MAX_BODY;
  protected readonly headline = signal('');
  protected readonly body = signal('');
  protected readonly segment = signal<Segment>('breaking');
  protected readonly errors = signal<string[]>([]);
  protected readonly message = signal('');

  ngOnInit(): void {
    this.store.sweep();
    this.sweeper = setInterval(() => this.store.sweep(), 30_000);
  }

  ngOnDestroy(): void {
    clearInterval(this.sweeper);
  }

  protected segKey = (s: Segment) => `seg_${s}` as I18nKey;
  protected whyKey = (w: string) => `why_${w}` as I18nKey;
  protected errKey = (e: string) => `err_${e}` as I18nKey;
  protected approvals = (r: AlertRequest) =>
    r.decisions.filter((d) => d.verdict === 'approve').length;

  protected minutesLeft(r: AlertRequest): number {
    const left =
      REQUEST_TTL_MINUTES - (this.now().getTime() - new Date(r.requestedAt).getTime()) / 60_000;
    return Math.max(0, Math.ceil(left));
  }

  protected ruleText(r: AlertRequest): string {
    if (r.rule.afterHours) return this.i18n.t('ruleAfter');
    return r.rule.approvals > 1 ? this.i18n.t('ruleWide') : this.i18n.t('ruleOffice');
  }

  protected cannotReject(r: AlertRequest): boolean {
    const why = this.store.why(r);
    return !!why && why !== 'chief_needed';
  }

  protected send(): void {
    const problems = this.store.request(this.headline(), this.body(), this.segment());
    this.errors.set(problems);
    if (!problems.length) {
      this.headline.set('');
      this.body.set('');
      this.flash(this.i18n.t('requested'));
    }
  }

  protected approve(r: AlertRequest): void {
    this.run(() => {
      const result = this.store.approve(r.id);
      if (result.status === 'approved') {
        this.feed.alertSent();
        this.flash(this.i18n.t('approved'));
      } else {
        this.flash(this.i18n.t('approvalAdded'));
      }
    });
  }

  protected reject(r: AlertRequest): void {
    const reason = prompt(this.i18n.t('rejectReason'));
    if (!reason) return;
    this.run(() => {
      this.store.reject(r.id, reason);
      this.flash(this.i18n.t('stopped'));
    });
  }

  private run(action: () => void): void {
    try {
      action();
    } catch (err) {
      if (err instanceof PolicyError) this.flash(this.i18n.t(this.whyKey(err.code)));
      else throw err;
    }
  }

  private flash(text: string): void {
    this.message.set(text);
    setTimeout(() => this.message.set(''), 3000);
  }
}
