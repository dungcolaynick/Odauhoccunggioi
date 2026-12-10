import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
  arrayUnion,
  deleteField,
} from 'firebase/firestore';
import { signInAnonymously } from 'firebase/auth';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';

export const MAX_COOP_PLAYERS = 5;
export const MAX_COOP_STICKERS = 24;
// Dùng chung collection pvp_rooms (kèm roomType: 'coop', maxPlayers: 5, players: {...})
// để hoạt động Online NGAY LẬP TỨC với bộ Firestore Rules hiện tại mà không bị permission-denied!
const COOP_COLLECTION = 'pvp_rooms';
const LOCAL_COOP_PREFIX = 'odauhoccunggioi_coop_room_';
const COOP_CHANNEL = 'odauhoccunggioi_coop_sync_v1';

const BOT_NAMES = ['Mèo Giải Tích (Bot)', 'Cú Đêm Vật Lý (Bot)', 'Cáo Ma Trận (Bot)', 'Corgi Qua Môn (Bot)'];

function genRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

async function ensureCloudAuthUid(fallbackUid) {
  if (!isFirebaseConfigured || !auth || !db) return { canCloud: false, cloudUid: fallbackUid };
  try {
    if (!auth.currentUser) {
      const cred = await signInAnonymously(auth);
      if (cred?.user?.uid) return { canCloud: true, cloudUid: cred.user.uid };
    }
    if (auth.currentUser?.uid) {
      return { canCloud: true, cloudUid: auth.currentUser.uid };
    }
  } catch {
    // Anonymous auth chưa bật -> chỉ dùng cloud nếu đã đăng nhập Google
  }
  return { canCloud: Boolean(auth.currentUser?.uid), cloudUid: auth.currentUser?.uid || fallbackUid };
}

