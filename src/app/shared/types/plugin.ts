export type PluginHealthStatus = 'unknown' | 'ok' | 'error' | 'circuit_open' | string;

export interface SearchPlugin {
  guid: string;
  code: string;
  name: string;
  entry: string;
  enabled: boolean;
  sort?: number;
  timeoutMs?: number;
  concurrency?: number;
  rateLimit?: string;
  config?: string;
  seedSource?: string;
  healthStatus?: PluginHealthStatus;
  lastSuccessAt?: number;
  lastError?: string;
  createTime?: number;
  updateTime?: number;
}

export type PluginConfigFieldType = 'input' | 'textarea' | 'password' | 'select' | 'json' | string;

export interface PluginConfigField {
  key: string;
  label: string;
  type: PluginConfigFieldType;
  required?: boolean;
  secret?: boolean;
  default?: string;
  placeholder?: string;
  help?: string;
  options?: string[];
  advanced?: boolean;
}

export interface PluginMetadata {
  code: string;
  name: string;
  description?: string;
  mode?: string;
  homepage?: string;
  schema?: PluginConfigField[];
}
