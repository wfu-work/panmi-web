export interface ChannelSource {
  guid: string;
  code: string;
  name: string;
  type: 'telegram' | 'qq' | 'weibo' | 'rss' | 'web' | string;
  url?: string;
  enabled: boolean;
  sort?: number;
  fetchIntervalMinutes?: number;
  lastCursor?: string;
  config?: string;
  seedSource?: string;
  lastError?: string;
  createTime?: number;
  updateTime?: number;
}

export interface ChannelFetchRequest {
  guids?: string[];
  types?: string[];
  kw?: string;
  limit?: number;
}

export interface ChannelFetchError {
  type?: string;
  code?: string;
  message: string;
}

export interface ChannelFetchSummary {
  channels: number;
  fetched: number;
  indexed: number;
  skipped: number;
  failed: number;
  errors?: ChannelFetchError[];
}

export interface ChannelImportMessage {
  title?: string;
  content: string;
  url?: string;
  datetime?: string;
  tags?: string[];
}

export interface ChannelImportRequest {
  guid?: string;
  type?: string;
  code?: string;
  secret?: string;
  kw?: string;
  limit?: number;
  messages?: ChannelImportMessage[];
  items?: ChannelImportMessage[];
}

export interface ChannelImportResponse {
  indexed: number;
}