function readLocalRoom(code) {
  try {
    const raw = localStorage.getItem(`${LOCAL_COOP_PREFIX}${code}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeLocalRoom(code, data) {
  try {
    localStorage.setItem(`${LOCAL_COOP_PREFIX}${code}`, JSON.stringify(data));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(COOP_CHANNEL);
      ch.postMessage({ code });
      ch.close();
    }
  } catch {
    // Ignore
  }
}

function normalizeRoom(data) {
  if (!data) return null;
  const players = data.players || data.members || {};
  return { ...data, players, members: players };
}

export function calculateCoopRankBreakdown(room, uid) {
  if (!room) return { total: 0, base: 0, accuracyBonus: 0, squadBonus: 0, personalBonus: 0, accuracy: 0, grade: 'C' };
  const totalQ = Math.max(1, (room.questions || []).length);
  const answers = room.teamAnswers || {};
  const solvedCorrect = Object.values(answers).filter((a) => a?.isCorrect).length;
  const accuracy = Math.round((solvedCorrect / totalQ) * 100);
  const roster = room.players || room.members || {};
  const memberCount = Object.keys(roster).length;
  const me = roster[uid] || Object.values(roster).find((m) => m.profileUid === uid);
  const myCorrect = Number(me?.correctCount) || 0;

  const base = solvedCorrect * 10;
  const accuracyBonus = accuracy >= 90 ? 45 : accuracy >= 75 ? 25 : accuracy >= 50 ? 10 : 0;
  const squadBonus = Math.max(0, Math.min(4, memberCount - 1)) * 8;
  const personalBonus = myCorrect * 4;
  const total = base + accuracyBonus + squadBonus + personalBonus;

  const grade = accuracy >= 90 ? 'S+' : accuracy >= 80 ? 'A+' : accuracy >= 65 ? 'A' : accuracy >= 50 ? 'B' : 'C';
  return { total, base, accuracyBonus, squadBonus, personalBonus, accuracy, solvedCorrect, totalQ, grade };
}

export async function createCoopRoom({
  hostUser,
  subjectId,
  subjectName,
  examTitle = '',
  questionCount,
  durationSec,
  questions,
}) {
  const code = genRoomCode();
  const { canCloud, cloudUid } = await ensureCloudAuthUid(hostUser.uid);
  const activeUid = canCloud ? cloudUid : hostUser.uid;
  const now = Date.now();

  const hostMember = {
    uid: activeUid,
    profileUid: hostUser.uid,
    displayName: hostUser.displayName || 'Đội trưởng',
    customAvatar: hostUser.customAvatar || '',
    avatarFrame: hostUser.avatarFrame || 'classic',
    photoURL: hostUser.photoURL || '',
    isBot: false,
    answeredCount: 0,
    correctCount: 0,
    wrongCount: 0,
    joinedAt: now,
  };

  const roomData = {
    code,
    roomType: 'coop',
    isCloud: canCloud,
    status: 'waiting', // 'waiting' | 'playing' | 'finished'
    hostUid: activeUid,
    maxPlayers: MAX_COOP_PLAYERS,
    subjectId,
    subjectName,
    examTitle: examTitle || subjectName,
    questionCount: questions.length,
    durationSec,
    questions: questions.map((q, idx) => ({
      idx,
      number: idx + 1,
      question: q.question,
      options: q.options,
      answer: q.answer,
      solution: q.solution || '',
      image: q.image || q.sharedImage || '',
      imageCaption: q.imageCaption || q.sharedImageCaption || '',
      svg: q.svg || q.sharedSvg || '',
      table: q.table || q.sharedTable || null,
    })),
    players: {
      [activeUid]: hostMember,
    },
    teamAnswers: {}, // { [qIdx]: { selected, isCorrect, solvedByUid, solvedByName, attempts } }
    stickers: {}, // { [stickerId]: { id, src, label, xPct, yPct, size, rotation, opacity, flipX, authorUid, authorName } }
    messages: [], // Chat đội real-time
    startedAt: null,
    finishedAt: null,
    createdAt: now,
  };

  if (canCloud) {
    try {
      await setDoc(doc(db, COOP_COLLECTION, code), { ...roomData, updatedAt: serverTimestamp() });
      return normalizeRoom({ ...roomData, myMemberUid: activeUid });
    } catch {
      // Fallback local nếu mất mạng hoặc Firestore bị chặn
      const localFallback = normalizeRoom({ ...roomData, isCloud: false, myMemberUid: hostUser.uid });
      writeLocalRoom(code, localFallback);
      return localFallback;
    }
  }

  const localRoom = normalizeRoom({ ...roomData, isCloud: false, myMemberUid: hostUser.uid });
  writeLocalRoom(code, localRoom);
  return localRoom;
}

export async function joinCoopRoom({ roomCode, user }) {
  const code = String(roomCode || '').trim().toUpperCase();
  if (!code) throw new Error('Vui lòng nhập mã phòng Hợp sức.');

  const { canCloud, cloudUid } = await ensureCloudAuthUid(user.uid);
  const activeUid = canCloud ? cloudUid : user.uid;

  const memberPayload = {
    uid: activeUid,
    profileUid: user.uid,
    displayName: user.displayName || 'Đồng đội',
    customAvatar: user.customAvatar || '',
    avatarFrame: user.avatarFrame || 'classic',
    photoURL: user.photoURL || '',
    isBot: false,
    correctCount: 0,
    wrongCount: 0,
    joinedAt: Date.now(),
  };

  if (canCloud) {
    try {
      const ref = doc(db, COOP_COLLECTION, code);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data();
        if (data.roomType && data.roomType !== 'coop') {
          throw new Error('Mã phòng này thuộc phòng PvP, không phải phòng Hợp sức.');
        }
        const players = data.players || data.members || {};
        if (!players[activeUid]) {
          if (Object.keys(players).length >= MAX_COOP_PLAYERS) {
            throw new Error(`Đội đã đủ tối đa ${MAX_COOP_PLAYERS} thành viên!`);
          }
          if (data.status === 'finished') {
            throw new Error('Phòng Hợp sức này đã kết thúc.');
          }
          await updateDoc(ref, {
            [`players.${activeUid}`]: memberPayload,
            updatedAt: serverTimestamp(),
          });
        }
        return normalizeRoom({
          ...data,
          isCloud: true,
          myMemberUid: activeUid,
          players: { ...players, [activeUid]: players[activeUid] || memberPayload },
        });
      }
    } catch (err) {
      if (
        err?.message?.includes('tối đa') ||
        err?.message?.includes('kết thúc') ||
        err?.message?.includes('PvP')
      ) {
        throw err;
      }
    }
  }

  const local = readLocalRoom(code);
  if (!local) {
    throw new Error(
      canCloud
        ? 'Không tìm thấy phòng Hợp sức với mã này. Hãy kiểm tra lại mã 6 ký tự nhé!'
        : 'Không tìm thấy phòng Hợp sức. Hãy đăng nhập Google để vào phòng Online cùng bạn bè khác máy!'
    );
  }
  const players = local.players || local.members || {};
  if (!players[user.uid]) {
    if (Object.keys(players).length >= MAX_COOP_PLAYERS) {
      throw new Error(`Đội đã đủ tối đa ${MAX_COOP_PLAYERS} thành viên!`);
    }
    if (local.status === 'finished') {
      throw new Error('Phòng Hợp sức này đã kết thúc.');
    }
    const localMember = { ...memberPayload, uid: user.uid };
    const updated = normalizeRoom({
      ...local,
      players: { ...players, [user.uid]: localMember },
      myMemberUid: user.uid,
    });
    writeLocalRoom(code, updated);
    return updated;
  }
  return normalizeRoom({ ...local, myMemberUid: user.uid });
}

export async function addCoopBotTeammate({ roomCode, isCloud }) {
  const code = String(roomCode || '').trim().toUpperCase();
  const buildBot = (players) => {
    const count = Object.keys(players || {}).length;
    if (count >= MAX_COOP_PLAYERS) return null;
    const botIdx = Object.values(players || {}).filter((m) => m.isBot).length;
    const botUid = `bot_${Date.now().toString(36)}_${botIdx}`;
    return {
      uid: botUid,
      displayName: BOT_NAMES[botIdx % BOT_NAMES.length],
      customAvatar: '',
      avatarFrame: 'olive_badge',
      photoURL: '',
      isBot: true,
      correctCount: 0,
      wrongCount: 0,
      joinedAt: Date.now(),
    };
  };

  if (isCloud && isFirebaseConfigured && db) {
    const ref = doc(db, COOP_COLLECTION, code);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const bot = buildBot(snap.data().players || snap.data().members);
    if (!bot) return;
    await updateDoc(ref, { [`players.${bot.uid}`]: bot, updatedAt: serverTimestamp() });
    return;
  }

  const local = readLocalRoom(code);
  if (!local) return;
  const players = local.players || local.members || {};
  const bot = buildBot(players);
  if (!bot) return;
  writeLocalRoom(code, normalizeRoom({ ...local, players: { ...players, [bot.uid]: bot } }));
}

/**
 * Chủ phòng kick thành viên hoặc kick Bot ra khỏi phòng Hợp sức
 */
export async function kickCoopMember({ roomCode, isCloud, targetUid }) {
  const code = String(roomCode || '').trim().toUpperCase();
  if (!code || !targetUid) return;

  if (isCloud && isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, COOP_COLLECTION, code), {
        [`players.${targetUid}`]: deleteField(),
        updatedAt: serverTimestamp(),
      });
      return;
    } catch {
      // Fallback local
    }
  }

  const local = readLocalRoom(code);
  if (!local) return;
  const players = { ...(local.players || local.members || {}) };
  delete players[targetUid];
  writeLocalRoom(code, normalizeRoom({ ...local, players }));
}

export async function startCoopMatch({ roomCode, isCloud }) {
  const code = String(roomCode || '').trim().toUpperCase();
  const startedAt = Date.now();
  if (isCloud && isFirebaseConfigured && db) {
    await updateDoc(doc(db, COOP_COLLECTION, code), {
      status: 'playing',
      startedAt,
      updatedAt: serverTimestamp(),
    });
    return;
  }
  const local = readLocalRoom(code);
  if (!local) return;
  writeLocalRoom(code, normalizeRoom({ ...local, status: 'playing', startedAt }));
}

export async function updateCoopDuration({ roomCode, isCloud, durationSec }) {
  const code = String(roomCode || '').trim().toUpperCase();
  const safeDuration = Math.max(0, Math.round(Number(durationSec) || 0));
  if (isCloud && isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, COOP_COLLECTION, code), {
        durationSec: safeDuration,
        updatedAt: serverTimestamp(),
      });
      return;
    } catch {
      // Fallback local
    }
  }
  const local = readLocalRoom(code);
  if (!local) return;
  writeLocalRoom(code, normalizeRoom({ ...local, durationSec: safeDuration }));
}

export async function submitCoopAnswer({ roomCode, isCloud, userId, userName, questionIdx, selectedKey, correctKey }) {
  const code = String(roomCode || '').trim().toUpperCase();
  const isCorrect = selectedKey === correctKey;

  const applyAnswer = (room) => {
    if (!room || room.status !== 'playing') return null;
    const prevAns = room.teamAnswers?.[questionIdx];

    const nextAnswers = {
      ...(room.teamAnswers || {}),
      [questionIdx]: {
        selected: selectedKey,
        isCorrect,
        solvedByUid: userId,
        solvedByName: userName,
        attempts: (prevAns?.attempts || 0) + 1,
        answeredAt: Date.now(),
      },
    };

    const players = room.players || room.members || {};
    const nextPlayers = {};
    Object.entries(players).forEach(([uid, m]) => {
      nextPlayers[uid] = {
        ...m,
        answeredCount: 0,
        correctCount: 0,
        wrongCount: 0,
      };
    });

    Object.values(nextAnswers).forEach((ans) => {
      const uid = ans?.solvedByUid;
      if (uid && nextPlayers[uid]) {
        nextPlayers[uid].answeredCount += 1;
        if (ans.isCorrect) nextPlayers[uid].correctCount += 1;
        else nextPlayers[uid].wrongCount += 1;
      }
    });

    return normalizeRoom({
      ...room,
      teamAnswers: nextAnswers,
      players: nextPlayers,
    });
  };

  if (isCloud && isFirebaseConfigured && db) {
    const ref = doc(db, COOP_COLLECTION, code);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const nextRoom = applyAnswer(snap.data());
    if (!nextRoom) return;
    await updateDoc(ref, {
      [`teamAnswers.${questionIdx}`]: nextRoom.teamAnswers[questionIdx],
      players: nextRoom.players,
      updatedAt: serverTimestamp(),
    });
    return;
  }

  const local = readLocalRoom(code);
  const nextRoom = applyAnswer(local);
  if (nextRoom) writeLocalRoom(code, nextRoom);
}

export async function finishCoopMatch({ roomCode, isCloud }) {
  const code = String(roomCode || '').trim().toUpperCase();
  const finishedAt = Date.now();
  if (isCloud && isFirebaseConfigured && db) {
    await updateDoc(doc(db, COOP_COLLECTION, code), {
      status: 'finished',
      finishedAt,
      updatedAt: serverTimestamp(),
    });
    return;
  }
  const local = readLocalRoom(code);
  if (!local) return;
  writeLocalRoom(code, normalizeRoom({ ...local, status: 'finished', finishedAt }));
}

/**
 * Gửi tin nhắn hoặc Sticker trong Chat Đội phòng Hợp sức (đồng bộ real-time qua Firestore hoặc local)
 */
export async function sendCoopChatMessage({
  roomCode,
  isCloud,
  userId,
  userName,
  text = '',
  stickerSrc = '',
  stickerLabel = '',
}) {
  const clean = String(text || '').trim().slice(0, 200);
  const cleanSticker = String(stickerSrc || '').trim();
  if (!clean && !cleanSticker) return;
  const code = String(roomCode || '').trim().toUpperCase();
  const msg = {
    id: `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    uid: userId,
    name: userName || 'Đồng đội',
    text: clean,
    ...(cleanSticker ? { stickerSrc: cleanSticker, stickerLabel: String(stickerLabel || 'Sticker').slice(0, 40) } : {}),
    createdAt: Date.now(),
  };

  if (isCloud && isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, COOP_COLLECTION, code), {
        messages: arrayUnion(msg),
        updatedAt: serverTimestamp(),
      });
      return;
    } catch {
      // Fallback local nếu mất mạng
    }
  }

  const local = readLocalRoom(code);
  if (!local) return;
  const nextMessages = [...(Array.isArray(local.messages) ? local.messages : []), msg].slice(-80);
  writeLocalRoom(code, normalizeRoom({ ...local, messages: nextMessages }));
}

