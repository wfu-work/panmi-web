import { Environment } from '@delon/theme';

export const environment = {
  production: false,
  useHash: false,
  api: {
    baseUrl: '/api',
    refreshTokenEnabled: false,
    refreshTokenType: 'auth-refresh',
  },
  providers: [],
  interceptorFns: [],
} as Environment;
