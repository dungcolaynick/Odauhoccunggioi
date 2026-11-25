import { doc, getDoc, setDoc, updateDoc, onSnapshot } from 'firebase/firestore';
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

const LOCAL_ROOMS_KEY = 'odauhoccunggioi_pk_rooms_v1';
const PK_CHANNEL = 'odauhoccunggioi_pk_channel_v1';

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
    const raw = localStorage.getItem(LOCAL_ROOMS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveLocalRooms(rooms, roomCode) {
  try {
    localStorage.setItem(LOCAL_ROOMS_KEY, JSON.stringify(rooms));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(PK_CHANNEL);
      ch.postMessage({ type: 'ROOM_UPDATED', roomCode });
      ch.close();
    }
  } catch {
    // Ignore
  }
}

export async function createPkRoom({ host, exam, questionIds, durationSeconds, vsBot = false }) {
  const code = genRoomCode();
  const room = {
    code,
    status: vsBot ? 'playing' : 'waiting', // waiting | playing | finished
    vsBot,
    subjectId: exam.subjectId,
    examUid: exam.uid,
    examTitle: exam.exam_title,
    questionIds,
    durationSeconds,
    startedAt: vsBot ? Date.now() : null,
    createdAt: Date.now(),
    host: {
      uid: host.uid,
      displayName: host.displayName,
      photoURL: host.photoURL || '',
      score: 0,
      answered: 0,
      finished: false,
      finishedAt: null,
    },
    guest: vsBot
      ? {
          uid: 'bot_bk',
          displayName: 'Bot Bách Khoa 🤖',
          photoURL: '',
          score: 0,
          answered: 0,
          finished: false,
          finishedAt: null,
        }
      : null,
  };

  await ensureAuthReady();
  if (canUseCloud() && !vsBot && auth.currentUser?.uid) {
    room.host.uid = auth.currentUser.uid;
  }

  if (canUseCloud() && !vsBot) {
    await setDoc(doc(db, 'pk_rooms', code), room);
  } else {
    const rooms = getLocalRooms();
    rooms[code] = room;
    saveLocalRooms(rooms, code);
  }
  return room;
}

export async function joinPkRoom({ code, guest }) {
  const cleanCode = code.trim().toUpperCase();
  if (!cleanCode) throw new Error('Vui lòng nhập mã phòng.');

  await ensureAuthReady();
  const effectiveUid = canUseCloud() && auth.currentUser?.uid ? auth.currentUser.uid : guest.uid;

  if (canUseCloud()) {
    const ref = doc(db, 'pk_rooms', cleanCode);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error(
        `Không tìm thấy mã phòng ${cleanCode} trên hệ thống Online. Kiểm tra lại mã phòng (hoặc chủ phòng chưa đăng nhập Google).`
      );
    }
    const room = snap.data();
    if (room.host?.uid === effectiveUid) return room;
    if (room.guest && room.guest.uid !== effectiveUid) throw new Error('Phòng PK này đã đủ 2 người chơi.');
    const guestObj = {
      uid: effectiveUid,
      displayName: guest.displayName,
      photoURL: guest.photoURL || '',
      score: 0,
      answered: 0,
      finished: false,
      finishedAt: null,
    };
    await updateDoc(ref, { guest: guestObj });
    return { ...room, guest: guestObj };
  }

  const rooms = getLocalRooms();
  const room = rooms[cleanCode];
  if (!room) {
    throw new Error(
      `Bạn đang dùng Tên tạm cục bộ nên chưa kết nối được phòng Online (${cleanCode}). Hãy bấm "Đăng nhập bằng Google" ngay bên dưới để đấu cùng bạn bè!`
    );
  }
  if (room.host?.uid === guest.uid) return room;
  if (room.guest && room.guest.uid !== guest.uid) throw new Error('Phòng PK này đã đủ 2 người chơi.');

  room.guest = {
    uid: guest.uid,
    displayName: guest.displayName,
    photoURL: guest.photoURL || '',
    score: 0,
    answered: 0,
    finished: false,
    finishedAt: null,
  };
  rooms[cleanCode] = room;
  saveLocalRooms(rooms, cleanCode);
  return room;
}

export async function startPkRoom(code, vsBot = false) {
  const cleanCode = code.trim().toUpperCase();
  const patch = { status: 'playing', startedAt: Date.now() };

  if (canUseCloud() && !vsBot) {
    await updateDoc(doc(db, 'pk_rooms', cleanCode), patch);
    return;
  }
  const rooms = getLocalRooms();
  if (rooms[cleanCode]) {
    rooms[cleanCode] = { ...rooms[cleanCode], ...patch };
    saveLocalRooms(rooms, cleanCode);
  }
}

export async function updatePkPlayerProgress({ code, role, score, answered, finished, vsBot = false }) {
  const cleanCode = code.trim().toUpperCase();
  const finishedAt = finished ? Date.now() : null;

  if (canUseCloud() && !vsBot) {
    const ref = doc(db, 'pk_rooms', cleanCode);
    const snap = await getDoc(ref);
    if (!snap.exists()) return;
    const room = snap.data();
    const updatedPlayer = { ...room[role], score, answered, finished, finishedAt };
    const otherRole = role === 'host' ? 'guest' : 'host';
    const bothFinished = Boolean(updatedPlayer.finished && room[otherRole]?.finished);
    await updateDoc(ref, {
      [role]: updatedPlayer,
      ...(bothFinished ? { status: 'finished' } : {}),
    });
    return;
  }

  const rooms = getLocalRooms();
  const room = rooms[cleanCode];
  if (!room) return;
  room[role] = { ...room[role], score, answered, finished, finishedAt };
  const otherRole = role === 'host' ? 'guest' : 'host';
  if (room[role]?.finished && room[otherRole]?.finished) {
    room.status = 'finished';
  }
  rooms[cleanCode] = room;
  saveLocalRooms(rooms, cleanCode);
}

export function subscribePkRoom(code, vsBot, callback) {
  const cleanCode = code.trim().toUpperCase();

  if (canUseCloud() && !vsBot) {
    return onSnapshot(doc(db, 'pk_rooms', cleanCode), (snap) => {
      if (snap.exists()) callback(snap.data());
    });
  }

  const emit = () => {
    const rooms = getLocalRooms();
    if (rooms[cleanCode]) callback({ ...rooms[cleanCode] });
  };
  emit();

  const onStorage = (e) => {
    if (e.key === LOCAL_ROOMS_KEY) emit();
  };
  window.addEventListener('storage', onStorage);

  let ch = null;
  if (typeof BroadcastChannel !== 'undefined') {
    ch = new BroadcastChannel(PK_CHANNEL);
    ch.onmessage = (ev) => {
      if (ev.data?.roomCode === cleanCode) emit();
    };
  }
  return () => {
    window.removeEventListener('storage', onStorage);
    if (ch) ch.close();
  };
}
