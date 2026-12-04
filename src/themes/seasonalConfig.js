import { PRESET_THEMES } from './themeTemplates';

/**
 * Cấu hình giao diện mặc định ban đầu (khi chưa tải từ Firestore / localStorage).
 * Admin có thể đổi sự kiện đang chạy & chỉnh sửa từng thành phần trực tiếp trên web qua Studio Giao Diện.
 */
export const ACTIVE_EVENT = 'noel';
export const SEASONAL_EVENTS = PRESET_THEMES;

export function isEventActive(eventId) {
  return ACTIVE_EVENT === eventId;
}

export function getActiveEventConfig(eventId = ACTIVE_EVENT) {
  return PRESET_THEMES[eventId] || PRESET_THEMES.default;
}
