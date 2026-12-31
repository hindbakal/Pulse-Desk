import { Routes } from '@angular/router';
import { AlertsPage } from './pages/alerts';
import { HistoryPage } from './pages/history';
import { LivePage } from './pages/live';

export const routes: Routes = [
  { path: '', component: LivePage },
  { path: 'alerts', component: AlertsPage },
  { path: 'history', component: HistoryPage },
  { path: '**', redirectTo: '' },
];
