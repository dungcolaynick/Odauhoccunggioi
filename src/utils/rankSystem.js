import { signInWithPopup, signInAnonymously, signOut, onAuthStateChanged } from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../lib/firebase';

const LOCAL_USER_KEY = 'odauhoccunggioi_user_v1';
const LOCAL_LEADERBOARD_KEY = 'odauhoccunggioi_leaderboard_v1';
const CHANNEL_NAME = 'odauhoccunggioi_sync_v1';

// Hệ thống điểm gộp chung (Học bài + Thi thử + PK đối kháng)
export const POINTS = {
  PRACTICE_CORRECT: 2,
  EXAM_CORRECT: 5,
  PK_WIN_BONUS: 40,
  PK_DRAW_BONUS: 15,
  PK_LOSE_PENALTY: -20,
  PK_CORRECT_PER_Q: 3,
};

export function getRankTier(score = 0) {
  if (score >= 1500) return { label: 'Thủ khoa', emoji: '👑', color: 'text-[#FAF7F0] bg-[#A61C1C] border-[#7F1515]' };
  if (score >= 700) return { label: 'Học bá', emoji: '🏆', color: 'text-[#FAF7F0] bg-[#1E3528] border-[#14241B]' };
  if (score >= 300) return { label: 'Cao thủ', emoji: '⚡', color: 'text-[#FAF7F0] bg-[#4A5D23] border-[#364518]' };
  if (score >= 100) return { label: 'Cày cuốc', emoji: '📘', color: 'text-[#1E3528] bg-[#D9BE87] border-[#BFA065]' };
  return { label: 'Tân binh', emoji: '🌱', color: 'text-[#3E4537] bg-[#EAE1CE] border-[#D5C7A9]' };
}

export function formatStudyDuration(totalSeconds = 0) {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  if (hrs > 0) return `${hrs}g ${mins}p`;
  if (mins > 0) return `${mins}p ${rem}s`;
  return `${rem}s`;
}

function getLocalLeaderboardMap() {
  try {
    const raw = localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveLocalLeaderboardMap(map) {
  try {
    localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(map));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: 'LEADERBOARD_UPDATED' });
      ch.close();
    }
  } catch {
    // Ignore
  }
}

