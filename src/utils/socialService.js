import {
  collection,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  where,
  arrayUnion,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { isAdminUser } from './rankSystem';
import { analyzeMessageSafety, computeMuteDurationMs, formatMuteRemaining } from './aiModeration';

const LOCAL_WORLD_CHAT_KEY = 'odauhoccunggioi_world_chat_v1';
const LOCAL_FRIENDS_KEY = 'odauhoccunggioi_friendships_v1';
const LOCAL_DM_PREFIX = 'odauhoccunggioi_dm_thread_';
const LOCAL_CHAT_REPORTS_KEY = 'odauhoccunggioi_chat_reports_v1';
const SOCIAL_CHANNEL = 'odauhoccunggioi_social_sync_v1';

export const CHAT_REPORT_REASONS = [
  'Gạ gẫm / Quấy rối',
  'Chửi thề / Xúc phạm',
  'Spam / Quảng cáo / Lừa đảo',
  'Nội dung không phù hợp',
];

function broadcastSocial(type) {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(SOCIAL_CHANNEL);
      ch.postMessage({ type });
      ch.close();
    }
  } catch {
    // Ignore
  }
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, val, type) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
    if (type) broadcastSocial(type);
  } catch {
    // Ignore
  }
}

export function getPairId(uidA, uidB) {
  return [String(uidA || ''), String(uidB || '')].sort().join('__');
}

/**
 * Kiểm tra trạng thái cấm chat hiện tại của người dùng
 */
export function getUserMuteStatus(user) {
  if (!user || isAdminUser(user)) return { isMuted: false, remainingText: '', mutedUntil: 0 };
  const mutedUntil = Number(user.chatMutedUntil) || 0;
  if (mutedUntil > Date.now()) {
    return {
      isMuted: true,
      mutedUntil,
      remainingText: formatMuteRemaining(mutedUntil),
    };
  }
  return { isMuted: false, remainingText: '', mutedUntil: 0 };
}

/**
 * Áp dụng cấm chat (do AI tự động phát hiện hoặc Admin thực hiện)
 */
export async function applyChatMute(targetUid, { durationMs = 5 * 60 * 1000, unmute = false, reason = '', nextViolations = null } = {}) {
  if (!targetUid) return null;
  const mutedUntil = unmute ? 0 : Date.now() + durationMs;
  const patch = {
    chatMutedUntil: mutedUntil,
    chatMuteReason: unmute ? '' : reason,
    ...(nextViolations !== null ? { chatViolations: nextViolations } : {}),
  };

  // Cập nhật user cục bộ nếu trùng
  try {
    const rawUser = localStorage.getItem('odauhoccunggioi_user_v1');
    if (rawUser) {
      const parsed = JSON.parse(rawUser);
      if (parsed?.uid === targetUid) {
        localStorage.setItem('odauhoccunggioi_user_v1', JSON.stringify({ ...parsed, ...patch }));
      }
    }
    const rawLb = localStorage.getItem('odauhoccunggioi_leaderboard_v1');
    if (rawLb) {
      const lb = JSON.parse(rawLb);
      if (lb[targetUid]) {
        lb[targetUid] = { ...lb[targetUid], ...patch };
        localStorage.setItem('odauhoccunggioi_leaderboard_v1', JSON.stringify(lb));
      }
    }
  } catch {
    // Ignore
  }

  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, 'users', targetUid), patch);
    } catch {
      // Fallback local
    }
  }
  return patch;
}

// =========================================================
// 1. CHAT THẾ GIỚI (WORLD CHAT) + CHIA SẺ BÀI + AI KIỂM DUYỆT
// =========================================================

export function subscribeWorldChat(callback) {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'world_chat'), orderBy('createdAt', 'desc'), limit(80));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (Number(a.createdAt) || 0) - (Number(b.createdAt) || 0));
        callback(list);
      },
      () => {
        callback(readJson(LOCAL_WORLD_CHAT_KEY, []));
      }
    );
  }

  const emit = () => callback(readJson(LOCAL_WORLD_CHAT_KEY, []));
  emit();
  window.addEventListener('storage', emit);
  let ch = null;
  if (typeof BroadcastChannel !== 'undefined') {
    ch = new BroadcastChannel(SOCIAL_CHANNEL);
    ch.onmessage = (e) => {
      if (e.data?.type === 'WORLD_CHAT') emit();
    };
  }
  return () => {
    window.removeEventListener('storage', emit);
    if (ch) ch.close();
  };
}