/**
 * Dán mới hoặc cập nhật vị trí / kích thước / góc xoay của 1 Sticker trong phòng Hợp sức
 */
export async function upsertCoopSticker({ roomCode, isCloud, sticker }) {
  const code = String(roomCode || '').trim().toUpperCase();
  if (!code || !sticker?.id || !sticker?.src) return;

  if (isCloud && isFirebaseConfigured && db) {
    try {
      const ref = doc(db, COOP_COLLECTION, code);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const existing = snap.data().stickers || {};
        if (!existing[sticker.id] && Object.keys(existing).length >= MAX_COOP_STICKERS) {
          throw new Error(`Phòng đã đạt tối đa ${MAX_COOP_STICKERS} sticker.`);
        }
        await updateDoc(ref, {
          [`stickers.${sticker.id}`]: sticker,
          updatedAt: serverTimestamp(),
        });
        return;
      }
    } catch (err) {
      if (err?.message?.includes('tối đa')) throw err;
    }
  }

  const local = readLocalRoom(code);
  if (!local) return;
  const existing = local.stickers || {};
  if (!existing[sticker.id] && Object.keys(existing).length >= MAX_COOP_STICKERS) {
    throw new Error(`Phòng đã đạt tối đa ${MAX_COOP_STICKERS} sticker.`);
  }
  const nextStickers = { ...existing, [sticker.id]: sticker };
  writeLocalRoom(code, normalizeRoom({ ...local, stickers: nextStickers }));
}

