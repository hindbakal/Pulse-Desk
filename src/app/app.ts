import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AlertStore, CLOCK } from './core/alert-store';
import { I18n } from './core/i18n';
import { isOfficeHours } from './core/policy';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="bar">
      <strong>{{ i18n.t('appName') }}</strong>
      <span class="pill" [class.warn]="!office()">{{
        office() ? i18n.t('officeNow') : i18n.t('afterNow')
      }}</span>
      <span class="spacer"></span>
      <button class="ghost" type="button" (click)="i18n.toggle()">
        {{ i18n.lang() === 'en' ? 'FR' : 'EN' }}
      </button>
    </header>
    <div class="acting">
      <label for="me">{{ i18n.t('actingAs') }}</label>
      <select id="me" [value]="store.me().id" (change)="store.actAs($any($event.target).value)">
        @for (p of store.people; track p.id) {
          <option [value]="p.id">{{ p.name }}</option>
        }
      </select>
    </div>
    <main><router-outlet /></main>
    <nav class="tabs">
      <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">{{
        i18n.t('navLive')
      }}</a>
      <a routerLink="/alerts" routerLinkActive="active">
        {{ i18n.t('navAlerts') }}
        @if (store.pending().length) {
          <span class="badge">{{ store.pending().length }}</span>
        }
      </a>
      <a routerLink="/history" routerLinkActive="active">{{ i18n.t('navHistory') }}</a>
    </nav>
  `,
})
export class App {
  protected readonly i18n = inject(I18n);
  protected readonly store = inject(AlertStore);
  private readonly now = inject(CLOCK);
  protected readonly office = computed(() => {
    this.store.requests(); // re-check whenever the queue changes
    return isOfficeHours(this.now());
  });
}
