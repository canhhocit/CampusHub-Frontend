import type { SavedSearchFilters } from '../types/savedSearch';

export function readSavedSearchFilters(params: URLSearchParams): SavedSearchFilters {
  const filters: SavedSearchFilters = {};
  const search = params.get('search')?.trim();
  if (search) {
    if (search.length > 200) throw new Error('Từ khóa tối đa 200 ký tự.');
    filters.search = search;
  }
  for (const field of ['categoryId', 'lockerId', 'minPrice', 'maxPrice'] as const) {
    const raw = params.get(field)?.trim();
    if (!raw) continue;
    const value = Number(raw);
    const isId = field.endsWith('Id');
    if (isId ? !/^\d+$/.test(raw) || !Number.isSafeInteger(value) || value <= 0
      : !/^\d+(\.\d{1,2})?$/.test(raw) || !Number.isFinite(value) || value > 9999999999.99) {
      throw new Error('Bộ lọc không hợp lệ. Hãy kiểm tra danh mục, điểm tủ và khoảng giá.');
    }
    filters[field] = value;
  }
  if (filters.minPrice != null && filters.maxPrice != null && filters.minPrice > filters.maxPrice) {
    throw new Error('Giá tối thiểu không được lớn hơn giá tối đa.');
  }
  const listingType = params.get('listingType');
  if (listingType) {
    if (listingType !== 'SALE' && listingType !== 'RENT' && listingType !== 'BOTH') {
      throw new Error('Loại tin không hợp lệ. Hãy chọn lại bộ lọc.');
    }
    filters.listingType = listingType;
  }
  if (Object.keys(filters).length === 0) throw new Error('Chọn ít nhất một bộ lọc hoặc nhập từ khóa trước khi lưu.');
  return filters;
}

export function savedSearchParams(filters: SavedSearchFilters): URLSearchParams {
  const params = new URLSearchParams({ page: '0', sort: 'createdAt', direction: 'desc' });
  for (const key of ['search', 'categoryId', 'minPrice', 'maxPrice', 'listingType', 'lockerId'] as const) {
    const value = filters[key];
    if (value != null && value !== '') params.set(key, String(value));
  }
  return params;
}
