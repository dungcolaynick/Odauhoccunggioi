import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  runTransaction,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';

const WISHES_STORAGE_KEY = 'ong_gia_no_an_wishes_v2';
const DELETED_SEEDS_KEY = 'ong_gia_no_an_deleted_seeds_v1';
const LIKED_STORAGE_KEY = 'ong_gia_no_an_liked_v2';
const WISH_CHANNEL = 'ong_gia_no_an_wish_sync_v1';

// 10 lời chúc bot tự nhiên, hài hước chuẩn sinh viên (buff sẵn tim)
export const SEED_BOT_WISHES = [
  {
    id: 'bot_v2_1',
    author: 'Ngài Santa',
    ornament: '🎅',
    color: '#A61C1C',
    text: 'Ngài santa chúc các em thi tốt, cố gắng lấy điểm 666 diệt quỷ',
    hearts: 99,
    createdAt: 'Đinh ghim đỉnh cây',
    createdTs: 1000000010,
  },
  {
    id: 'bot_v2_2',
    author: 'beau',
    ornament: '⭐',
    color: '#D49B27',
    text: 'xin vía ông già Nô Ân cho con lụi câu nào dính câu đó, vô phòng thi đọc đề không bị sang chấn tâm lý',
    hearts: 88,
    createdAt: '2 ngày trước',
    createdTs: 1000000009,
  },
  {
    id: 'bot_v2_3',
    author: 'bí đè',
    ornament: '🎄',
    color: '#2E5A36',
    text: 'ước gì giải tích không giải tán cuộc đời em, qua môn phát em hứa ngoan hết năm luôn',
    hearts: 82,
    createdAt: '2 ngày trước',
    createdTs: 1000000008,
  },
  {
    id: 'bot_v2_4',
    author: 'EnthusiasticCorgi367',
    ornament: '🎁',
    color: '#A61C1C',
    text: 'all in đêm cuối trước ngày thi, cầu ông Nô Ân gánh còng lưng pha này chứ con hết cứu nổi rồi',
    hearts: 76,
    createdAt: '1 ngày trước',
    createdTs: 1000000007,
  },
  {
    id: 'bot_v2_5',
    author: 'linh dương đầu bò',
    ornament: '🔔',
    color: '#4A5D23',
    text: 'vật lý 1 đừng vật con nữa, cho con 5.0 tròn trĩnh qua môn cũng được con đội ơn suốt đời',
    hearts: 71,
    createdAt: '1 ngày trước',
    createdTs: 1000000006,
  },
  {
    id: 'bot_v2_6',
    author: 'mèo mập ngủ gật',
    ornament: '🧦',
    color: '#8C2323',
    text: 'noel người ta có bồ chở đi chơi, tui có đống đề đại cương ôm ngủ ấm quá trời ấm',
    hearts: 67,
    createdAt: '16 giờ trước',
    createdTs: 1000000005,
  },
  {
    id: 'bot_v2_7',
    author: 'chúa tể bấm nhầm dấu',
    ornament: '⛄',
    color: '#1E3528',
    text: 'xin chừa cái tật tính nhẩm 2 nhân 3 bằng 5 trong phòng thi, độ con tỉnh táo nha ông Nô Ân ơi',
    hearts: 63,
    createdAt: '11 giờ trước',
    createdTs: 1000000004,
  },
  {
    id: 'bot_v2_8',
    author: 'cá mập cạn tiền',
    ornament: '⭐',
    color: '#D49B27',
    text: 'ước không phải đóng tiền học lại môn nào, để dành tiền đi uống trà sữa ăn mừng qua môn',
    hearts: 58,
    createdAt: '8 giờ trước',
    createdTs: 1000000003,
  },
  {
    id: 'bot_v2_9',
    author: 'thợ săn điểm D',
    ornament: '🎄',
    color: '#2E5A36',
    text: 'mục tiêu đầu kỳ săn học bổng, mục tiêu cuối kỳ qua môn là cười tươi rói rồi',
    hearts: 54,
    createdAt: '5 giờ trước',
    createdTs: 1000000002,
  },
  {
    id: 'bot_v2_10',
    author: 'chim cánh cụt sợ lạnh',
    ornament: '🎁',
    color: '#A61C1C',
    text: 'ai thả tim điều ước này chúc người đó vô phòng thi trúng tủ nguyên đề luôn nha!',
    hearts: 49,
    createdAt: '2 giờ trước',
    createdTs: 1000000001,
  },
];

