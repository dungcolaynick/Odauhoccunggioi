import { doc, getDoc, setDoc, updateDoc, onSnapshot, deleteField } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../lib/firebase';

export const canUseCloud = () => Boolean(isFirebaseConfigured && db && auth?.currentUser);

async function ensureAuthReady() {
  if (isFirebaseConfigured && auth?.authStateReady) {
    try {
      await auth.authStateReady();
    } catch {
      // Ignore
    }
  }
}

const LOCAL_PVP_ROOMS_KEY = 'odauhoccunggioi_pvp_rooms_v1';
const PVP_CHANNEL = 'odauhoccunggioi_pvp_channel_v1';

function genRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function getLocalRooms() {
  try {
    const raw = localStorage.getItem(LOCAL_PVP_ROOMS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveLocalRooms(rooms, roomCode) {
  try {
    localStorage.setItem(LOCAL_PVP_ROOMS_KEY, JSON.stringify(rooms));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(PVP_CHANNEL);
      ch.postMessage({ type: 'PVP_ROOM_UPDATED', roomCode });
      ch.close();
    }
  } catch {
    // Ignore
  }
}

export async function createPvpRoom({ host, exam, questionIds, durationSeconds, maxPlayers = 10 }) {
  const code = genRoomCode();
  const clampedMax = Math.min(10, Math.max(2, Number(maxPlayers) || 10));
  const now = Date.now();

  const room = {
    code,
    status: 'waiting', // waiting | playing | finished
    maxPlayers: clampedMax,
    hostUid: host.uid,
    subjectId: exam.subjectId,
    examUid: exam.uid,
    examTitle: exam.exam_title,
    questionIds,
    durationSeconds,
    startedAt: null,
    createdAt: now,
    players: {
      [host.uid]: {
        uid: host.uid,
        displayName: host.displayName,
        photoURL: host.photoURL || '',
        score: 0,
        answered: 0,
        finished: false,
        elapsedSeconds: null,
        joinedAt: now,
      },
    },
  };

  await ensureAuthReady();
  const effectiveUid = canUseCloud() && auth.currentUser?.uid ? auth.currentUser.uid : host.uid;
  room.hostUid = effectiveUid;
  room.players = {
    [effectiveUid]: {
      ...room.players[host.uid],
      uid: effectiveUid,
    },
  };

  if (canUseCloud()) {
    await setDoc(doc(db, 'pvp_rooms', code), room);
  } else {
    const rooms = getLocalRooms();
    rooms[code] = room;
    saveLocalRooms(rooms, code);
  }
  return room;
}

export async function joinPvpRoom({ code, player }) {
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) throw new Error('Vui lòng nhập mã phòng PvP.');

  await ensureAuthReady();
  const effectiveUid = canUseCloud() && auth.currentUser?.uid ? auth.currentUser.uid : player.uid;

  const playerObj = {
    uid: effectiveUid,
    displayName: player.displayName,
    photoURL: player.photoURL || '',
    score: 0,
    answered: 0,
    finished: false,
    elapsedSeconds: null,
    joinedAt: Date.now(),
  };

  if (canUseCloud()) {
    const ref = doc(db, 'pvp_rooms', cleanCode);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error(
        `Không tìm thấy mã phòng ${cleanCode} trên hệ thống Online. Kiểm tra lại mã phòng (hoặc người tạo phòng chưa đăng nhập Google).`
      );
    }
    const room = snap.data();
    const players = room.players || {};

    if (players[effectiveUid]) return room;
    if (room.status === 'finished') throw new Error('Phòng PvP này đã kết thúc.');
    if (Object.keys(players).length >= (room.maxPlayers || 10)) {
      throw new Error(`Phòng PvP đã đủ ${room.maxPlayers || 10} người chơi.`);
    }

    await updateDoc(ref, { [`players.${effectiveUid}`]: playerObj });
    return { ...room, players: { ...players, [effectiveUid]: playerObj } };
  }

  const rooms = getLocalRooms();
  const room = rooms[cleanCode];
  if (!room) {
    throw new Error(
      `Bạn đang dùng Tên tạm cục bộ nên chưa kết nối được phòng Online (${cleanCode}). Hãy bấm "Đăng nhập bằng Google" ngay bên dưới để vào phòng cùng bạn bè!`
    );
  }
  const players = room.players || {};

  if (players[player.uid]) return room;
  if (room.status === 'finished') throw new Error('Phòng PvP này đã kết thúc.');
  if (Object.keys(players).length >= (room.maxPlayers || 10)) {
    throw new Error(`Phòng PvP đã đủ ${room.maxPlayers || 10} người chơi.`);
  }

  room.players = { ...players, [player.uid]: playerObj };
  rooms[cleanCode] = room;
  saveLocalRooms(rooms, cleanCode);
  return room;
}