export async function sendWorldChatMessage({ user, text, sharedExam = null }) {
  if (!user) return { ok: false, error: 'Vui lòng đăng nhập để tham gia Chat Thế Giới.' };

  const mute = getUserMuteStatus(user);
  if (mute.isMuted) {
    return {
      ok: false,
      error: `Bạn đang bị cấm chat (còn ${mute.remainingText}). Lý do: ${user.chatMuteReason || 'Vi phạm ngôn từ'}.`,
    };
  }

  const cleanText = String(text || '').trim().slice(0, 400);
  if (!cleanText && !sharedExam) return { ok: false, error: 'Vui lòng nhập nội dung tin nhắn.' };

  // AI Kiểm duyệt ngôn từ trước khi gửi (trừ Admin)
  if (!isAdminUser(user) && cleanText) {
    const check = analyzeMessageSafety(cleanText);
    if (!check.safe) {
      const nextViolations = (Number(user.chatViolations) || 0) + 1;
      const durMs = computeMuteDurationMs(nextViolations, check.severity);
      const patch = await applyChatMute(user.uid, {
        durationMs: durMs,
        reason: check.reason,
        nextViolations,
      });
      await submitChatReport({
        source: 'AI Tự động chặn (Chat Thế Giới)',
        reason: check.category === 'harassment' ? 'AI phát hiện gạ gẫm / quấy rối' : 'AI phát hiện chửi thề / tục tĩu',
        messageText: cleanText,
        accusedUid: user.uid,
        accusedName: user.displayName || 'Học viên',
        accusedEmail: user.email || '',
        reporterName: '🤖 AI Kiểm Duyệt',
        reporterUid: 'ai_moderator',
      });
      return {
        ok: false,
        muted: true,
        updatedUser: { ...user, ...patch },
        error: `${check.reason} (Cấm chat ${formatMuteRemaining(Date.now() + durMs)} — lần vi phạm #${nextViolations})`,
      };
    }
  }

  const id = `wc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const msg = {
    id,
    uid: user.uid,
    displayName: user.displayName || 'Học viên',
    customAvatar: user.customAvatar || '',
    avatarFrame: user.avatarFrame || 'classic',
    photoURL: user.photoURL || '',
    customTitle: user.customTitle || '',
    isAdmin: isAdminUser(user),
    text: cleanText,
    sharedExam: sharedExam || null,
    createdAt: Date.now(),
  };

  const prevLocal = readJson(LOCAL_WORLD_CHAT_KEY, []);
  writeJson(LOCAL_WORLD_CHAT_KEY, [...prevLocal, msg].slice(-80), 'WORLD_CHAT');

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'world_chat', id), msg);
    } catch {
      // Đã lưu cục bộ
    }
  }
  return { ok: true, message: msg };
}

export async function deleteWorldChatMessageAsAdmin(msgId) {
  if (!msgId) return;
  const prev = readJson(LOCAL_WORLD_CHAT_KEY, []);
  writeJson(LOCAL_WORLD_CHAT_KEY, prev.filter((m) => m.id !== msgId), 'WORLD_CHAT');
  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'world_chat', msgId));
    } catch {
      // Ignore
    }
  }
}

// =========================================================
// 2. KẾT BẠN (FRIENDSHIPS)
// =========================================================

export function subscribeFriendships(myUid, callback) {
  if (!myUid) {
    callback([]);
    return () => {};
  }

  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'friendships'), where('users', 'array-contains', myUid));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        callback(list);
      },
      () => {
        const local = readJson(LOCAL_FRIENDS_KEY, []);
        callback(local.filter((f) => Array.isArray(f.users) && f.users.includes(myUid)));
      }
    );
  }

  const emit = () => {
    const local = readJson(LOCAL_FRIENDS_KEY, []);
    callback(local.filter((f) => Array.isArray(f.users) && f.users.includes(myUid)));
  };
  emit();
  window.addEventListener('storage', emit);
  let ch = null;
  if (typeof BroadcastChannel !== 'undefined') {
    ch = new BroadcastChannel(SOCIAL_CHANNEL);
    ch.onmessage = (e) => {
      if (e.data?.type === 'FRIENDS') emit();
    };
  }
  return () => {
    window.removeEventListener('storage', emit);
    if (ch) ch.close();
  };
}

export async function sendFriendRequest(fromUser, toUser) {
  if (!fromUser?.uid || !toUser?.uid || fromUser.uid === toUser.uid) {
    return { ok: false, error: 'Không thể gửi lời mời kết bạn.' };
  }
  const id = getPairId(fromUser.uid, toUser.uid);
  const payload = {
    id,
    users: [fromUser.uid, toUser.uid],
    fromUid: fromUser.uid,
    toUid: toUser.uid,
    status: 'pending', // 'pending' | 'accepted'
    profiles: {
      [fromUser.uid]: {
        uid: fromUser.uid,
        displayName: fromUser.displayName || 'Học viên',
        customAvatar: fromUser.customAvatar || '',
        avatarFrame: fromUser.avatarFrame || 'classic',
        photoURL: fromUser.photoURL || '',
        customTitle: fromUser.customTitle || '',
      },
      [toUser.uid]: {
        uid: toUser.uid,
        displayName: toUser.displayName || 'Học viên',
        customAvatar: toUser.customAvatar || '',
        avatarFrame: toUser.avatarFrame || 'classic',
        photoURL: toUser.photoURL || '',
        customTitle: toUser.customTitle || '',
      },
    },
    createdAt: Date.now(),
  };

  const local = readJson(LOCAL_FRIENDS_KEY, []).filter((f) => f.id !== id);
  writeJson(LOCAL_FRIENDS_KEY, [payload, ...local], 'FRIENDS');

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'friendships', id), payload);
    } catch {
      // Fallback local
    }
  }
  return { ok: true, friendship: payload };
}

export async function acceptFriendRequest(friendshipId) {
  if (!friendshipId) return;
  const local = readJson(LOCAL_FRIENDS_KEY, []).map((f) =>
    f.id === friendshipId ? { ...f, status: 'accepted', acceptedAt: Date.now() } : f
  );
  writeJson(LOCAL_FRIENDS_KEY, local, 'FRIENDS');

  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, 'friendships', friendshipId), {
        status: 'accepted',
        acceptedAt: Date.now(),
      });
    } catch {
      // Fallback local
    }
  }
}

export async function removeFriendship(friendshipId) {
  if (!friendshipId) return;
  const local = readJson(LOCAL_FRIENDS_KEY, []).filter((f) => f.id !== friendshipId);
  writeJson(LOCAL_FRIENDS_KEY, local, 'FRIENDS');

  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'friendships', friendshipId));
    } catch {
      // Fallback local
    }
  }
}

// =========================================================
// 3. NHẮN TIN RIÊNG 1-1 GIỮA BẠN BÈ (DM)
// =========================================================

export function subscribeDirectMessages(uidA, uidB, callback) {
  if (!uidA || !uidB) {
    callback([]);
    return () => {};
  }
  const pairId = getPairId(uidA, uidB);
  const localKey = `${LOCAL_DM_PREFIX}${pairId}`;

  if (isFirebaseConfigured && db) {
    return onSnapshot(
      doc(db, 'dm_threads', pairId),
      (snap) => {
        const data = snap.exists() ? snap.data() : null;
        callback(Array.isArray(data?.messages) ? data.messages : []);
      },
      () => {
        callback(readJson(localKey, []));
      }
    );
  }

  const emit = () => callback(readJson(localKey, []));
  emit();
  window.addEventListener('storage', emit);
  let ch = null;
  if (typeof BroadcastChannel !== 'undefined') {
    ch = new BroadcastChannel(SOCIAL_CHANNEL);
    ch.onmessage = (e) => {
      if (e.data?.type === `DM_${pairId}`) emit();
    };
  }
  return () => {
    window.removeEventListener('storage', emit);
    if (ch) ch.close();
  };
}

export async function sendDirectMessage({ fromUser, toUser, text, sharedExam = null }) {
  if (!fromUser?.uid || !toUser?.uid) return { ok: false, error: 'Thiếu thông tin người nhận.' };

  const mute = getUserMuteStatus(fromUser);
  if (mute.isMuted) {
    return {
      ok: false,
      error: `Bạn đang bị cấm chat (còn ${mute.remainingText}).`,
    };
  }

  const cleanText = String(text || '').trim().slice(0, 400);
  if (!cleanText && !sharedExam) return { ok: false, error: 'Vui lòng nhập tin nhắn.' };

  // AI Kiểm duyệt trong tin nhắn riêng (chặn chửi thề & gạ gẫm)
  if (!isAdminUser(fromUser) && cleanText) {
    const check = analyzeMessageSafety(cleanText);
    if (!check.safe) {
      const nextViolations = (Number(fromUser.chatViolations) || 0) + 1;
      const durMs = computeMuteDurationMs(nextViolations, check.severity);
      const patch = await applyChatMute(fromUser.uid, {
        durationMs: durMs,
        reason: check.reason,
        nextViolations,
      });
      await submitChatReport({
        source: 'AI Tự động chặn (Nhắn tin riêng)',
        reason: check.category === 'harassment' ? 'AI phát hiện gạ gẫm / quấy rối' : 'AI phát hiện chửi thề / tục tĩu',
        messageText: cleanText,
        accusedUid: fromUser.uid,
        accusedName: fromUser.displayName || 'Học viên',
        accusedEmail: fromUser.email || '',
        reporterName: '🤖 AI Kiểm Duyệt',
        reporterUid: 'ai_moderator',
      });
      return {
        ok: false,
        muted: true,
        updatedUser: { ...fromUser, ...patch },
        error: `${check.reason} (Cấm chat ${formatMuteRemaining(Date.now() + durMs)})`,
      };
    }
  }

  const pairId = getPairId(fromUser.uid, toUser.uid);
  const localKey = `${LOCAL_DM_PREFIX}${pairId}`;
  const msg = {
    id: `dm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    uid: fromUser.uid,
    displayName: fromUser.displayName || 'Học viên',
    text: cleanText,
    sharedExam: sharedExam || null,
    createdAt: Date.now(),
  };

  const prev = readJson(localKey, []);
  writeJson(localKey, [...prev, msg].slice(-100), `DM_${pairId}`);

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(
        doc(db, 'dm_threads', pairId),
        {
          users: [fromUser.uid, toUser.uid],
          messages: arrayUnion(msg),
          updatedAt: Date.now(),
        },
        { merge: true }
      );
    } catch {
      // Fallback local
    }
  }
  return { ok: true, message: msg };
}

