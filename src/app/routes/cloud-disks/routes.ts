import { Routes } from '@angular/router';

import { CloudDisksComponent } from './cloud-disks.component';

export const routes: Routes = [
  { path: '', component: CloudDisksComponent, data: { title: '网盘类型' } },
];
