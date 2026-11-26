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
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';

const LOCAL_REPORTS_KEY = 'odauhoccunggioi_question_reports_v1';

export const REPORT_REASONS = [
  'Sai đáp án',
  'Lỗi công thức toán',
  'Thiếu hình / lỗi đề',
  'Khác',
];

function readLocalReports() {
  try {
    const raw = localStorage.getItem(LOCAL_REPORTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalReports(list) {
  try {
    localStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify(list));
  } catch {
    // Ignore
  }
}

export async function submitQuestionReport({
  subjectName = '',
  examTitle = '',
  questionNumber = 0,
  questionUid = '',
  questionSnippet = '',
  reason = 'Sai đáp án',
  detail = '',
  reporterName = 'Khách ẩn danh',
  reporterEmail = '',
}) {
  const id = `rep_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const payload = {
    id,
    subjectName: String(subjectName || '').slice(0, 60),
    examTitle: String(examTitle || '').slice(0, 120),
    questionNumber: Number(questionNumber) || 0,
    questionUid: String(questionUid || '').slice(0, 100),
    questionSnippet: String(questionSnippet || '').replace(/\s+/g, ' ').trim().slice(0, 160),
    reason: String(reason || 'Khác').slice(0, 50),
    detail: String(detail || '').trim().slice(0, 300),
    reporterName: String(reporterName || 'Khách ẩn danh').slice(0, 40),
    reporterEmail: String(reporterEmail || '').slice(0, 80),
    status: 'open', // 'open' | 'resolved'
    createdAt: Date.now(),
  };

  // Lưu cục bộ luôn để dự phòng
  const prev = readLocalReports();
  writeLocalReports([payload, ...prev].slice(0, 100));

  if (isFirebaseConfigured && db) {
    try {
      await setDoc(doc(db, 'question_reports', id), payload);
    } catch {
      // Nếu Firestore rules chưa publish -> đã lưu cục bộ an toàn
    }
  }

  return payload;
}

export function subscribeQuestionReportsForAdmin(callback) {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'question_reports'), orderBy('createdAt', 'desc'), limit(150));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        callback(list);
      },
      () => {
        callback(readLocalReports());
      }
    );
  }
  callback(readLocalReports());
  return () => {};
}

export async function updateQuestionReportStatusAsAdmin(reportId, status = 'resolved') {
  if (!reportId) return;
  const list = readLocalReports().map((r) => (r.id === reportId ? { ...r, status } : r));
  writeLocalReports(list);

  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, 'question_reports', reportId), { status });
    } catch {
      // Fallback local
    }
  }
}

export async function deleteQuestionReportAsAdmin(reportId) {
  if (!reportId) return;
  writeLocalReports(readLocalReports().filter((r) => r.id !== reportId));

  if (isFirebaseConfigured && db) {
    try {
      await deleteDoc(doc(db, 'question_reports', reportId));
    } catch {
      // Fallback local
    }
  }
}