function getDeletedSeeds() {
  try {
    const raw = localStorage.getItem(DELETED_SEEDS_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function addDeletedSeed(id) {
  try {
    const set = getDeletedSeeds();
    set.add(id);
    localStorage.setItem(DELETED_SEEDS_KEY, JSON.stringify([...set]));
  } catch {
    // Ignore
  }
}

function broadcastWishUpdate() {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(WISH_CHANNEL);
      ch.postMessage({ type: 'WISHES_UPDATED' });
      ch.close();
    }
  } catch {
    // Ignore
  }
}

export function loadLocalWishes() {
  const deleted = getDeletedSeeds();
  try {
    const raw = localStorage.getItem(WISHES_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(parsed) ? parsed.filter((w) => !deleted.has(w.id)) : [];
    const existingIds = new Set(list.map((w) => w.id));
    const seeds = SEED_BOT_WISHES.filter((s) => !deleted.has(s.id) && !existingIds.has(s.id));
    return [...list, ...seeds];
  } catch {
    return SEED_BOT_WISHES.filter((s) => !deleted.has(s.id));
  }
}

function saveLocalWishes(list, { silent = false } = {}) {
  try {
    localStorage.setItem(WISHES_STORAGE_KEY, JSON.stringify(list));
    if (!silent) broadcastWishUpdate();
  } catch {
    // Ignore
  }
}

function getLikedStorageKey(userKey = 'guest') {
  const safeKey = String(userKey || 'guest').trim() || 'guest';
  return `${LIKED_STORAGE_KEY}_${safeKey}`;
}

export function loadLikedWishMap(userKey = 'guest') {
  try {
    const scopedKey = getLikedStorageKey(userKey);
    const raw = localStorage.getItem(scopedKey);
    if (raw) return JSON.parse(raw);
    // Tương thích ngược cho guest từ key cũ
    if (!userKey || userKey === 'guest') {
      const legacy = localStorage.getItem(LIKED_STORAGE_KEY);
      return legacy ? JSON.parse(legacy) : {};
    }
    return {};
  } catch {
    return {};
  }
}

export function saveLikedWishMap(map, userKey = 'guest') {
  try {
    localStorage.setItem(getLikedStorageKey(userKey), JSON.stringify(map));
  } catch {
    // Ignore
  }
}

/**
 * Lắng nghe danh sách lời chúc realtime (kết hợp Firestore online + lời chúc bot mẫu)
 */
export function subscribeNoelWishes(callback) {
  const mergeWithSeeds = (cloudList) => {
    const deleted = getDeletedSeeds();
    const map = new Map();
    for (const w of cloudList) {
      if (!deleted.has(w.id)) map.set(w.id, w);
    }
    for (const s of SEED_BOT_WISHES) {
      if (!deleted.has(s.id) && !map.has(s.id)) map.set(s.id, s);
    }
    return [...map.values()].sort((a, b) => (Number(b.createdTs) || 0) - (Number(a.createdTs) || 0));
  };

  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'noel_wishes'), orderBy('createdTs', 'desc'), limit(60));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const cloud = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const merged = mergeWithSeeds(cloud);
        // Đồng bộ cache cục bộ với bản mới nhất từ Firestore để F5 không bị giật về số tim cũ
        saveLocalWishes(merged, { silent: true });
        callback(merged);
      },
      (err) => {
        console.warn('[NoelWish] Firestore snapshot error, fallback local:', err?.code || err);
        callback(loadLocalWishes());
      }
    );

    return () => {
      unsub();
    };
  }

  const emit = () => callback(loadLocalWishes());
  emit();
  window.addEventListener('storage', emit);
  let ch = null;
  if (typeof BroadcastChannel !== 'undefined') {
    ch = new BroadcastChannel(WISH_CHANNEL);
    ch.onmessage = emit;
  }
  return () => {
    window.removeEventListener('storage', emit);
    if (ch) ch.close();
  };
}

export async function addNoelWish({ author, authorEmail = '', isAdmin = false, ornament = '⭐', color = '#A61C1C', text }) {
  const now = Date.now();
  const wish = {
    id: `wish_${now}_${Math.random().toString(36).slice(2, 6)}`,
    author: String(author || 'ẩn danh săn A+').trim().slice(0, 36),
    authorEmail: String(authorEmail || ''),
    isAdmin: Boolean(isAdmin),
    ornament,
    color,
    text: String(text || '').trim().slice(0, 220),
    hearts: 0,
    createdAt: 'Vừa treo lên cây',
    createdTs: now,
  };

  const local = loadLocalWishes();
  saveLocalWishes([wish, ...local]);

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'noel_wishes', wish.id), wish);
    } catch (err) {
      console.warn('[NoelWish] Không thể lưu điều ước lên Firestore:', err?.code || err);
    }
  }
  return wish;
}

/**
 * Cộng/trừ tim nguyên tử (atomic transaction) trên Firestore để không bao giờ ghi đè mất tim của người khác.
 * delta: +1 (thả tim) hoặc -1 (bỏ tim)
 */
