import { Injectable, inject } from '@angular/core';
import { PanmiApiService } from '@shared';
import {
  BatchEnabledRequest,
  BatchUpdateResponse,
  ChannelSource,
  PageQuery,
  PageResult,
  ResourceStats,
} from '@shared/types/panmi';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ChannelsService {
  private readonly api = inject(PanmiApiService);

  list(query?: PageQuery): Observable<PageResult<ChannelSource>> {
    return this.api.channels(query);
  }

  all(query?: PageQuery): Observable<ChannelSource[]> {
    return this.api.allChannels(query);
  }

  stats(): Observable<ResourceStats> {
    return this.api.channelStats();
  }

  create(payload: ChannelSource): Observable<boolean> {
    return this.api.createChannel(payload);
  }

  update(guid: string, payload: ChannelSource): Observable<boolean> {
    return this.api.updateChannel(guid, payload);
  }

  remove(guid: string): Observable<boolean> {
    return this.api.deleteChannel(guid);
  }

  updateEnabled(guid: string, enabled: boolean): Observable<boolean> {
    return this.api.updateChannelEnabled(guid, { enabled });
  }

  batchUpdateEnabled(payload: BatchEnabledRequest): Observable<BatchUpdateResponse> {
    return this.api.batchUpdateChannelsEnabled(payload);
  }
}
