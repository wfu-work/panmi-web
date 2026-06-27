export interface ResourceStats {
  total: number;
  enabled: number;
  disabled: number;
}

export interface PluginStats extends ResourceStats {
  ok: number;
  error: number;
  circuit_open: number;
  unknown: number;
}

export interface CacheStatsItem {
  items: number;
  expired: number;
  next_expire: number;
}

export interface SystemCacheStats {
  search: CacheStatsItem;
  checker: CacheStatsItem;
}

export interface SystemOverview {
  channels: ResourceStats;
  plugins: PluginStats;
  cloud_disks: ResourceStats;
  cache: SystemCacheStats;
  runtime: {
    version: string;
  };
}

export interface ClearCacheResponse {
  cleared: number;
}

export interface SystemConfig {
  guid?: string;
  key: string;
  value: string;
  createTime?: number;
  updateTime?: number;
}
