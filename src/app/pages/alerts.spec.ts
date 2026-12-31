import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AlertStore, CLOCK } from '../core/alert-store';
import { AlertsPage } from './alerts';

describe('AlertsPage', () => {
  const now = new Date('2026-12-30T05:00:00Z'); // late Tuesday night in Winnipeg: after hours

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [AlertsPage],
      providers: [provideRouter([]), { provide: CLOCK, useValue: () => now }],
    });
    const store = TestBed.inject(AlertStore);
    store.reset();
    store.actAs('nadia');
    store.request('Water main break closes Portage Avenue', '', 'local');
  });

  it('shows the after-hours rule and blocks the requester', async () => {
    const fixture = TestBed.createComponent(AlertsPage);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Water main break closes Portage Avenue');
    expect(el.textContent).toContain('After hours: two approvals, one from a chief editor.');
    expect(el.querySelector('[data-testid="why"]')?.textContent).toContain(
      'someone else must approve',
    );
    const approve = el.querySelector('article button') as HTMLButtonElement;
    expect(approve.disabled).toBe(true);
  });

  it('needs a chief to finish after hours', async () => {
    const store = TestBed.inject(AlertStore);
    const fixture = TestBed.createComponent(AlertsPage);
    store.actAs('omar');
    await fixture.whenStable();
    (fixture.nativeElement.querySelector('article button') as HTMLButtonElement).click();
    expect(store.pending()[0].decisions.length).toBe(1);

    store.actAs('claire');
    await fixture.whenStable();
    (fixture.nativeElement.querySelector('article button') as HTMLButtonElement).click();
    expect(store.pending().length).toBe(0);
    expect(store.closed()[0].status).toBe('approved');
  });

  it('shows form errors in the current language', async () => {
    const fixture = TestBed.createComponent(AlertsPage);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    (el.querySelector('form button') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(el.querySelector('.error')?.textContent).toContain('at least 10 characters');
  });
});
