import { Routes } from '@angular/router';

import { SystemCacheComponent } from './cache/system-cache.component';
import { SystemOverviewComponent } from './overview/system-overview.component';
import { SystemSettingsComponent } from './settings/system-settings.component';

export const routes: Routes = [
  { path: '', redirectTo: 'overview', pathMatch: 'full' },
  { path: 'overview', component: SystemOverviewComponent, data: { title: '系统概览' } },
  { path: 'cache', component: SystemCacheComponent, data: { title: '缓存管理' } },
  { path: 'settings', component: SystemSettingsComponent, data: { title: '系统配置' } },
];