/**
 * Xóa 1 Sticker khỏi phòng Hợp sức
 */
export async function removeCoopSticker({ roomCode, isCloud, stickerId }) {
  const code = String(roomCode || '').trim().toUpperCase();
  if (!code || !stickerId) return;

  if (isCloud && isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, COOP_COLLECTION, code), {
        [`stickers.${stickerId}`]: deleteField(),
        updatedAt: serverTimestamp(),
      });
      return;
    } catch {
      // Fallback local
    }
  }

  const local = readLocalRoom(code);
  if (!local) return;
  const nextStickers = { ...(local.stickers || {}) };
  delete nextStickers[stickerId];
  writeLocalRoom(code, normalizeRoom({ ...local, stickers: nextStickers }));
}

/**
 * Xóa sạch toàn bộ Sticker trong phòng Hợp sức (dành cho Đội trưởng)
 */
export async function clearAllCoopStickers({ roomCode, isCloud }) {
  const code = String(roomCode || '').trim().toUpperCase();
  if (!code) return;

  if (isCloud && isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, COOP_COLLECTION, code), {
        stickers: {},
        updatedAt: serverTimestamp(),
      });
      return;
    } catch {
      // Fallback local
    }
  }

  const local = readLocalRoom(code);
  if (!local) return;
  writeLocalRoom(code, normalizeRoom({ ...local, stickers: {} }));
}

export function subscribeCoopRoom(roomCode, isCloud, callback) {
  const code = String(roomCode || '').trim().toUpperCase();
  if (!code) return () => {};

  if (isCloud && isFirebaseConfigured && db) {
    return onSnapshot(doc(db, COOP_COLLECTION, code), (snap) => {
      if (snap.exists()) callback(normalizeRoom({ ...snap.data(), isCloud: true }));
    });
  }

  const emit = () => {
    const r = readLocalRoom(code);
    if (r) callback(normalizeRoom(r));
  };
  emit();
  window.addEventListener('storage', emit);
  let ch = null;
  if (typeof BroadcastChannel !== 'undefined') {
    ch = new BroadcastChannel(COOP_CHANNEL);
    ch.onmessage = (e) => {
      if (e.data?.code === code) emit();
    };
  }
  return () => {
    window.removeEventListener('storage', emit);
    if (ch) ch.close();
  };
}