// =========================================================
// 4. BÁO CÁO VI PHẠM / GẠ GẪM GỬI VỀ ADMIN
// =========================================================

export async function submitChatReport({
  source = 'Chat Thế Giới',
  reason = 'Gạ gẫm / Quấy rối',
  detail = '',
  messageText = '',
  accusedUid = '',
  accusedName = '',
  accusedEmail = '',
  reporterUid = '',
  reporterName = 'Học viên',
}) {
  const id = `crep_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const payload = {
    id,
    source: String(source || '').slice(0, 60),
    reason: String(reason || '').slice(0, 80),
    detail: String(detail || '').trim().slice(0, 300),
    messageText: String(messageText || '').slice(0, 400),
    accusedUid: String(accusedUid || ''),
    accusedName: String(accusedName || 'Học viên').slice(0, 40),
    accusedEmail: String(accusedEmail || '').slice(0, 80),
    reporterUid: String(reporterUid || ''),
    reporterName: String(reporterName || 'Học viên').slice(0, 40),
    status: 'open', // 'open' | 'resolved'
    createdAt: Date.now(),
  };

  const prev = readJson(LOCAL_CHAT_REPORTS_KEY, []);
  writeJson(LOCAL_CHAT_REPORTS_KEY, [payload, ...prev].slice(0, 120), 'CHAT_REPORTS');

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'chat_reports', id), payload);
    } catch {
      // Fallback local
    }
  }
  return payload;
}

export function subscribeChatReportsForAdmin(callback) {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'chat_reports'), orderBy('createdAt', 'desc'), limit(150));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        callback(list);
      },
      () => {
        callback(readJson(LOCAL_CHAT_REPORTS_KEY, []));
      }
    );
  }
  const emit = () => callback(readJson(LOCAL_CHAT_REPORTS_KEY, []));
  emit();
  window.addEventListener('storage', emit);
  return () => window.removeEventListener('storage', emit);
}

export async function updateChatReportStatusAsAdmin(reportId, status = 'resolved') {
  if (!reportId) return;
  const list = readJson(LOCAL_CHAT_REPORTS_KEY, []).map((r) =>
    r.id === reportId ? { ...r, status } : r
  );
  writeJson(LOCAL_CHAT_REPORTS_KEY, list, 'CHAT_REPORTS');
  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, 'chat_reports', reportId), { status });
    } catch {
      // Ignore
    }
  }
}

export async function deleteChatReportAsAdmin(reportId) {
  if (!reportId) return;
  writeJson(
    LOCAL_CHAT_REPORTS_KEY,
    readJson(LOCAL_CHAT_REPORTS_KEY, []).filter((r) => r.id !== reportId),
    'CHAT_REPORTS'
  );
  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'chat_reports', reportId));
    } catch {
      // Ignore
    }
  }
}
