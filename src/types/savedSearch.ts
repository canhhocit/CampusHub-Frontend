import type { ListingType } from './marketplace';

export interface SavedSearchFilters {
  search?: string | null;
  categoryId?: number | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  listingType?: ListingType | null;
  lockerId?: number | null;
}

export interface SavedSearchInput extends SavedSearchFilters {
  name: string;
  alertsEnabled: boolean;
}

export interface SavedSearch extends SavedSearchInput {
  id: number;
  createdAt: string;
}
