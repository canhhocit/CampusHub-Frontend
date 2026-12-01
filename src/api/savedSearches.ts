import { axiosInstance } from './axios.ts';
import type { SavedSearch, SavedSearchInput } from '../types/savedSearch';

const endpoint = '/api/v1/saved-searches';

export async function getSavedSearches(): Promise<SavedSearch[]> {
  return (await axiosInstance.get<SavedSearch[]>(endpoint)).data;
}

export async function createSavedSearch(input: SavedSearchInput): Promise<SavedSearch> {
  return (await axiosInstance.post<SavedSearch>(endpoint, input)).data;
}

export async function setSavedSearchAlerts(id: number, alertsEnabled: boolean): Promise<SavedSearch> {
  return (await axiosInstance.patch<SavedSearch>(`${endpoint}/${id}/alerts`, { alertsEnabled })).data;
}

export async function deleteSavedSearch(id: number): Promise<void> {
  await axiosInstance.delete(`${endpoint}/${id}`);
}