export async function toggleNoelWishHeart(wish, delta) {
  const step = delta >= 0 ? 1 : -1;
  const fallbackHearts = Math.max(0, (Number(wish?.hearts) || 0) + step);

  if (isFirebaseConfigured && db && wish?.id && !wish.id.startsWith('bot_')) {
    const wishRef = doc(db, 'noel_wishes', wish.id);
    try {
      const serverHearts = await runTransaction(db, async (tx) => {
        const snap = await tx.get(wishRef);
        if (!snap.exists()) {
          // Nếu doc chưa kịp có trên Firestore (trường hợp mạng chậm), tạo lại với số tim mới
          const initialHearts = Math.max(0, step);
          tx.set(wishRef, {
            id: wish.id,
            author: String(wish.author || 'ẩn danh săn A+').trim().slice(0, 36),
            authorEmail: String(wish.authorEmail || ''),
            isAdmin: Boolean(wish.isAdmin),
            ornament: wish.ornament || '⭐',
            color: wish.color || '#A61C1C',
            text: String(wish.text || '').trim().slice(0, 220),
            hearts: initialHearts,
            createdAt: wish.createdAt || 'Vừa treo lên cây',
            createdTs: Number(wish.createdTs) || Date.now(),
          });
          return initialHearts;
        }
        const current = Number(snap.data()?.hearts) || 0;
        const next = Math.max(0, current + step);
        tx.update(wishRef, { hearts: next });
        return next;
      });

      const local = loadLocalWishes().map((w) => (w.id === wish.id ? { ...w, hearts: serverHearts } : w));
      saveLocalWishes(local, { silent: true });
      return { ok: true, hearts: serverHearts };
    } catch (err) {
      console.warn('[NoelWish] Lỗi cập nhật tim trên Firestore:', err?.code || err);
      return { ok: false, hearts: Number(wish?.hearts) || 0, error: err };
    }
  }

  // Fallback cục bộ cho bot wishes hoặc khi không cấu hình Firebase
  const local = loadLocalWishes().map((w) => (w.id === wish.id ? { ...w, hearts: fallbackHearts } : w));
  saveLocalWishes(local);
  return { ok: true, hearts: fallbackHearts };
}

export async function updateNoelWishHearts(wish, nextHearts) {
  const delta = (Number(nextHearts) || 0) >= (Number(wish?.hearts) || 0) ? 1 : -1;
  return toggleNoelWishHeart(wish, delta);
}

/**
 * CHỈ DÀNH CHO ADMIN (duncar1804@gmail.com):
 * Cộng nhanh nhiều tim (atomic transaction trên Firestore, đồng bộ online cả điều ước thật & mẫu)
 */
export async function boostNoelWishHeartsAsAdmin(wish, amount = 10) {
  const safeAmount = Math.max(1, Math.min(9999, Math.round(Number(amount) || 0)));
  if (!wish?.id || safeAmount <= 0) {
    return { ok: false, hearts: Number(wish?.hearts) || 0 };
  }

  const baseHearts = Math.max(0, Number(wish?.hearts) || 0);
  const fallbackHearts = baseHearts + safeAmount;

  if (isFirebaseConfigured && db) {
    const wishRef = doc(db, 'noel_wishes', wish.id);
    try {
      const serverHearts = await runTransaction(db, async (tx) => {
        const snap = await tx.get(wishRef);
        if (!snap.exists()) {
          const initialHearts = baseHearts + safeAmount;
          tx.set(wishRef, {
            id: wish.id,
            author: String(wish.author || 'ẩn danh săn A+').trim().slice(0, 36),
            authorEmail: String(wish.authorEmail || ''),
            isAdmin: Boolean(wish.isAdmin),
            ornament: wish.ornament || '⭐',
            color: wish.color || '#A61C1C',
            text: String(wish.text || '').trim().slice(0, 220),
            hearts: initialHearts,
            createdAt: wish.createdAt || 'Vừa treo lên cây',
            createdTs: Number(wish.createdTs) || Date.now(),
          });
          return initialHearts;
        }
        const current = Number(snap.data()?.hearts) || 0;
        const next = current + safeAmount;
        tx.update(wishRef, { hearts: next });
        return next;
      });

      const local = loadLocalWishes().map((w) => (w.id === wish.id ? { ...w, hearts: serverHearts } : w));
      saveLocalWishes(local, { silent: true });
      return { ok: true, hearts: serverHearts, added: safeAmount };
    } catch (err) {
      console.warn('[NoelWish] Lỗi Admin boost tim trên Firestore:', err?.code || err);
      return { ok: false, hearts: baseHearts, error: err };
    }
  }

  // Fallback cục bộ khi không cấu hình Firebase
  const local = loadLocalWishes().map((w) => (w.id === wish.id ? { ...w, hearts: fallbackHearts } : w));
  saveLocalWishes(local);
  return { ok: true, hearts: fallbackHearts, added: safeAmount };
}

/**
 * CHỈ DÀNH CHO ADMIN: Xóa lời chúc bậy bạ / nói xấu khỏi Cây Noel Ông Già Nô Ân
 */
export async function deleteNoelWishAsAdmin(wishId) {
  if (!wishId) return;
  if (wishId.startsWith('bot_')) {
    addDeletedSeed(wishId);
  }
  const next = loadLocalWishes().filter((w) => w.id !== wishId);
  saveLocalWishes(next);

  if (isFirebaseConfigured && db && !wishId.startsWith('bot_')) {
    try {
      await deleteDoc(doc(db, 'noel_wishes', wishId));
    } catch {
      // Ignore if offline or rule pending
    }
  }
}
