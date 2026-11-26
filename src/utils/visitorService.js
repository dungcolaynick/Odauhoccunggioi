import {
  doc,
  setDoc,
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  increment,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';

const GUEST_ID_KEY = 'odauhoccunggioi_guest_id_v1';
const GUEST_SESSION_KEY = 'odauhoccunggioi_guest_session_v1';
const LOCAL_GUESTS_KEY = 'odauhoccunggioi_local_guests_v1';

function getOrCreateGuestId() {
  try {
    let id = localStorage.getItem(GUEST_ID_KEY);
    if (!id) {
      id = `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      localStorage.setItem(GUEST_ID_KEY, id);
    }
    return id;
  } catch {
    return `guest_${Date.now().toString(36)}`;
  }
}

function detectDeviceLabel() {
  if (typeof navigator === 'undefined') return 'Desktop';
  const ua = navigator.userAgent || '';
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  let browser = 'Trình duyệt';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/Chrome\//i.test(ua)) browser = 'Chrome';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  return `${isMobile ? 'Điện thoại' : 'Máy tính'} • ${browser}`;
}

function readLocalGuests() {
  try {
    const raw = localStorage.getItem(LOCAL_GUESTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocalGuests(map) {
  try {
    localStorage.setItem(LOCAL_GUESTS_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

/**
 * Ghi nhận lượt khách truy cập ẩn danh (chưa đăng nhập Google).
 * Mỗi phiên trình duyệt chỉ tăng visitCount 1 lần, đồng thời cập nhật lastSeenAt để Admin biết ai đang online.
 */
export async function trackAnonymousVisit(currentUser = null) {
  // Nếu đã đăng nhập Google rồi thì đã được thống kê trong collection users
  if (currentUser?.isGoogle) return;

  const guestId = getOrCreateGuestId();
  const now = Date.now();
  const device = detectDeviceLabel();

  let shouldInc = false;
  try {
    if (!sessionStorage.getItem(GUEST_SESSION_KEY)) {
      sessionStorage.setItem(GUEST_SESSION_KEY, '1');
      shouldInc = true;
    }
  } catch {
    shouldInc = false;
  }

  // Lưu bản cục bộ dự phòng
  const localMap = readLocalGuests();
  const prev = localMap[guestId] || { guestId, visitCount: 0, firstSeenAt: now };
  localMap[guestId] = {
    ...prev,
    guestId,
    device,
    visitCount: Math.max(1, (Number(prev.visitCount) || 0) + (shouldInc ? 1 : 0)),
    lastSeenAt: now,
  };
  writeLocalGuests(localMap);

  if (isFirebaseConfigured && db) {
    try {
      const ref = doc(db, 'guest_visitors', guestId);
      await setDoc(
        ref,
        {
          guestId,
          device,
          lastSeenAt: now,
          ...(shouldInc ? { visitCount: increment(1) } : {}),
        },
        { merge: true }
      );
    } catch {
      // Nếu Firestore rules chưa mở guest_visitors -> fallback cục bộ không gây lỗi
    }
  }
}

/**
 * Dành riêng cho Admin (duncar1804@gmail.com): theo dõi lượng khách truy cập ẩn danh theo thời gian thực
 */
export function subscribeGuestVisitorsForAdmin(callback) {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'guest_visitors'), orderBy('lastSeenAt', 'desc'), limit(200));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ guestId: d.id, ...d.data() }));
        callback(list);
      },
      () => {
        const localList = Object.values(readLocalGuests()).sort(
          (a, b) => (Number(b.lastSeenAt) || 0) - (Number(a.lastSeenAt) || 0)
        );
        callback(localList);
      }
    );
  }

  const localList = Object.values(readLocalGuests()).sort(
    (a, b) => (Number(b.lastSeenAt) || 0) - (Number(a.lastSeenAt) || 0)
  );
  callback(localList);
  return () => {};
}
