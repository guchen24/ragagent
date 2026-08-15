import systemService from '@/services/system-service';
import userService from '@/services/user-service';
import { useQuery } from '@tanstack/react-query';

interface ApiReferenceData {
  content: string;
  version: string;
}

export const SystemKeys = {
  all: ['system'] as const,
  config: () => [...SystemKeys.all, 'config'] as const,
  apiReference: () => [...SystemKeys.all, 'api-reference'] as const,
};

export const useSystemConfig = () => {
  const { data, isLoading } = useQuery({
    queryKey: SystemKeys.config(),
    queryFn: async () => {
      const { data = {} } = await userService.getSystemConfig();
      return data.data || { registerEnabled: 1 };
    },
  });

  return { config: data, loading: isLoading };
};

export function useFetchApiReference() {
  return useQuery<ApiReferenceData>({
    queryKey: SystemKeys.apiReference(),
    queryFn: async () => {
      const response = await systemService.getApiReference({}, true);
      const data = response.data?.data;
      if (!data?.content) {
        throw new Error('The API reference response is empty.');
      }
      return data;
    },
    staleTime: 60 * 60 * 1000,
  });
}
