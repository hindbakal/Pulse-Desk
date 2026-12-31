import { TestBed } from '@angular/core/testing';
import { AlertStore, CLOCK } from './alert-store';

describe('AlertStore', () => {
  let now = new Date('2026-12-29T16:00:00Z'); // Tuesday morning in Winnipeg
  let store: AlertStore;

  beforeEach(() => {
    localStorage.clear();
    now = new Date('2026-12-29T16:00:00Z');
    TestBed.configureTestingModule({ providers: [{ provide: CLOCK, useValue: () => now }] });
    store = TestBed.inject(AlertStore);
    store.reset();
  });

  it('starts with sample requests on a fresh install', () => {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: CLOCK, useValue: () => now }] });
    expect(TestBed.inject(AlertStore).pending().length).toBe(2);
  });

  it('runs a request from start to finish and keeps it after a reload', () => {
    store.actAs('nadia');
    expect(store.request('Highway 1 closed east of Winnipeg', '', 'local')).toEqual([]);
    const id = store.pending()[0].id;
    store.actAs('omar');
    expect(store.approve(id).status).toBe('approved');
    expect(store.lastSent()?.id).toBe(id);
    const saved = JSON.parse(localStorage.getItem('pulse.alerts.v1')!);
    expect(saved[0].status).toBe('approved');
  });

  it('refuses a too-short alert', () => {
    expect(store.request('Short', '', 'breaking')).toEqual(['headline_short']);
    expect(store.pending()).toEqual([]);
  });

  it('expires old requests when swept', () => {
    store.request('Highway 1 closed east of Winnipeg', '', 'local');
    now = new Date(now.getTime() + 45 * 60_000);
    store.sweep();
    expect(store.closed()[0].status).toBe('expired');
  });
});