export function getLocalUser() {
  try {
    const raw = localStorage.getItem(LOCAL_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLocalUser(profile) {
  try {
    if (profile) {
      localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(profile));
      const map = getLocalLeaderboardMap();
      map[profile.uid] = profile;
      saveLocalLeaderboardMap(map);
    } else {
      localStorage.removeItem(LOCAL_USER_KEY);
    }
  } catch {
    // Ignore
  }
}

function createDefaultProfile({ uid, displayName, email = '', photoURL = '', isGoogle = false }) {
  return {
    uid,
    displayName: displayName || 'Sinh viên Bách Khoa',
    email,
    photoURL,
    isGoogle,
    hasCustomName: false,
    score: 0,
    studySeconds: 0,
    pkWins: 0,
    pkLosses: 0,
    pkDraws: 0,
    updatedAt: Date.now(),
  };
}

export async function signInWithGoogle() {
  if (!isFirebaseConfigured || !auth || !googleProvider) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  const cred = await signInWithPopup(auth, googleProvider);
  const u = cred.user;
  const ref = doc(db, 'users', u.uid);
  const snap = await getDoc(ref);

  let profile;
  if (snap.exists()) {
    profile = { uid: u.uid, ...snap.data() };
  } else {
    profile = createDefaultProfile({
      uid: u.uid,
      displayName: u.displayName || 'Học viên mới',
      email: u.email || '',
      photoURL: u.photoURL || '',
      isGoogle: true,
    });
    await setDoc(ref, { ...profile, updatedAt: serverTimestamp() });
  }
  saveLocalUser(profile);
  return profile;
}

export async function signInQuickLocal(displayName) {
  const clean = (displayName || '').trim() || 'Học viên';
  let uid = `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  let isAnonymousCloud = false;

  // Nếu Firebase bật Anonymous Auth, tự cấp phiên Cloud để vào được phòng PK/PvP Online ngay bằng tên nhanh
  if (isFirebaseConfigured && auth) {
    try {
      if (!auth.currentUser) {
        const cred = await signInAnonymously(auth);
        if (cred?.user?.uid) {
          uid = cred.user.uid;
          isAnonymousCloud = true;
        }
      } else if (auth.currentUser.isAnonymous) {
        uid = auth.currentUser.uid;
        isAnonymousCloud = true;
      }
    } catch {
      // Anonymous Auth chưa bật trên Firebase Console -> dùng chế độ cục bộ
    }
  }

  const profile = {
    ...createDefaultProfile({ uid, displayName: clean, isGoogle: false }),
    hasCustomName: true,
    isAnonymousCloud,
  };
  saveLocalUser(profile);
  return profile;
}

export async function signOutProfile() {
  if (isFirebaseConfigured && auth) {
    try {
      await signOut(auth);
    } catch {
      // Ignore
    }
  }
  saveLocalUser(null);
}

export function subscribeCurrentUser(callback) {
  if (isFirebaseConfigured && auth && db) {
    let unsubDoc = null;
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      if (unsubDoc) {
        unsubDoc();
        unsubDoc = null;
      }
      if (!u) {
        const local = getLocalUser();
        callback(local && !local.isGoogle ? local : null);
        return;
      }
      if (u.isAnonymous) {
        const local = getLocalUser();
        if (local && !local.isGoogle) {
          const synced = { ...local, uid: u.uid, isAnonymousCloud: true };
          saveLocalUser(synced);
          callback(synced);
        } else {
          callback(null);
        }
        return;
      }
      const ref = doc(db, 'users', u.uid);
      unsubDoc = onSnapshot(ref, (snap) => {
        if (snap.exists()) {
          const p = { uid: u.uid, ...snap.data() };
          saveLocalUser(p);
          callback(p);
        }
      });
    });
    return () => {
      unsubAuth();
      if (unsubDoc) unsubDoc();
    };
  }

  callback(getLocalUser());
  const handleSync = () => callback(getLocalUser());
  window.addEventListener('storage', handleSync);
  let ch = null;
  if (typeof BroadcastChannel !== 'undefined') {
    ch = new BroadcastChannel(CHANNEL_NAME);
    ch.onmessage = handleSync;
  }
  return () => {
    window.removeEventListener('storage', handleSync);
    if (ch) ch.close();
  };
}

export async function updateProfileDisplayName(profile, newName) {
  const clean = (newName || '').trim();
  if (!profile || !clean) return profile;

  const updated = {
    ...profile,
    displayName: clean.slice(0, 32),
    hasCustomName: true,
    updatedAt: Date.now(),
  };
  saveLocalUser(updated);

  if (isFirebaseConfigured && db && profile.isGoogle) {
    const ref = doc(db, 'users', profile.uid);
    await updateDoc(ref, {
      displayName: updated.displayName,
      hasCustomName: true,
      updatedAt: serverTimestamp(),
    });
  }
  return updated;
}

/**
 * Cập nhật điểm xếp hạng (học bài + thi thử + PK) và thời gian học (giây)
 */
export async function recordUserStats(profile, { deltaScore = 0, deltaStudySeconds = 0, pkOutcome = null }) {
  if (!profile) return null;

  const nextScore = Math.max(0, (Number(profile.score) || 0) + deltaScore);
  const nextStudySeconds = Math.max(0, (Number(profile.studySeconds) || 0) + deltaStudySeconds);
  const pkWins = (Number(profile.pkWins) || 0) + (pkOutcome === 'win' ? 1 : 0);
  const pkLosses = (Number(profile.pkLosses) || 0) + (pkOutcome === 'lose' ? 1 : 0);
  const pkDraws = (Number(profile.pkDraws) || 0) + (pkOutcome === 'draw' ? 1 : 0);

  const updated = {
    ...profile,
    score: nextScore,
    studySeconds: nextStudySeconds,
    pkWins,
    pkLosses,
    pkDraws,
    updatedAt: Date.now(),
  };

  saveLocalUser(updated);

  if (isFirebaseConfigured && db && profile.isGoogle) {
    try {
      const ref = doc(db, 'users', profile.uid);
      await setDoc(
        ref,
        {
          displayName: updated.displayName,
          photoURL: updated.photoURL || '',
          score: nextScore,
          studySeconds: nextStudySeconds,
          pkWins,
          pkLosses,
          pkDraws,
          hasCustomName: Boolean(updated.hasCustomName),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch {
      // Fallback already persisted locally
    }
  }

  return updated;
}

export function subscribeLeaderboard(sortByField, callback) {
  const field = sortByField === 'studySeconds' ? 'studySeconds' : 'score';

  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'users'), orderBy(field, 'desc'), limit(50));
    return onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
      callback(list);
    });
  }

  const emitLocal = () => {
    const map = getLocalLeaderboardMap();
    const list = Object.values(map).sort((a, b) => (b[field] || 0) - (a[field] || 0));
    callback(list);
  };

  emitLocal();
  window.addEventListener('storage', emitLocal);
  let ch = null;
  if (typeof BroadcastChannel !== 'undefined') {
    ch = new BroadcastChannel(CHANNEL_NAME);
    ch.onmessage = emitLocal;
  }
  return () => {
    window.removeEventListener('storage', emitLocal);
    if (ch) ch.close();
  };
}