export async function startPvpRoom(code) {
  const cleanCode = code.trim().toUpperCase();
  const patch = { status: 'playing', startedAt: Date.now() };

  if (canUseCloud()) {
    await updateDoc(doc(db, 'pvp_rooms', cleanCode), patch);
    return;
  }
  const rooms = getLocalRooms();
  if (rooms[cleanCode]) {
    rooms[cleanCode] = { ...rooms[cleanCode], ...patch };
    saveLocalRooms(rooms, cleanCode);
  }
}

export async function finishPvpRoom(code) {
  const cleanCode = code.trim().toUpperCase();
  if (canUseCloud()) {
    await updateDoc(doc(db, 'pvp_rooms', cleanCode), { status: 'finished' });
    return;
  }
  const rooms = getLocalRooms();
  if (rooms[cleanCode]) {
    rooms[cleanCode] = { ...rooms[cleanCode], status: 'finished' };
    saveLocalRooms(rooms, cleanCode);
  }
}

export async function kickPvpPlayer({ code, targetUid }) {
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode || !targetUid) return;
  await ensureAuthReady();
  if (canUseCloud()) {
    await updateDoc(doc(db, 'pvp_rooms', cleanCode), {
      [`players.${targetUid}`]: deleteField(),
    });
    return;
  }
  const rooms = getLocalRooms();
  if (rooms[cleanCode]?.players?.[targetUid]) {
    const nextPlayers = { ...rooms[cleanCode].players };
    delete nextPlayers[targetUid];
    rooms[cleanCode] = { ...rooms[cleanCode], players: nextPlayers };
    saveLocalRooms(rooms, cleanCode);
  }
}

export async function updatePvpPlayer({ code, uid, score, answered, finished, elapsedSeconds }) {
  const cleanCode = code.trim().toUpperCase();
  await ensureAuthReady();

  if (canUseCloud()) {
    const effectiveUid = auth.currentUser?.uid || uid;
    const ref = doc(db, 'pvp_rooms', cleanCode);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const room = snap.data();
    const existing = room.players?.[effectiveUid];
    if (!existing) return;

    const updatedPlayer = {
      ...existing,
      score,
      answered,
      finished,
      elapsedSeconds: finished ? elapsedSeconds : existing.elapsedSeconds,
    };

    const nextPlayers = { ...(room.players || {}), [effectiveUid]: updatedPlayer };
    const allFinished = Object.values(nextPlayers).every((p) => p.finished);

    await updateDoc(ref, {
      [`players.${effectiveUid}`]: updatedPlayer,
      ...(allFinished ? { status: 'finished' } : {}),
    });
    return;
  }

  const rooms = getLocalRooms();
  const room = rooms[cleanCode];
  if (!room || !room.players?.[uid]) return;

  room.players[uid] = {
    ...room.players[uid],
    score,
    answered,
    finished,
    elapsedSeconds: finished ? elapsedSeconds : room.players[uid].elapsedSeconds,
  };

  if (Object.values(room.players).every((p) => p.finished)) {
    room.status = 'finished';
  }
  rooms[cleanCode] = room;
  saveLocalRooms(rooms, cleanCode);
}

export function subscribePvpRoom(code, callback) {
  const cleanCode = code.trim().toUpperCase();

  if (canUseCloud()) {
    return onSnapshot(doc(db, 'pvp_rooms', cleanCode), (snap) => {
      if (snap.exists()) callback(snap.data());
    });
  }

  const emit = () => {
    const rooms = getLocalRooms();
    if (rooms[cleanCode]) callback({ ...rooms[cleanCode] });
  };
  emit();

  const onStorage = (e) => {
    if (e.key === LOCAL_PVP_ROOMS_KEY) emit();
  };
  window.addEventListener('storage', onStorage);

  let ch = null;
  if (typeof BroadcastChannel !== 'undefined') {
    ch = new BroadcastChannel(PVP_CHANNEL);
    ch.onmessage = (ev) => {
      if (ev.data?.roomCode === cleanCode) emit();
    };
  }
  return () => {
    window.removeEventListener('storage', onStorage);
    if (ch) ch.close();
  };
}
