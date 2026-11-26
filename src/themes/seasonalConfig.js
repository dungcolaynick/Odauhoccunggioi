/**
 * Cấu hình giao diện & trang trí theo sự kiện / lễ lớn.
 * Đổi ACTIVE_EVENT sang 'default' để trở về giao diện gốc,
 * hoặc 'noel' (và các sự kiện tương lai như 'tet', 'trung_thu'...) để bật trang trí.
 */
export const ACTIVE_EVENT = 'noel';

export const SEASONAL_EVENTS = {
  default: {
    id: 'default',
    name: 'Mặc định',
    badge: null,
  },
  noel: {
    id: 'noel',
    name: 'Giáng Sinh An Lành',
    badge: 'Mùa Giáng Sinh • Ông Già Nô Ân',
    shrineName: 'Miếu Ông Già Nô Ân',
  },
};

export function isEventActive(eventId) {
  return ACTIVE_EVENT === eventId;
}

export function getActiveEventConfig() {
  return SEASONAL_EVENTS[ACTIVE_EVENT] || SEASONAL_EVENTS.default;
}
