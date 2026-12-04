import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';

const CUSTOM_SHOP_STORAGE_KEY = 'odauhoccunggioi_custom_shop_v1';
const CUSTOM_SHOP_CHANNEL = 'odauhoccunggioi_custom_shop_sync_v1';

function broadcastShopUpdate() {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CUSTOM_SHOP_CHANNEL);
      ch.postMessage({ type: 'CUSTOM_SHOP_UPDATED' });
      ch.close();
    }
  } catch {
    // Ignore
  }
}

export function loadLocalCustomShopItems() {
  try {
    const raw = localStorage.getItem(CUSTOM_SHOP_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalCustomShopItems(list, { silent = false } = {}) {
  try {
    localStorage.setItem(CUSTOM_SHOP_STORAGE_KEY, JSON.stringify(list));
    if (!silent) broadcastShopUpdate();
  } catch {
    // Ignore storage quota
  }
}

/**
 * Chuẩn hóa item tùy chỉnh do Admin tạo để tương thích 100% với SHOP_ITEMS & CAT_STICKERS
 */
export function normalizeCustomShopItem(raw) {
  if (!raw || !raw.id) return null;
  const kind = raw.kind === 'avatar' ? 'avatar' : 'sticker';
  const id = String(raw.id);
  const cost = Math.max(0, Math.min(99999, Math.round(Number(raw.cost) || 0)));
  return {
    id,
    kind,
    category: kind === 'avatar' ? 'avatar' : 'sticker',
    name: String(raw.name || 'Vật phẩm mới').trim().slice(0, 48),
    description: String(raw.description || '').trim().slice(0, 220),
    quote: String(raw.quote || raw.description || 'Cày đề chăm chỉ cùng mình nha!').trim().slice(0, 140),
    cost,
    image: String(raw.image || '').trim(),
    animated: Boolean(raw.animated),
    stickerId: kind === 'sticker' ? id : undefined,
    avatarImage: kind === 'avatar' ? String(raw.image || '').trim() : undefined,
    source: 'shop',
    isCustom: true,
    createdBy: String(raw.createdBy || ''),
    createdTs: Number(raw.createdTs) || Date.now(),
  };
}

/**
 * Nén ảnh tĩnh (PNG/JPG/WEBP) về tối đa 256x256 để lưu nhẹ trong Firestore;
 * giữ nguyên ảnh động GIF (giới hạn 450KB để nằm gọn trong document Firestore)
 */
export function processAdminShopImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Chưa chọn tệp ảnh.'));
      return;
    }
    const isGif = file.type === 'image/gif' || /\.gif$/i.test(file.name || '');
    if (isGif) {
      if (file.size > 480 * 1024) {
        reject(new Error('Ảnh GIF động tối đa 480KB để đồng bộ mượt lên Cửa hàng. Hãy nén nhẹ GIF hoặc dùng link ảnh.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve({ dataUrl: String(reader.result || ''), animated: true });
      reader.onerror = () => reject(new Error('Không thể đọc tệp GIF.'));
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Tệp ảnh không hợp lệ.'));
      img.onload = () => {
        const maxDim = 256;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * ratio));
          height = Math.max(1, Math.round(height * ratio));
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        // Ưu tiên webp giữ trong suốt + dung lượng siêu nhẹ
        let dataUrl = canvas.toDataURL('image/webp', 0.85);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/png');
        }
        if (dataUrl.length > 520 * 1024) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        }
        resolve({ dataUrl, animated: false });
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Lắng nghe realtime danh sách Avatar & Sticker do Admin đăng lên Shop
 */
export function subscribeCustomShopItems(callback) {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'custom_shop_items'), orderBy('createdTs', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => normalizeCustomShopItem({ id: d.id, ...d.data() }))
          .filter(Boolean);
        saveLocalCustomShopItems(list, { silent: true });
        callback(list);
      },
      (err) => {
        console.warn('[CustomShop] Firestore snapshot fallback local:', err?.code || err);
        callback(loadLocalCustomShopItems());
      }
    );
    return () => unsub();
  }

  const emit = () => callback(loadLocalCustomShopItems());
  emit();
  window.addEventListener('storage', emit);
  let ch = null;
  if (typeof BroadcastChannel !== 'undefined') {
    ch = new BroadcastChannel(CUSTOM_SHOP_CHANNEL);
    ch.onmessage = emit;
  }
  return () => {
    window.removeEventListener('storage', emit);
    if (ch) ch.close();
  };
}

/**
 * CHỈ DÀNH CHO ADMIN (duncar1804@gmail.com): Thêm Avatar / Sticker mới lên Cửa hàng
 */
export async function addCustomShopItemAsAdmin({
  kind = 'sticker',
  name,
  description,
  quote = '',
  cost = 50,
  image,
  animated = false,
  createdBy = '',
}) {
  const cleanName = String(name || '').trim().slice(0, 48);
  const cleanImg = String(image || '').trim();
  if (!cleanName) return { ok: false, error: 'Vui lòng nhập tên vật phẩm.' };
  if (!cleanImg) return { ok: false, error: 'Vui lòng chọn ảnh hoặc dán đường dẫn ảnh.' };

  const now = Date.now();
  const id = `custom_${kind}_${now}_${Math.random().toString(36).slice(2, 6)}`;
  const item = normalizeCustomShopItem({
    id,
    kind,
    name: cleanName,
    description: String(description || '').trim().slice(0, 220),
    quote: String(quote || description || 'Cùng nhau qua môn A+ nha!').trim().slice(0, 140),
    cost: Math.max(0, Math.min(99999, Math.round(Number(cost) || 0))),
    image: cleanImg,
    animated: Boolean(animated),
    createdBy,
    createdTs: now,
  });

  const local = loadLocalCustomShopItems();
  saveLocalCustomShopItems([item, ...local]);

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'custom_shop_items', item.id), {
        id: item.id,
        kind: item.kind,
        category: item.category,
        name: item.name,
        description: item.description,
        quote: item.quote,
        cost: item.cost,
        image: item.image,
        animated: item.animated,
        createdBy: item.createdBy,
        createdTs: item.createdTs,
      });
      return { ok: true, item, syncedCloud: true };
    } catch (err) {
      console.warn('[CustomShop] Lỗi lưu Firestore:', err?.code || err);
      return {
        ok: true,
        item,
        syncedCloud: false,
        warning: 'Đã lưu cục bộ nhưng Firestore từ chối — hãy deploy lại firestore.rules (collection custom_shop_items).',
      };
    }
  }

  return { ok: true, item, syncedCloud: false };
}

/**
 * CHỈ DÀNH CHO ADMIN: Xóa vật phẩm tùy chỉnh khỏi Cửa hàng
 */
export async function deleteCustomShopItemAsAdmin(itemId) {
  if (!itemId) return { ok: false };
  const next = loadLocalCustomShopItems().filter((i) => i.id !== itemId);
  saveLocalCustomShopItems(next);

  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'custom_shop_items', itemId));
      return { ok: true, syncedCloud: true };
    } catch (err) {
      console.warn('[CustomShop] Lỗi xóa Firestore:', err?.code || err);
      return { ok: true, syncedCloud: false };
    }
  }
  return { ok: true, syncedCloud: false };
}
