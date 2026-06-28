import { Routes } from '@angular/router';

import { PublicSearchComponent } from './search/public-search.component';

export const routes: Routes = [
  { path: '', component: PublicSearchComponent, data: { title: '公开搜索' } },
];
