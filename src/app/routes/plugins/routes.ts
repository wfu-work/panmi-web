import { Routes } from '@angular/router';

import { PluginsComponent } from './plugins.component';

export const routes: Routes = [
  { path: '', component: PluginsComponent, data: { title: '插件管理' } },
];
