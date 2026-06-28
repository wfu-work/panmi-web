import { Routes } from '@angular/router';
import { startPageGuard } from '@core';

import { LayoutBasic, LayoutBlank } from '../layout';
import { DashboardComponent } from './dashboard/dashboard.component';
import { GuideComponent } from './guide/guide.component';

export const routes: Routes = [
  {
    path: '',
    component: LayoutBlank,
    canActivate: [],
    data: { title: '盘搜' },
    children: [
      { path: '', redirectTo: 'public', pathMatch: 'full' },
      {
        path: 'public',
        loadChildren: () => import('./public/routes').then((m) => m.routes),
        data: { title: '公开搜索' },
      },
    ],
  },
  {
    path: 'admin',
    component: LayoutBasic,
    canActivate: [startPageGuard],
    data: { title: '盘搜' },
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent, data: { title: '工作台' } },
      {
        path: 'search',
        loadChildren: () => import('./search/routes').then((m) => m.routes),
        data: { title: '聚合搜索' },
      },
      {
        path: 'checker',
        loadChildren: () => import('./checker/routes').then((m) => m.routes),
        data: { title: '链接检测' },
      },
      {
        path: 'channels',
        loadChildren: () => import('./channels/routes').then((m) => m.routes),
        data: { title: '频道管理' },
      },
      {
        path: 'plugins',
        loadChildren: () => import('./plugins/routes').then((m) => m.routes),
        data: { title: '插件管理' },
      },
      {
        path: 'cloud-disks',
        loadChildren: () => import('./cloud-disks/routes').then((m) => m.routes),
        data: { title: '网盘类型' },
      },
      {
        path: 'system',
        loadChildren: () => import('./system/routes').then((m) => m.routes),
        data: { title: '系统中心' },
      },
      { path: 'guide', component: GuideComponent, data: { title: '使用指南' } },
    ],
  },
  { path: '', loadChildren: () => import('./passport/routes').then((m) => m.routes) },
  {
    path: 'exception',
    loadChildren: () => import('./exception/routes').then((m) => m.routes),
    data: { title: '异常页' },
  },
  { path: '**', redirectTo: 'exception/404' },
];
