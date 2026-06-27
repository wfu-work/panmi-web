export interface CloudDiskType {
  guid: string;
  code: string;
  name: string;
  domains?: string;
  urlPatterns?: string;
  passwordPatterns?: string;
  enabled: boolean;
  sort?: number;
  checkerEnabled?: boolean;
  checkerConfig?: string;
  createTime?: number;
  updateTime?: number;
}
