import { Injectable, inject } from '@angular/core';
import { PanmiApiService } from '@shared';
import {
  BatchEnabledRequest,
  BatchGuidRequest,
  BatchUpdateResponse,
  PageQuery,
  PageResult,
  PluginMetadata,
  PluginStats,
  SearchPlugin,
} from '@shared/types/panmi';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class PluginsService {
  private readonly api = inject(PanmiApiService);

  list(query?: PageQuery): Observable<PageResult<SearchPlugin>> {
    return this.api.plugins(query);
  }

  all(query?: PageQuery): Observable<SearchPlugin[]> {
    return this.api.allPlugins(query);
  }

  stats(): Observable<PluginStats> {
    return this.api.pluginStats();
  }

  metadata(): Observable<PluginMetadata[]> {
    return this.api.pluginMetadata();
  }

  create(payload: SearchPlugin): Observable<boolean> {
    return this.api.createPlugin(payload);
  }

  update(guid: string, payload: SearchPlugin): Observable<boolean> {
    return this.api.updatePlugin(guid, payload);
  }

  remove(guid: string): Observable<boolean> {
    return this.api.deletePlugin(guid);
  }

  updateEnabled(guid: string, enabled: boolean): Observable<boolean> {
    return this.api.updatePluginEnabled(guid, { enabled });
  }

  batchUpdateEnabled(payload: BatchEnabledRequest): Observable<BatchUpdateResponse> {
    return this.api.batchUpdatePluginsEnabled(payload);
  }

  resetHealth(guid: string): Observable<BatchUpdateResponse> {
    return this.api.resetPluginHealth(guid);
  }

  batchResetHealth(payload: BatchGuidRequest): Observable<BatchUpdateResponse> {
    return this.api.batchResetPluginsHealth(payload);
  }
}
