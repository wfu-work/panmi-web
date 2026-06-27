import { Injectable, inject } from '@angular/core';
import { PanmiApiService } from '@shared';
import {
  ClearCacheResponse,
  SystemCacheStats,
  SystemConfig,
  SystemOverview,
} from '@shared/types/panmi';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class SystemService {
  private readonly api = inject(PanmiApiService);

  overview(): Observable<SystemOverview> {
    return this.api.systemOverview();
  }

  cacheStats(): Observable<SystemCacheStats> {
    return this.api.cacheStats();
  }

  clearSearchCache(): Observable<ClearCacheResponse> {
    return this.api.clearSearchCache();
  }

  clearCheckerCache(): Observable<ClearCacheResponse> {
    return this.api.clearCheckerCache();
  }

  config(): Observable<SystemConfig | null> {
    return this.api.config();
  }

  saveConfig(payload: SystemConfig): Observable<boolean> {
    return this.api.saveConfig(payload);
  }
}
