import { useQuery } from '@tanstack/react-query';
import { axiosInstance } from '../api/axios';
import type { Category, PageResponse } from '../types/marketplace';
import type { Locker } from '../types/locker';

export function useMarketplaceOptions() {
  const { data: categories } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: ({ signal }) => axiosInstance.get('/api/v1/categories', { signal }).then(res => res.data),
    staleTime: 5 * 60_000,
  });
  const { data } = useQuery<PageResponse<Locker>>({
    queryKey: ['lockers', 'marketplace'],
    queryFn: ({ signal }) => axiosInstance.get('/api/v1/lockers?size=50', { signal }).then(res => res.data),
    staleTime: 30_000,
  });
  return { categories, lockers: data?.content ?? [] };
}
