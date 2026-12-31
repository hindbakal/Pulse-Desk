import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { CLOCK } from './core/alert-store';
import { I18n } from './core/i18n';

describe('App shell', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        { provide: CLOCK, useValue: () => new Date('2026-12-29T16:00:00Z') },
      ],
    });
  });

  it('shows the office-hours badge and the pending count', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('.bar .pill')?.textContent).toContain('Office hours in Winnipeg');
    expect(el.querySelector('.badge')?.textContent?.trim()).toBe('2');
  });

  it('switches to French', async () => {
    const fixture = TestBed.createComponent(App);
    TestBed.inject(I18n).toggle();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.tabs').textContent).toContain('Historique');
  });
});
