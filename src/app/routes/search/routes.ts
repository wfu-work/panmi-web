import { Routes } from '@angular/router';

import { SearchComponent } from './search.component';

export const routes: Routes = [
  { path: '', component: SearchComponent, data: { title: '聚合搜索' } },
];
