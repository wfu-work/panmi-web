import { Routes } from '@angular/router';

import { CheckerComponent } from './checker.component';

export const routes: Routes = [
  { path: '', component: CheckerComponent, data: { title: '链接检测' } },
];
