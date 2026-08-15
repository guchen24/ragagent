import api from '@/utils/api';
import { registerNextServer } from '@/utils/register-server';

const methods = {
  getApiReference: {
    url: api.getSystemApiReference,
    method: 'get',
  },
} as const;

const systemService = registerNextServer<keyof typeof methods>(methods);

export default systemService;
