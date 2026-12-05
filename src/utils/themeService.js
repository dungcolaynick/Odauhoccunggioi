import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { isAdminUser } from './rankSystem';
import { PRESET_THEMES, mergeThemeWithBase } from '../themes/themeTemplates';

const THEME_COLLECTION = 'site_themes';
const THEME_DOC_ID = 'active_config';
const LOCAL_THEME_CACHE_KEY = 'odauhoccunggioi_site_theme_v2';
const LOCAL_PREVIEW_KEY = 'odauhoccunggioi_admin_theme_preview_v1';

export const DEFAULT_SITE_THEME_STATE = {
  activeEventId: 'valentine',
  customThemes: {}, // { [eventId]: partialOrFullThemeObject }
  updatedBy: '',
  updatedAt: null,
};

function sanitizeThemeState(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SITE_THEME_STATE };
  const activeEventId = typeof raw.activeEventId === 'string' && raw.activeEventId.trim()
    ? raw.activeEventId.trim()
    : 'valentine';
  const customThemes = raw.customThemes && typeof raw.customThemes === 'object' ? raw.customThemes : {};
  return {
    activeEventId,
    customThemes,
    updatedBy: String(raw.updatedBy || ''),
    updatedAt: raw.updatedAt || null,
  };
}

export function loadLocalThemeState() {
  try {
    const raw = localStorage.getItem(LOCAL_THEME_CACHE_KEY);
    if (!raw) return { ...DEFAULT_SITE_THEME_STATE };
    return sanitizeThemeState(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SITE_THEME_STATE };
  }
}

function saveLocalThemeState(state) {
  try {
    localStorage.setItem(LOCAL_THEME_CACHE_KEY, JSON.stringify(sanitizeThemeState(state)));
  } catch {
    // ignore quota error
  }
}

export function loadLocalThemePreview() {
  try {
    const raw = localStorage.getItem(LOCAL_PREVIEW_KEY);
    if (!raw) return null;
    return sanitizeThemeState(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveLocalThemePreview(stateOrNull) {
  try {
    if (!stateOrNull) {
      localStorage.removeItem(LOCAL_PREVIEW_KEY);
    } else {
      localStorage.setItem(LOCAL_PREVIEW_KEY, JSON.stringify(sanitizeThemeState(stateOrNull)));
    }
  } catch {
    // ignore
  }
}

/**
 * Lấy danh sách tất cả các sự kiện/template hiện có (gồm Preset có sẵn + Custom do Admin tạo thêm)
 */
export function listAllEventThemes(themeState) {
  const state = sanitizeThemeState(themeState);
  const allIds = new Set([
    ...Object.keys(PRESET_THEMES),
    ...Object.keys(state.customThemes || {}),
  ]);

  const result = {};
  for (const id of allIds) {
    const custom = state.customThemes?.[id];
    const baseKey = custom?.basePresetId && PRESET_THEMES[custom.basePresetId]
      ? custom.basePresetId
      : PRESET_THEMES[id]
        ? id
        : 'noel';
    result[id] = mergeThemeWithBase(PRESET_THEMES[baseKey], { ...(custom || {}), id });
  }
  return result;
}

/**
 * Trả về theme hoàn chỉnh đang active
 */
export function resolveActiveTheme(themeState) {
  const state = sanitizeThemeState(themeState);
  const allThemes = listAllEventThemes(state);
  return allThemes[state.activeEventId] || allThemes.noel || PRESET_THEMES.noel;
}

/**
 * Lắng nghe cấu hình giao diện theo thời gian thực từ Firestore
 */
export function subscribeSiteTheme(onChange) {
  const initial = loadLocalThemeState();
  onChange(initial);

  if (!isFirebaseConfigured || !db) {
    return () => {};
  }

  const ref = doc(db, THEME_COLLECTION, THEME_DOC_ID);
  const unsub = onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        const next = sanitizeThemeState(snap.data());
        saveLocalThemeState(next);
        onChange(next);
      } else {
        const def = { ...DEFAULT_SITE_THEME_STATE };
        saveLocalThemeState(def);
        onChange(def);
      }
    },
    (err) => {
      console.warn('[themeService] Firestore subscribe fallback:', err?.message || err);
    }
  );

  return unsub;
}

/**
 * Lưu & xuất bản cấu hình giao diện toàn trang lên Firestore (chỉ Admin)
 */
export async function saveSiteThemeAsAdmin(adminUser, nextState) {
  if (!isAdminUser(adminUser)) {
    throw new Error('Chỉ Admin mới có quyền thay đổi giao diện & sự kiện của trang web.');
  }

  const clean = sanitizeThemeState({
    ...nextState,
    updatedBy: adminUser.email || adminUser.displayName || 'Admin',
  });

  // Kiểm tra kích thước payload trước khi đẩy lên Firestore (giới hạn tài liệu 1MB)
  const payloadBytes = new Blob([JSON.stringify(clean)]).size;
  if (payloadBytes > 880 * 1024) {
    throw new Error(
      `Tổng dung lượng ảnh nhúng đang là ${Math.round(payloadBytes / 1024)}KB (gần chạm giới hạn 1MB của Firestore). Hãy nén bớt ảnh hoặc dùng đường dẫn /images/... / link ảnh https:// nhé!`
    );
  }

  saveLocalThemeState(clean);

  if (isFirebaseConfigured && db) {
    const ref = doc(db, THEME_COLLECTION, THEME_DOC_ID);
    await setDoc(
      ref,
      {
        activeEventId: clean.activeEventId,
        customThemes: clean.customThemes,
        updatedBy: clean.updatedBy,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  return clean;
}

/**
 * Nén ảnh upload trong Theme Studio giữ nền trong suốt (PNG/WebP), gọn nhẹ để đồng bộ tức thì
 */
export function compressThemeAssetFile(file, { maxWidth = 960, maxHeight = 960, maxDataUrlLength = 210000 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Chưa chọn tệp ảnh.'));
      return;
    }

    const isGif = file.type === 'image/gif' || /\.gif$/i.test(file.name || '');
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được tệp ảnh.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (isGif) {
        if (dataUrl.length > maxDataUrlLength) {
          reject(new Error('Ảnh GIF quá nặng (>150KB). Vui lòng dùng GIF nhẹ hơn hoặc dán link ảnh!'));
          return;
        }
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Định dạng ảnh không hợp lệ.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        // Thử WebP giữ trong suốt với nhiều mức chất lượng cho đến khi vừa dung lượng
        for (const quality of [0.86, 0.72, 0.56]) {
          const webp = canvas.toDataURL('image/webp', quality);
          if (webp.startsWith('data:image/webp') && webp.length <= maxDataUrlLength) {
            resolve(webp);
            return;
          }
        }

        // Fallback PNG nén lại 60% kích thước nếu cần
        const smallCanvas = document.createElement('canvas');
        smallCanvas.width = Math.max(1, Math.round(targetW * 0.6));
        smallCanvas.height = Math.max(1, Math.round(targetH * 0.6));
        const sctx = smallCanvas.getContext('2d');
        sctx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
        const compressed = smallCanvas.toDataURL('image/webp', 0.65);
        if (compressed.length <= maxDataUrlLength) {
          resolve(compressed);
          return;
        }
        const pngFallback = smallCanvas.toDataURL('image/png');
        resolve(pngFallback);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
