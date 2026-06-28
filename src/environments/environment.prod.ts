import { Environment } from '@delon/theme';

export const environment = {
  production: true,
  useHash: false,
  api: {
    baseUrl: '/api',
    refreshTokenEnabled: false,
    refreshTokenType: 'auth-refresh',
  },
} as Environment;
