import { Injectable, inject } from '@angular/core';
import { PanmiApiService } from '@shared';
import {
  BatchEnabledRequest,
  BatchUpdateResponse,
  CloudDiskType,
  PageQuery,
  PageResult,
  ResourceStats,
} from '@shared/types/panmi';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class CloudDisksService {
  private readonly api = inject(PanmiApiService);

  list(query?: PageQuery): Observable<PageResult<CloudDiskType>> {
    return this.api.cloudDisks(query);
  }

  all(query?: PageQuery): Observable<CloudDiskType[]> {
    return this.api.allCloudDisks(query);
  }

  stats(): Observable<ResourceStats> {
    return this.api.cloudDiskStats();
  }

  create(payload: CloudDiskType): Observable<boolean> {
    return this.api.createCloudDisk(payload);
  }

  update(guid: string, payload: CloudDiskType): Observable<boolean> {
    return this.api.updateCloudDisk(guid, payload);
  }

  remove(guid: string): Observable<boolean> {
    return this.api.deleteCloudDisk(guid);
  }

  updateEnabled(guid: string, enabled: boolean): Observable<boolean> {
    return this.api.updateCloudDiskEnabled(guid, { enabled });
  }

  batchUpdateEnabled(payload: BatchEnabledRequest): Observable<BatchUpdateResponse> {
    return this.api.batchUpdateCloudDisksEnabled(payload);
  }
}
