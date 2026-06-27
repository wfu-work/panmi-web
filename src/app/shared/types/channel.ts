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
