export const dong = (value: number) => (value ?? 0).toLocaleString('vi-VN') + ' đ';
export const localTime = (date: string) => new Date(date).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
