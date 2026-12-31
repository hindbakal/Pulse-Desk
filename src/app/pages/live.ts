import { Component, OnDestroy, OnInit, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AlertStore } from '../core/alert-store';
import { sparkPath } from '../core/audience';
import { AudienceFeed } from '../core/audience-feed';
import { I18n } from '../core/i18n';

@Component({
  selector: 'app-live',
  imports: [RouterLink],
  template: `
    <section class="card hero">
      <div class="label">{{ i18n.t('liveReaders') }}</div>
      <div class="big" data-testid="current">{{ i18n.number(feed.stats().current) }}</div>
      <svg
        viewBox="0 0 300 70"
        preserveAspectRatio="none"
        class="spark"
        role="img"
        [attr.aria-label]="i18n.t('liveReaders')"
      >
        <path [attr.d]="path()" fill="none" stroke="currentColor" stroke-width="2" />
      </svg>
      <div class="stats">
        <div>
          <span class="label">{{ i18n.t('peak') }}</span>{{ i18n.number(feed.stats().peak) }}
        </div>
        <div>
          <span class="label">{{ i18n.t('average') }}</span>{{ i18n.number(feed.stats().average) }}
        </div>
        <div>
          <span class="label">{{ i18n.t('trend') }}</span>
          <span [class.up]="feed.stats().trend > 0" [class.down]="feed.stats().trend < 0">{{
            trendText()
          }}</span>
        </div>
      </div>
    </section>

    @if (store.pending().length) {
      <a class="card callout" routerLink="/alerts">
        <strong>{{ i18n.t('pendingAlerts') }}: {{ store.pending().length }}</strong>
        <span>{{ store.pending()[0].headline }}</span>
      </a>
    }

    <section class="card">
      <h2>{{ i18n.t('topStories') }}</h2>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th></th>
            <th class="num">{{ i18n.t('readers') }}</th>
          </tr>
        </thead>
        <tbody>
          @for (s of feed.stories(); track s.id; let i = $index) {
            <tr>
              <td>{{ i + 1 }}</td>
              <td>
                {{ s.title }}
                <div class="muted">{{ s.section }}</div>
              </td>
              <td class="num">{{ i18n.number(s.readers) }}</td>
            </tr>
          }
        </tbody>
      </table>
    </section>

    <p class="muted small">
      {{ i18n.t('lastAlert') }}:
      {{
        store.lastSent()
          ? store.lastSent()!.headline + ' · ' + i18n.time(store.lastSent()!.closedAt!)
          : i18n.t('never')
      }}
    </p>
    <p class="muted small">{{ i18n.t('demoNote') }}</p>
  `,
})
export class LivePage implements OnInit, OnDestroy {
  protected readonly i18n = inject(I18n);
  protected readonly feed = inject(AudienceFeed);
  protected readonly store = inject(AlertStore);
  protected readonly path = computed(() => sparkPath(this.feed.series(), 300, 70));
  protected readonly trendText = computed(() => {
    const t = this.feed.stats().trend;
    return `${t > 0 ? '+' : ''}${t} %`;
  });

  ngOnInit(): void {
    this.feed.start();
  }

  ngOnDestroy(): void {
    this.feed.stop();
  }
}
