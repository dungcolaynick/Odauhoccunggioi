import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { isAdminUser } from './rankSystem';

const ACCESS_COLLECTION = 'subject_access';
const CHEMISTRY_DOC_ID = 'hoa_dai_cuong';
const LOCAL_ACCESS_KEY = 'odauhoccunggioi_chem_access_v1';

export const DEFAULT_CHEMISTRY_ACCESS = {
  isPublic: false, // Mặc định tạm ẩn Hóa đại cương với mọi người (chỉ Admin & người được cấp quyền thấy)
  allowedEmails: [],
  allowedUids: [],
  updatedBy: '',
  updatedAt: null,
};

function normalizeAccessConfig(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_CHEMISTRY_ACCESS };
  const allowedEmails = Array.isArray(raw.allowedEmails)
    ? [...new Set(raw.allowedEmails.map((e) => String(e || '').trim().toLowerCase()).filter(Boolean))]
    : [];
  const allowedUids = Array.isArray(raw.allowedUids)
    ? [...new Set(raw.allowedUids.map((u) => String(u || '').trim()).filter(Boolean))]
    : [];
  return {
    isPublic: Boolean(raw.isPublic),
    allowedEmails,
    allowedUids,
    updatedBy: String(raw.updatedBy || ''),
    updatedAt: raw.updatedAt || null,
  };
}

export function loadLocalChemistryAccess() {
  try {
    const raw = localStorage.getItem(LOCAL_ACCESS_KEY);
    if (!raw) return { ...DEFAULT_CHEMISTRY_ACCESS };
    return normalizeAccessConfig(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_CHEMISTRY_ACCESS };
  }
}

function saveLocalChemistryAccess(config) {
  try {
    localStorage.setItem(LOCAL_ACCESS_KEY, JSON.stringify(normalizeAccessConfig(config)));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Kiểm tra user hiện tại có quyền xem & mở Hóa đại cương không:
 * - Admin (duncar1804@gmail.com) LUÔN có quyền
 * - Nếu Admin bật chế độ công khai (isPublic = true) -> ai cũng xem được
 * - Nếu đang ẩn -> chỉ người có Gmail hoặc UID nằm trong danh sách được Admin cấp quyền mới xem được
 */
export function canAccessChemistry(user, accessConfig) {
  if (isAdminUser(user)) return true;
  const cfg = normalizeAccessConfig(accessConfig);
  if (cfg.isPublic) return true;
  if (!user) return false;

  const email = String(user.email || '').trim().toLowerCase();
  const uid = String(user.uid || '').trim();

  if (email && cfg.allowedEmails.includes(email)) return true;
  if (uid && cfg.allowedUids.includes(uid)) return true;
  return false;
}

/**
 * Lắng nghe cấu hình quyền truy cập Hóa đại cương theo thời gian thực từ Firestore
 */
export function subscribeChemistryAccess(onChange) {
  const localInitial = loadLocalChemistryAccess();
  onChange(localInitial);

  if (!isFirebaseConfigured || !db) {
    return () => {};
  }

  const ref = doc(db, ACCESS_COLLECTION, CHEMISTRY_DOC_ID);
  const unsub = onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const normalized = normalizeAccessConfig(snap.data());
        saveLocalChemistryAccess(normalized);
        onChange(normalized);
      } else {
        // Chưa có document trên Firestore -> mặc định TẠM ẨN (isPublic: false)
        const def = { ...DEFAULT_CHEMISTRY_ACCESS };
        saveLocalChemistryAccess(def);
        onChange(def);
      }
    },
    (err) => {
      console.warn('[chemistryAccessService] Firestore subscribe fallback:', err?.message || err);
    }
  );

  return unsub;
}

async function persistChemistryAccess(adminUser, nextConfig) {
  if (!isAdminUser(adminUser)) {
    throw new Error('Chỉ Admin mới có quyền thay đổi cài đặt truy cập Hóa đại cương.');
  }

  const normalized = normalizeAccessConfig({
    ...nextConfig,
    updatedBy: adminUser.email || adminUser.displayName || 'Admin',
  });

  saveLocalChemistryAccess(normalized);

  if (isFirebaseConfigured && db) {
    const ref = doc(db, ACCESS_COLLECTION, CHEMISTRY_DOC_ID);
    await setDoc(
      ref,
      {
        isPublic: normalized.isPublic,
        allowedEmails: normalized.allowedEmails,
        allowedUids: normalized.allowedUids,
        updatedBy: normalized.updatedBy,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  return normalized;
}

/**
 * Admin bật/tắt chia sẻ công khai Hóa đại cương
 */
export async function setChemistryPublicAccess(adminUser, currentConfig, isPublic) {
  return persistChemistryAccess(adminUser, {
    ...normalizeAccessConfig(currentConfig),
    isPublic: Boolean(isPublic),
  });
}

/**
 * Admin thêm người được cấp quyền truy cập (hỗ trợ nhập Gmail Google hoặc UID, có thể nhập nhiều cái cách nhau bởi dấu phẩy/xuống dòng)
 */
export async function addChemistryAllowedUsers(adminUser, currentConfig, rawInput) {
  const cfg = normalizeAccessConfig(currentConfig);
  const tokens = String(rawInput || '')
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    throw new Error('Vui lòng nhập Gmail hoặc UID của người muốn cấp quyền.');
  }

  const nextEmails = new Set(cfg.allowedEmails);
  const nextUids = new Set(cfg.allowedUids);

  for (const token of tokens) {
    if (token.includes('@')) {
      const email = token.toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error(`Email không hợp lệ: ${token}`);
      }
      nextEmails.add(email);
    } else {
      if (token.length < 4) {
        throw new Error(`UID không hợp lệ: ${token}`);
      }
      nextUids.add(token);
    }
  }

  return persistChemistryAccess(adminUser, {
    ...cfg,
    allowedEmails: [...nextEmails],
    allowedUids: [...nextUids],
  });
}

/**
 * Admin thu hồi quyền truy cập của 1 email hoặc UID
 */
export async function removeChemistryAllowedUser(adminUser, currentConfig, identifier) {
  const cfg = normalizeAccessConfig(currentConfig);
  const target = String(identifier || '').trim();
  const targetLower = target.toLowerCase();

  return persistChemistryAccess(adminUser, {
    ...cfg,
    allowedEmails: cfg.allowedEmails.filter((e) => e !== targetLower),
    allowedUids: cfg.allowedUids.filter((u) => u !== target),
  });
}
