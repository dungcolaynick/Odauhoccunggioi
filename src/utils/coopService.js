import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';

export const MAX_COOP_PLAYERS = 5;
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

export function calculateCoopRankBreakdown(room, uid) {
  if (!room) return { total: 0, base: 0, accuracyBonus: 0, squadBonus: 0, personalBonus: 0, accuracy: 0, grade: 'C' };
  const totalQ = Math.max(1, (room.questions || []).length);
  const answers = room.teamAnswers || {};
  const solvedCorrect = Object.values(answers).filter((a) => a?.isCorrect).length;
  const accuracy = Math.round((solvedCorrect / totalQ) * 100);
  const memberCount = Object.keys(room.members || {}).length;
  const me = room.members?.[uid];
  const myCorrect = Number(me?.correctCount) || 0;

  const base = solvedCorrect * 10;
  const accuracyBonus = accuracy >= 90 ? 45 : accuracy >= 75 ? 25 : accuracy >= 50 ? 10 : 0;
  const squadBonus = Math.max(0, Math.min(4, memberCount - 1)) * 8;
  const personalBonus = myCorrect * 4;
  const total = base + accuracyBonus + squadBonus + personalBonus;

  const grade = accuracy >= 90 ? 'S+' : accuracy >= 80 ? 'A+' : accuracy >= 65 ? 'A' : accuracy >= 50 ? 'B' : 'C';
  return { total, base, accuracyBonus, squadBonus, personalBonus, accuracy, solvedCorrect, totalQ, grade };
}

export async function createCoopRoom({ hostUser, subjectId, subjectName, questionCount, durationSec, questions }) {
  const code = genRoomCode();
  const isCloud = Boolean(isFirebaseConfigured && db && hostUser?.isGoogle);
  const now = Date.now();

  const roomData = {
    code,
    isCloud,
    status: 'waiting', // 'waiting' | 'playing' | 'finished'
    hostUid: hostUser.uid,
    subjectId,
    subjectName,
    questionCount: questions.length,
    durationSec,
    questions: questions.map((q, idx) => ({
      idx,
      number: idx + 1,
      question: q.question,
      options: q.options,
      answer: q.answer,
      image: q.image || '',
      svg: q.svg || '',
    })),
    members: {
      [hostUser.uid]: {
        uid: hostUser.uid,
        displayName: hostUser.displayName || 'Đội trưởng',
        customAvatar: hostUser.customAvatar || '',
        avatarFrame: hostUser.avatarFrame || 'classic',
        photoURL: hostUser.photoURL || '',
        isBot: false,
        correctCount: 0,
        wrongCount: 0,
        joinedAt: now,
      },
    },
    teamAnswers: {}, // { [qIdx]: { selected, isCorrect, solvedByUid, solvedByName, attempts } }
    startedAt: null,
    finishedAt: null,
    createdAt: now,
  };

  if (isCloud) {
    try {
      await setDoc(doc(db, 'coop_rooms', code), { ...roomData, updatedAt: serverTimestamp() });
      return roomData;
    } catch {
      // Fallback local nếu Firestore rules chưa bật coop_rooms
      const localFallback = { ...roomData, isCloud: false };
      writeLocalRoom(code, localFallback);
      return localFallback;
    }
  }

  writeLocalRoom(code, roomData);
  return roomData;
}

export async function joinCoopRoom({ roomCode, user }) {
  const code = String(roomCode || '').trim().toUpperCase();
  if (!code) throw new Error('Vui lòng nhập mã phòng Hợp sức.');

  const memberPayload = {
    uid: user.uid,
    displayName: user.displayName || 'Đồng đội',
    customAvatar: user.customAvatar || '',
    avatarFrame: user.avatarFrame || 'classic',
    photoURL: user.photoURL || '',
    isBot: false,
    correctCount: 0,
    wrongCount: 0,
    joinedAt: Date.now(),
  };

  if (isFirebaseConfigured && db && user?.isGoogle) {
    try {
      const ref = doc(db, 'coop_rooms', code);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        const data = snap.data();
        const members = data.members || {};
        if (!members[user.uid]) {
          if (Object.keys(members).length >= MAX_COOP_PLAYERS) {
            throw new Error(`Đội đã đủ tối đa ${MAX_COOP_PLAYERS} thành viên!`);
          }
          if (data.status === 'finished') {
            throw new Error('Phòng Hợp sức này đã kết thúc.');
          }
          await updateDoc(ref, {
            [`members.${user.uid}`]: memberPayload,
            updatedAt: serverTimestamp(),
          });
        }
        return { ...data, isCloud: true, members: { ...members, [user.uid]: members[user.uid] || memberPayload } };
      }
    } catch (err) {
      if (err?.message?.includes('tối đa') || err?.message?.includes('kết thúc')) throw err;
    }
  }

  const local = readLocalRoom(code);
  if (!local) throw new Error('Không tìm thấy phòng Hợp sức với mã này.');
  const members = local.members || {};
  if (!members[user.uid]) {
    if (Object.keys(members).length >= MAX_COOP_PLAYERS) {
      throw new Error(`Đội đã đủ tối đa ${MAX_COOP_PLAYERS} thành viên!`);
    }
    if (local.status === 'finished') {
      throw new Error('Phòng Hợp sức này đã kết thúc.');
    }
    const updated = { ...local, members: { ...members, [user.uid]: memberPayload } };
    writeLocalRoom(code, updated);
    return updated;
  }
  return local;
}

