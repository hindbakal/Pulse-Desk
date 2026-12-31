import { Component, inject } from '@angular/core';
import { AlertStore } from '../core/alert-store';
import { I18n, I18nKey } from '../core/i18n';

@Component({
  selector: 'app-history',
  template: `
    <h1>{{ i18n.t('navHistory') }}</h1>
    @for (r of store.closed(); track r.id) {
      <article class="card">
        <div class="row">
          <span class="pill" [class]="'pill ' + r.status">{{ i18n.t(statusKey(r.status)) }}</span>
          <span class="muted small">{{ r.closedAt ? i18n.time(r.closedAt) : '' }}</span>
        </div>
        <h2>{{ r.headline }}</h2>
        <ul class="timeline">
          <li>{{ store.person(r.requestedBy)?.name }} · {{ i18n.time(r.requestedAt) }}</li>
          @for (d of r.decisions; track d.at) {
            <li>
              {{ store.person(d.by)?.name }} ·
              {{ i18n.t(d.verdict === 'approve' ? 'approve' : 'reject') }} · {{ i18n.time(d.at) }}
              @if (d.reason) {
                <div class="muted">“{{ d.reason }}”</div>
              }
            </li>
          }
        </ul>
      </article>
    } @empty {
      <p class="muted">{{ i18n.t('historyEmpty') }}</p>
    }
  `,
})
export class HistoryPage {
  protected readonly i18n = inject(I18n);
  protected readonly store = inject(AlertStore);
  protected statusKey = (s: string) => `status_${s}` as I18nKey;
}
