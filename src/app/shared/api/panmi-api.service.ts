import { Injectable, inject } from '@angular/core';
import { _HttpClient } from '@delon/theme';
import {
  ChannelSource,
  BatchEnabledRequest,
  BatchGuidRequest,
  BatchUpdateResponse,
  ChannelFetchRequest,
  ChannelFetchSummary,
  ChannelImportRequest,
  ChannelImportResponse,
  CheckLinksRequest,
  CheckLinksResponse,
  ClearCacheResponse,
  CloudDiskType,
  EnabledRequest,
  PageQuery,
  PageResult,
  PluginStats,
  PluginMetadata,
  ResourceStats,
  SearchPlugin,
  SearchRequest,
  SearchResponse,
  SystemCacheStats,
  SystemConfig,
  SystemOverview,
} from '@shared/types/panmi';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class PanmiApiService {
  private readonly http = inject(_HttpClient);

  search(payload: SearchRequest): Observable<SearchResponse> {
    return this.http.post<SearchResponse>('/search', payload);
  }

  checkLinks(payload: CheckLinksRequest): Observable<CheckLinksResponse> {
    return this.http.post<CheckLinksResponse>('/check/links', payload);
  }

  systemOverview(): Observable<SystemOverview> {
    return this.http.get<SystemOverview>('/system/overview');
  }

  cacheStats(): Observable<SystemCacheStats> {
    return this.http.get<SystemCacheStats>('/system/cache/stats');
  }

  clearSearchCache(): Observable<ClearCacheResponse> {
    return this.http.delete<ClearCacheResponse>('/system/cache/search');
  }

  clearCheckerCache(): Observable<ClearCacheResponse> {
    return this.http.delete<ClearCacheResponse>('/system/cache/checker');
  }

  config(): Observable<SystemConfig | null> {
    return this.http.get<SystemConfig | null>('/configs');
  }

  saveConfig(payload: SystemConfig): Observable<boolean> {
    return this.http.post<boolean>('/configs', payload);
  }

  channelStats(): Observable<ResourceStats> {
    return this.http.get<ResourceStats>('/channels/stats');
  }

  pluginStats(): Observable<PluginStats> {
    return this.http.get<PluginStats>('/plugins/stats');
  }

  cloudDiskStats(): Observable<ResourceStats> {
    return this.http.get<ResourceStats>('/cloud-disks/stats');
  }

  channels(query?: PageQuery): Observable<PageResult<ChannelSource>> {
    return this.http.get<PageResult<ChannelSource>>('/channels/list', query);
  }

  allChannels(query?: PageQuery): Observable<ChannelSource[]> {
    return this.http.get<ChannelSource[]>('/channels/list/all', query);
  }

  createChannel(payload: ChannelSource): Observable<boolean> {
    return this.http.post<boolean>('/channels', payload);
  }

  updateChannel(guid: string, payload: ChannelSource): Observable<boolean> {
    return this.http.put<boolean>(`/channels/${guid}`, payload);
  }

  deleteChannel(guid: string): Observable<boolean> {
    return this.http.delete<boolean>(`/channels/${guid}`);
  }

  updateChannelEnabled(guid: string, payload: EnabledRequest): Observable<boolean> {
    return this.http.put<boolean>(`/channels/${guid}/enabled`, payload);
  }

  batchUpdateChannelsEnabled(payload: BatchEnabledRequest): Observable<BatchUpdateResponse> {
    return this.http.put<BatchUpdateResponse>('/channels/batch/enabled', payload);
  }

  fetchChannels(payload: ChannelFetchRequest): Observable<ChannelFetchSummary> {
    return this.http.post<ChannelFetchSummary>('/channels/fetch', payload);
  }

  fetchChannel(guid: string, payload: ChannelFetchRequest = {}): Observable<ChannelFetchSummary> {
    return this.http.post<ChannelFetchSummary>(`/channels/fetch/${guid}`, payload);
  }

  importChannelMessages(payload: ChannelImportRequest): Observable<ChannelImportResponse> {
    return this.http.post<ChannelImportResponse>('/channels/import', payload);
  }

  importChannelMessagesByGuid(
    guid: string,
    payload: ChannelImportRequest,
  ): Observable<ChannelImportResponse> {
    return this.http.post<ChannelImportResponse>(`/channels/import/${guid}`, payload);
  }

  webhookChannelMessagesByGuid(
    guid: string,
    payload: ChannelImportRequest,
  ): Observable<ChannelImportResponse> {
    return this.http.post<ChannelImportResponse>(`/channels/webhook/${guid}`, payload);
  }

  plugins(query?: PageQuery): Observable<PageResult<SearchPlugin>> {
    return this.http.get<PageResult<SearchPlugin>>('/plugins/list', query);
  }

  allPlugins(query?: PageQuery): Observable<SearchPlugin[]> {
    return this.http.get<SearchPlugin[]>('/plugins/list/all', query);
  }

  pluginMetadata(): Observable<PluginMetadata[]> {
    return this.http.get<PluginMetadata[]>('/plugins/metadata');
  }

  createPlugin(payload: SearchPlugin): Observable<boolean> {
    return this.http.post<boolean>('/plugins', payload);
  }

  updatePlugin(guid: string, payload: SearchPlugin): Observable<boolean> {
    return this.http.put<boolean>(`/plugins/${guid}`, payload);
  }

  deletePlugin(guid: string): Observable<boolean> {
    return this.http.delete<boolean>(`/plugins/${guid}`);
  }

  updatePluginEnabled(guid: string, payload: EnabledRequest): Observable<boolean> {
    return this.http.put<boolean>(`/plugins/${guid}/enabled`, payload);
  }

  batchUpdatePluginsEnabled(payload: BatchEnabledRequest): Observable<BatchUpdateResponse> {
    return this.http.put<BatchUpdateResponse>('/plugins/batch/enabled', payload);
  }

  resetPluginHealth(guid: string): Observable<BatchUpdateResponse> {
    return this.http.put<BatchUpdateResponse>(`/plugins/${guid}/reset-health`, {});
  }

  batchResetPluginsHealth(payload: BatchGuidRequest): Observable<BatchUpdateResponse> {
    return this.http.put<BatchUpdateResponse>('/plugins/batch/reset-health', payload);
  }

  cloudDisks(query?: PageQuery): Observable<PageResult<CloudDiskType>> {
    return this.http.get<PageResult<CloudDiskType>>('/cloud-disks/list', query);
  }

  allCloudDisks(query?: PageQuery): Observable<CloudDiskType[]> {
    return this.http.get<CloudDiskType[]>('/cloud-disks/list/all', query);
  }

  createCloudDisk(payload: CloudDiskType): Observable<boolean> {
    return this.http.post<boolean>('/cloud-disks', payload);
  }

  updateCloudDisk(guid: string, payload: CloudDiskType): Observable<boolean> {
    return this.http.put<boolean>(`/cloud-disks/${guid}`, payload);
  }

  deleteCloudDisk(guid: string): Observable<boolean> {
    return this.http.delete<boolean>(`/cloud-disks/${guid}`);
  }

  updateCloudDiskEnabled(guid: string, payload: EnabledRequest): Observable<boolean> {
    return this.http.put<boolean>(`/cloud-disks/${guid}/enabled`, payload);
  }

  batchUpdateCloudDisksEnabled(payload: BatchEnabledRequest): Observable<BatchUpdateResponse> {
    return this.http.put<BatchUpdateResponse>('/cloud-disks/batch/enabled', payload);
  }
}
