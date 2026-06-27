import { Routes } from '@angular/router';

import { ChannelsComponent } from './channels.component';

export const routes: Routes = [
  { path: '', component: ChannelsComponent, data: { title: '频道管理' } },
];