export async function addCoopBotTeammate({ roomCode, isCloud }) {
  const code = String(roomCode || '').trim().toUpperCase();
  const buildBot = (members) => {
    const count = Object.keys(members || {}).length;
    if (count >= MAX_COOP_PLAYERS) return null;
    const botIdx = Object.values(members || {}).filter((m) => m.isBot).length;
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
    const ref = doc(db, 'coop_rooms', code);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const bot = buildBot(snap.data().members);
    if (!bot) return;
    await updateDoc(ref, { [`members.${bot.uid}`]: bot, updatedAt: serverTimestamp() });
    return;
  }

  const local = readLocalRoom(code);
  if (!local) return;
  const bot = buildBot(local.members);
  if (!bot) return;
  writeLocalRoom(code, { ...local, members: { ...local.members, [bot.uid]: bot } });
}

export async function startCoopMatch({ roomCode, isCloud }) {
  const code = String(roomCode || '').trim().toUpperCase();
  const startedAt = Date.now();
  if (isCloud && isFirebaseConfigured && db) {
    await updateDoc(doc(db, 'coop_rooms', code), {
      status: 'playing',
      startedAt,
      updatedAt: serverTimestamp(),
    });
    return;
  }
  const local = readLocalRoom(code);
  if (!local) return;
  writeLocalRoom(code, { ...local, status: 'playing', startedAt });
}

export async function submitCoopAnswer({ roomCode, isCloud, userId, userName, questionIdx, selectedKey, correctKey }) {
  const code = String(roomCode || '').trim().toUpperCase();
  const isCorrect = selectedKey === correctKey;

  const applyAnswer = (room) => {
    if (!room || room.status !== 'playing') return null;
    const prevAns = room.teamAnswers?.[questionIdx];
    // Nếu câu này đội đã giải đúng rồi thì không ghi đè
    if (prevAns?.isCorrect) return null;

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

    const member = room.members?.[userId];
    const nextMembers = { ...(room.members || {}) };
    if (member) {
      nextMembers[userId] = {
        ...member,
        correctCount: (member.correctCount || 0) + (isCorrect ? 1 : 0),
        wrongCount: (member.wrongCount || 0) + (isCorrect ? 0 : 1),
      };
    }

    const totalQ = (room.questions || []).length;
    const allSolved = totalQ > 0 && Object.values(nextAnswers).filter((a) => a?.isCorrect).length >= totalQ;

    return {
      ...room,
      teamAnswers: nextAnswers,
      members: nextMembers,
      status: allSolved ? 'finished' : room.status,
      finishedAt: allSolved ? Date.now() : room.finishedAt,
    };
  };

  if (isCloud && isFirebaseConfigured && db) {
    const ref = doc(db, 'coop_rooms', code);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const nextRoom = applyAnswer(snap.data());
    if (!nextRoom) return;
    await updateDoc(ref, {
      [`teamAnswers.${questionIdx}`]: nextRoom.teamAnswers[questionIdx],
      ...(nextRoom.members[userId] ? { [`members.${userId}`]: nextRoom.members[userId] } : {}),
      ...(nextRoom.status === 'finished' ? { status: 'finished', finishedAt: nextRoom.finishedAt } : {}),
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
    await updateDoc(doc(db, 'coop_rooms', code), {
      status: 'finished',
      finishedAt,
      updatedAt: serverTimestamp(),
    });
    return;
  }
  const local = readLocalRoom(code);
  if (!local) return;
  writeLocalRoom(code, { ...local, status: 'finished', finishedAt });
}

export function subscribeCoopRoom(roomCode, isCloud, callback) {
  const code = String(roomCode || '').trim().toUpperCase();
  if (!code) return () => {};

  if (isCloud && isFirebaseConfigured && db) {
    return onSnapshot(doc(db, 'coop_rooms', code), (snap) => {
      if (snap.exists()) callback({ ...snap.data(), isCloud: true });
    });
  }

  const emit = () => {
    const r = readLocalRoom(code);
    if (r) callback(r);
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
