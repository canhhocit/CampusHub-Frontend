const CATEGORY_VI_MAP: Record<string, string> = {
  books: 'Sách & Giáo trình',
  clothing: 'Quần áo',
  electronics: 'Đồ điện tử',
  furniture: 'Nội thất',
  others: 'Khác',
};

export const getCategoryLabel = (category?: { name?: string; slug?: string } | null): string => {
  if (!category) return 'Khác';
  const slugKey = category.slug?.trim().toLowerCase();
  if (slugKey && CATEGORY_VI_MAP[slugKey]) {
    return CATEGORY_VI_MAP[slugKey];
  }
  const nameKey = category.name?.trim().toLowerCase();
  if (nameKey && CATEGORY_VI_MAP[nameKey]) {
    return CATEGORY_VI_MAP[nameKey];
  }
  return category.name?.trim() || 'Khác';
};
