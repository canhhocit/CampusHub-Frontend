export const colors = {
  background: '#FAFAFA',
  surface: '#FFFFFF',
  border: '#E5E7EB',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  accent: '#4F46E5',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
};

export const scenarioLabel = (scenario: string) => {
  if (scenario === 'RENTAL_CYCLE') return 'Thuê và trả đồ';
  if (scenario === 'SENSOR_ERROR') return 'Lỗi cảm biến';
  return 'Mua bán và ký quỹ';
};