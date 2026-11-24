import { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  Clock,
  CheckCircle2,
  XCircle,
  Bookmark,
  RotateCcw,
  Search,
  Sparkles,
  GraduationCap,
  SlidersHorizontal,
  Eye,
  EyeOff,
  FolderOpen,
  ArrowLeft,
  ArrowRight,
  Sigma,
  Atom,
  Grid3x3,
  FlaskConical,
  Languages,
  Trophy,
  Swords,
  Users,
  UserCircle2,
} from 'lucide-react';
import { loadAllExamData, SUBJECTS, TERMS } from './utils/examLoader';
import {
  POINTS,
  subscribeCurrentUser,
  recordUserStats,
  getRankTier,
} from './utils/rankSystem';
import QuestionCard from './components/QuestionCard';
import MieuOngAn from './components/MieuOngAn';
import AuthNameModal from './components/AuthNameModal';
import LeaderboardModal from './components/LeaderboardModal';
import PkBattleModal from './components/PkBattleModal';
import PvpArenaModal from './components/PvpArenaModal';

const STORAGE_KEY = 'odauhoccunggioi_progress_v2';

const SUBJECT_STYLES = {
  blue: {
    cardBg: 'from-blue-50/90 via-white to-indigo-50/60',
    border: 'border-blue-200/80 hover:border-blue-400',
    iconBg: 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-blue-200',
    pill: 'bg-blue-100/80 text-blue-700',
    cta: 'text-blue-700 group-hover:translate-x-1',
    Icon: Sigma,
  },
  violet: {
    cardBg: 'from-violet-50/90 via-white to-purple-50/60',
    border: 'border-violet-200/80 hover:border-violet-400',
    iconBg: 'bg-gradient-to-br from-violet-600 to-purple-600 text-white shadow-violet-200',
    pill: 'bg-violet-100/80 text-violet-700',
    cta: 'text-violet-700 group-hover:translate-x-1',
    Icon: Atom,
  },
  emerald: {
    cardBg: 'from-emerald-50/90 via-white to-teal-50/60',
    border: 'border-emerald-200/80 hover:border-emerald-400',
    iconBg: 'bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-emerald-200',
    pill: 'bg-emerald-100/80 text-emerald-700',
    cta: 'text-emerald-700 group-hover:translate-x-1',
    Icon: Grid3x3,
  },
  amber: {
    cardBg: 'from-amber-50/90 via-white to-orange-50/60',
    border: 'border-amber-200/80 hover:border-amber-400',
    iconBg: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-amber-200',
    pill: 'bg-amber-100/80 text-amber-800',
    cta: 'text-amber-700 group-hover:translate-x-1',
    Icon: FlaskConical,
  },
  rose: {
    cardBg: 'from-rose-50/90 via-white to-pink-50/60',
    border: 'border-rose-200/80 hover:border-rose-400',
    iconBg: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-rose-200',
    pill: 'bg-rose-100/80 text-rose-700',
    cta: 'text-rose-700 group-hover:translate-x-1',
    Icon: Languages,
  },
};

function loadSavedProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function formatTimer(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function App() {
  const { fileGroups, exams } = useMemo(() => loadAllExamData(), []);

  // null = đang ở Trang chủ chọn 4 môn học; string = đã chọn 1 môn cụ thể
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [selectedTermId, setSelectedTermId] = useState('cuoi_ky');
  const [selectedFileKey, setSelectedFileKey] = useState('all');
  const [selectedExamUid, setSelectedExamUid] = useState('');

  const [mode, setMode] = useState('practice'); // 'practice' | 'exam'
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);

  const [statusFilter, setStatusFilter] = useState('all');
  const [chapterFilter, setChapterFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [autoShowSolution, setAutoShowSolution] = useState(true);
  const [globalShowSolutions, setGlobalShowSolutions] = useState(null);

  const [progress, setProgress] = useState(() => loadSavedProgress());

  // Tài khoản, Xếp hạng & PK Đối kháng
  const [user, setUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);
  const [showPkModal, setShowPkModal] = useState(false);
  const [initialPkCode, setInitialPkCode] = useState('');
  const [showPvpModal, setShowPvpModal] = useState(false);
  const [initialPvpCode, setInitialPvpCode] = useState('');

  useEffect(() => {
    const unsub = subscribeCurrentUser((profile) => {
      setUser(profile);
    });
    return () => unsub && unsub();
  }, []);

  // Tự mở phòng PK hoặc PvP nếu người dùng bấm vào link mời (?pk=CODE hoặc ?pvp=CODE)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pkCode = params.get('pk');
    const pvpCode = params.get('pvp');
    if (pkCode) {
      setInitialPkCode(pkCode.toUpperCase());
      setShowPkModal(true);
    } else if (pvpCode) {
      setInitialPvpCode(pvpCode.toUpperCase());
      setShowPvpModal(true);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  const activeSubject = useMemo(
    () => SUBJECTS.find((s) => s.id === selectedSubjectId) || null,
    [selectedSubjectId]
  );

  const termFileGroups = useMemo(
    () =>
      selectedSubjectId
        ? fileGroups.filter((g) => g.subjectId === selectedSubjectId && g.termId === selectedTermId)
        : [],
    [fileGroups, selectedSubjectId, selectedTermId]
  );

  const termExams = useMemo(
    () =>
      selectedSubjectId
        ? exams.filter((e) => e.subjectId === selectedSubjectId && e.termId === selectedTermId)
        : [],
    [exams, selectedSubjectId, selectedTermId]
  );

  const visibleExams = useMemo(() => {
    if (selectedFileKey === 'all') return termExams;
    return termExams.filter((e) => e.fileKey === selectedFileKey);
  }, [termExams, selectedFileKey]);

  const activeExam = useMemo(() => {
    return visibleExams.find((e) => e.uid === selectedExamUid) || visibleExams[0] || null;
  }, [visibleExams, selectedExamUid]);

  // Ghi nhận thời gian học thực tế khi đang ở chế độ Thi thử (mỗi 15 giây lưu 1 lần)
  useEffect(() => {
    if (mode !== 'exam' || examSubmitted || !activeExam || !selectedSubjectId || !user) return;
    const id = setInterval(() => {
      recordUserStats(user, { deltaStudySeconds: 15 }).then((u) => {
        if (u) setUser(u);
      });
    }, 15000);
    return () => clearInterval(id);
  }, [mode, examSubmitted, activeExam?.uid, selectedSubjectId, user]);

  useEffect(() => {
    if (termFileGroups.length === 1) {
      setSelectedFileKey(termFileGroups[0].fileKey);
    } else {
      setSelectedFileKey('all');
    }
  }, [selectedSubjectId, selectedTermId, termFileGroups]);

  useEffect(() => {
    if (visibleExams.length > 0 && !visibleExams.some((e) => e.uid === selectedExamUid)) {
      setSelectedExamUid(visibleExams[0].uid);
    } else if (visibleExams.length === 0) {
      setSelectedExamUid('');
    }
  }, [visibleExams, selectedExamUid]);

  useEffect(() => {
    setExamSubmitted(false);
    setGlobalShowSolutions(null);
    setChapterFilter('all');
    setStatusFilter('all');
    setSearchQuery('');
    if (activeExam && mode === 'exam') {
      setTimeLeft((activeExam.duration || 70) * 60);
    }
  }, [activeExam?.uid, mode]);

  useEffect(() => {
    if (mode !== 'exam' || examSubmitted || !activeExam || !selectedSubjectId) return;
    if (timeLeft <= 0) {
      setExamSubmitted(true);
      return;
    }
    const id = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [mode, examSubmitted, activeExam, timeLeft, selectedSubjectId]);

  const availableChapters = useMemo(() => {
    if (!activeExam) return [];
    const set = new Set();
    for (const q of activeExam.questions) {
      if (q.chapter) set.add(q.chapter);
    }
    return Array.from(set);
  }, [activeExam]);

  const stats = useMemo(() => {
    if (!activeExam) {
      return { total: 0, answered: 0, correct: 0, wrong: 0, flagged: 0, unanswered: 0 };
    }
    let answered = 0;
    let correct = 0;
    let wrong = 0;
    let flagged = 0;

    for (const q of activeExam.questions) {
      const rec = progress[q.uid];
      if (rec?.flagged) flagged += 1;

      if (q.type === 'trac_nghiem') {
        if (rec?.selected) {
          answered += 1;
          if (rec.selected === q.answer) correct += 1;
          else wrong += 1;
        }
      } else if (rec?.essayStatus) {
        answered += 1;
        if (rec.essayStatus === 'correct') correct += 1;
        else if (rec.essayStatus === 'wrong') wrong += 1;
      }
    }

    return {
      total: activeExam.questions.length,
      answered,
      correct,
      wrong,
      flagged,
      unanswered: activeExam.questions.length - answered,
    };
  }, [activeExam, progress]);

  const filteredQuestions = useMemo(() => {
    if (!activeExam) return [];
    const qLower = searchQuery.trim().toLowerCase();

    return activeExam.questions.filter((q) => {
      if (chapterFilter !== 'all' && q.chapter !== chapterFilter) return false;

      const rec = progress[q.uid];
      const hasAnswer = q.type === 'trac_nghiem' ? Boolean(rec?.selected) : Boolean(rec?.essayStatus);
      const isRight = q.type === 'trac_nghiem' ? rec?.selected === q.answer : rec?.essayStatus === 'correct';
      const isWrong =
        q.type === 'trac_nghiem' ? Boolean(rec?.selected) && rec.selected !== q.answer : rec?.essayStatus === 'wrong';

      if (statusFilter === 'unanswered' && hasAnswer) return false;
      if (statusFilter === 'correct' && !isRight) return false;
      if (statusFilter === 'wrong' && !isWrong) return false;
      if (statusFilter === 'flagged' && !rec?.flagged) return false;

      if (qLower) {
        const hay = `câu ${q.number} ${q.question} ${(q.options || []).join(' ')}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }

      return true;
    });
  }, [activeExam, progress, statusFilter, chapterFilter, searchQuery]);

  const handleOpenSubject = (subjectId) => {
    setSelectedSubjectId(subjectId);
    // Nếu môn đó có đề cuối kỳ thì mở cuối kỳ, ngược lại mở giữa kỳ nếu có
    const hasFinal = exams.some((e) => e.subjectId === subjectId && e.termId === 'cuoi_ky');
    const hasMid = exams.some((e) => e.subjectId === subjectId && e.termId === 'giua_ky');
    setSelectedTermId(hasFinal || !hasMid ? 'cuoi_ky' : 'giua_ky');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectOption = (qUid, optionKey, correctAnswer) => {
    const wasAlreadyRewarded = Boolean(progress[qUid]?.rewarded);
    const isNowCorrect = optionKey === correctAnswer;

    if (mode === 'practice' && isNowCorrect && !wasAlreadyRewarded && user) {
      recordUserStats(user, { deltaScore: POINTS.PRACTICE_CORRECT }).then((u) => {
        if (u) setUser(u);
      });
    }

    setProgress((prev) => ({
      ...prev,
      [qUid]: {
        ...prev[qUid],
        selected: optionKey,
        isCorrect: isNowCorrect,
        rewarded: wasAlreadyRewarded || (mode === 'practice' && isNowCorrect),
      },
    }));
  };

  const handleSubmitExam = () => {
    setExamSubmitted(true);
    if (user && activeExam) {
      const correctCount = activeExam.questions.filter(
        (q) => q.type === 'trac_nghiem' && progress[q.uid]?.selected === q.answer
      ).length;
      if (correctCount > 0) {
        recordUserStats(user, { deltaScore: correctCount * POINTS.EXAM_CORRECT }).then((u) => {
          if (u) setUser(u);
        });
      }
    }
  };

  const handleClearAnswer = (qUid) => {
    setProgress((prev) => {
      const next = { ...prev };
      if (!next[qUid]) return prev;
      const { selected, isCorrect, essayStatus, ...rest } = next[qUid];
      if (Object.keys(rest).length === 0) delete next[qUid];
      else next[qUid] = rest;
      return next;
    });
  };

  const handleMarkEssay = (qUid, status) => {
    setProgress((prev) => ({
      ...prev,
      [qUid]: {
        ...prev[qUid],
        essayStatus: status,
      },
    }));
  };

  const handleToggleFlag = (qUid) => {
    setProgress((prev) => ({
      ...prev,
      [qUid]: {
        ...prev[qUid],
        flagged: !prev[qUid]?.flagged,
      },
    }));
  };

  const handleResetCurrentExam = () => {
    if (!activeExam) return;
    setProgress((prev) => {
      const next = { ...prev };
      for (const q of activeExam.questions) {
        delete next[q.uid];
      }
      return next;
    });
    setExamSubmitted(false);
    setGlobalShowSolutions(false);
    if (mode === 'exam') {
      setTimeLeft((activeExam.duration || 70) * 60);
    }
  };

  const scrollToQuestion = (qUid) => {
    const el = document.getElementById(`q-${qUid}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const activeTerm = TERMS.find((t) => t.id === selectedTermId) || TERMS[1];
  const progressPercent = stats.total > 0 ? Math.round((stats.answered / stats.total) * 100) : 0;
  const accuracyPercent = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setSelectedSubjectId(null)}
            className="flex items-center gap-3 text-left transition hover:opacity-90"
            title="Về trang chọn môn học"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-xl font-bold text-white shadow-sm">
              ∫
            </div>
            <span className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
              Ở đâu học cũng giỏi
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {/* Các nút PK, PvP nhóm, Bảng xếp hạng & Tài khoản */}
            <button
              type="button"
              onClick={() => setShowPkModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:brightness-110"
            >
              <Swords className="h-3.5 w-3.5" />
              <span>PK 1v1</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPvpModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:brightness-110"
              title="Phòng PvP tối đa 10 người (không tính xếp hạng)"
            >
              <Users className="h-3.5 w-3.5" />
              <span>PvP (10)</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLeaderboardModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100"
            >
              <Trophy className="h-3.5 w-3.5 text-amber-600" />
              <span className="hidden sm:inline">Xếp hạng</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAuthModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50"
            >
              {user?.photoURL ? (
                <img src={user.photoURL} alt={user.displayName} className="h-5 w-5 rounded-full" />
              ) : (
                <UserCircle2 className="h-4 w-4 text-blue-600" />
              )}
              {user ? (
                <>
                  <span className="max-w-[95px] truncate">{user.displayName}</span>
                  <span className="rounded-full bg-blue-50 px-1.5 py-0.5 text-[10px] font-extrabold text-blue-700">
                    {getRankTier(user.score).emoji} {user.score || 0}đ
                  </span>
                </>
              ) : (
                <span>Đăng nhập</span>
              )}
            </button>

            {selectedSubjectId && (
              <>
                <button
                  type="button"
                  onClick={() => setSelectedSubjectId(null)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Chọn môn</span>
                </button>

                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1">
                  <button
                    type="button"
                    onClick={() => setMode('practice')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      mode === 'practice'
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Ôn tập
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('exam')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                      mode === 'exam'
                        ? 'bg-white text-indigo-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <GraduationCap className="h-3.5 w-3.5" />
                    Thi thử
                  </button>
                </div>

                {mode === 'exam' && activeExam && (
                  <div
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold tabular-nums ${
                      timeLeft <= 300
                        ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                        : 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
                    }`}
                  >
                    <Clock className="h-4 w-4" />
                    {formatTimer(timeLeft)}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      {/* TRANG CHỦ: LƯỚI 2x2 CHỌN MÔN HỌC */}
      {!selectedSubjectId ? (
        <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="mb-10 text-center">
            <h1 className="text-xl font-extrabold leading-relaxed tracking-tight text-slate-900 sm:text-3xl">
              “Thương cha mẹ nên em cố gắng học
              <br />
              Quyết nên người không phụ nghĩa mẹ cha”
            </h1>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {SUBJECTS.map((subj) => {
              const style = SUBJECT_STYLES[subj.accent] || SUBJECT_STYLES.blue;
              const IconComp = style.Icon;
              const subjExams = exams.filter((e) => e.subjectId === subj.id);
              const subjQuestions = subjExams.reduce((sum, e) => sum + e.questions.length, 0);
              const subjAnswered = subjExams.reduce(
                (sum, e) =>
                  sum +
                  e.questions.filter((q) => {
                    const r = progress[q.uid];
                    return q.type === 'trac_nghiem' ? Boolean(r?.selected) : Boolean(r?.essayStatus);
                  }).length,
                0
              );

              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => handleOpenSubject(subj.id)}
                  className={`group relative flex min-h-[210px] flex-col justify-between rounded-3xl border bg-gradient-to-br p-6 text-left shadow-xs transition-all duration-200 hover:-translate-y-1 hover:shadow-lg sm:p-7 ${style.cardBg} ${style.border}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div
                      className={`flex h-14 w-14 items-center justify-center rounded-2xl shadow-md transition-transform duration-200 group-hover:scale-105 ${style.iconBg}`}
                    >
                      <IconComp className="h-7 w-7" />
                    </div>

                    <span className={`rounded-full px-3 py-1 text-xs font-bold ${style.pill}`}>
                      {subjExams.length > 0 ? `${subjExams.length} đề • ${subjQuestions} câu` : 'Sắp cập nhật'}
                    </span>
                  </div>

                  <div className="mt-6">
                    <h2 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
                      {subj.name}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{subj.subtitle}</p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-200/70 pt-4">
                    <span className="text-xs font-medium text-slate-500">
                      {subjQuestions > 0
                        ? `Đã luyện ${subjAnswered}/${subjQuestions} câu`
                        : 'Giữa kỳ & Cuối kỳ'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-sm font-bold transition-transform ${style.cta}`}
                    >
                      Vào học
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Easter egg góc phải dưới */}
          <MieuOngAn />
        </main>
      ) : (
        /* MÀN HÌNH CHI TIẾT MÔN HỌC */
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          {/* Thanh chọn Kỳ thi -> Bộ đề -> Đề thi */}
          <section className="mb-6 rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs">
            <div className="flex flex-col gap-4">
              {/* Tên môn & chuyển đổi Giữa kỳ / Cuối kỳ */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
                    {activeSubject?.name}
                  </h2>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                    {activeTerm.name}
                  </span>
                </div>

                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/70 p-1">
                  {TERMS.map((term) => {
                    const count = exams.filter(
                      (e) => e.subjectId === selectedSubjectId && e.termId === term.id
                    ).length;
                    const isActive = selectedTermId === term.id;
                    return (
                      <button
                        key={term.id}
                        type="button"
                        onClick={() => setSelectedTermId(term.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                          isActive
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <span>{term.name}</span>
                        <span className="text-[11px] font-medium opacity-70">({count})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bộ đề (Đề 23.1, Đề 24.1, Đề 25.1...) */}
              {termFileGroups.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {termFileGroups.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setSelectedFileKey('all')}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                        selectedFileKey === 'all'
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      Tất cả ({termExams.length} đề)
                    </button>
                  )}
                  {termFileGroups.map((group) => (
                    <button
                      key={group.fileKey}
                      type="button"
                      onClick={() => setSelectedFileKey(group.fileKey)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                        selectedFileKey === group.fileKey
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700'
                      }`}
                    >
                      <span>{group.fileLabel}</span>
                      <span className="opacity-75">({group.exams.length} đề)</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Danh sách đề thi */}
              {visibleExams.length > 0 && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleExams.map((exam) => {
                    const isSelected = activeExam?.uid === exam.uid;
                    const examAnswered = exam.questions.filter((q) => {
                      const r = progress[q.uid];
                      return q.type === 'trac_nghiem' ? Boolean(r?.selected) : Boolean(r?.essayStatus);
                    }).length;
                    const examCorrect = exam.questions.filter((q) => {
                      const r = progress[q.uid];
                      return q.type === 'trac_nghiem' ? r?.selected === q.answer : r?.essayStatus === 'correct';
                    }).length;

                    return (
                      <button
                        key={exam.uid}
                        type="button"
                        onClick={() => setSelectedExamUid(exam.uid)}
                        className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition ${
                          isSelected
                            ? 'border-blue-500 bg-blue-50/60 ring-1 ring-blue-200'
                            : 'border-slate-200 bg-slate-50/50 hover:border-blue-300 hover:bg-white'
                        }`}
                      >
                        <div>
                          <div className="mb-1.5 text-[11px] font-medium text-slate-500">
                            {exam.duration} phút • {exam.questions.length} câu hỏi
                          </div>
                          <h3 className="text-sm font-bold leading-snug text-slate-900">{exam.exam_title}</h3>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
                          <span>
                            Đã làm:{' '}
                            <strong className="text-slate-800">
                              {examAnswered}/{exam.questions.length}
                            </strong>
                          </span>
                          {examAnswered > 0 && (
                            <span className="font-semibold text-emerald-700">
                              Đúng {examCorrect}/{examAnswered}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {!activeExam ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <FolderOpen className="h-6 w-6" />
              </div>
              <h3 className="text-base font-bold text-slate-800">
                Chưa có đề thi cho {activeSubject?.name} — {activeTerm.name}
              </h3>
              <p className="mt-1 max-w-md text-sm text-slate-500">
                Bộ đề cho mục này sẽ hiển thị ngay tại đây sau khi được bổ sung.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
              {/* Cột chính */}
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
                        <span>{activeExam.duration} phút</span>
                        <span>•</span>
                        <span>{activeExam.questions.length} câu hỏi</span>
                      </div>
                      <h2 className="text-lg font-bold text-slate-900 sm:text-xl">{activeExam.exam_title}</h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {mode === 'practice' && (
                        <button
                          type="button"
                          onClick={() => setGlobalShowSolutions((prev) => (prev === true ? false : true))}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-300 hover:text-blue-700"
                        >
                          {globalShowSolutions ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          {globalShowSolutions ? 'Ẩn tất cả lời giải' : 'Hiện tất cả lời giải'}
                        </button>
                      )}

                      {mode === 'exam' && !examSubmitted && (
                        <button
                          type="button"
                          onClick={handleSubmitExam}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-blue-700"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Nộp bài ({stats.answered}/{stats.total})
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleResetCurrentExam}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Làm lại đề
                      </button>
                    </div>
                  </div>

                  {mode === 'exam' && examSubmitted && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-emerald-500 bg-white text-emerald-700">
                          <span className="text-base font-extrabold leading-none">
                            {stats.correct}/{stats.total}
                          </span>
                          <span className="text-[10px] font-semibold">{accuracyPercent}%</span>
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-emerald-950">Đã hoàn thành bài thi thử</h3>
                          <p className="text-xs text-emerald-800">
                            Đúng {stats.correct} câu • Sai {stats.wrong} câu • Chưa làm {stats.unanswered} câu
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="relative min-w-[200px] flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Tìm theo từ khóa trong câu hỏi..."
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs text-slate-800 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
                        />
                      </div>

                      {mode === 'practice' && (
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-medium text-slate-600">
                          <input
                            type="checkbox"
                            checked={autoShowSolution}
                            onChange={(e) => setAutoShowSolution(e.target.checked)}
                            className="h-3.5 w-3.5 rounded accent-blue-600"
                          />
                          Tự mở lời giải khi chọn
                        </label>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        Lọc:
                      </span>
                      {[
                        { id: 'all', label: `Tất cả (${stats.total})` },
                        { id: 'unanswered', label: `Chưa làm (${stats.unanswered})` },
                        ...(mode === 'practice' || examSubmitted
                          ? [
                              { id: 'correct', label: `Đúng (${stats.correct})` },
                              { id: 'wrong', label: `Sai (${stats.wrong})` },
                            ]
                          : []),
                        { id: 'flagged', label: `Cần ôn lại (${stats.flagged})` },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setStatusFilter(item.id)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                            statusFilter === item.id
                              ? 'bg-slate-900 text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>

                    {availableChapters.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 text-xs font-medium text-slate-400">Chương/Dạng:</span>
                        <button
                          type="button"
                          onClick={() => setChapterFilter('all')}
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold transition ${
                            chapterFilter === 'all'
                              ? 'bg-indigo-600 text-white'
                              : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                          }`}
                        >
                          Tất cả
                        </button>
                        {availableChapters.map((ch) => (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => setChapterFilter(ch)}
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold transition ${
                              chapterFilter === ch
                                ? 'bg-indigo-600 text-white'
                                : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                            }`}
                          >
                            {ch}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {filteredQuestions.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                    Không có câu hỏi nào phù hợp với bộ lọc hiện tại.
                  </div>
                ) : (
                  filteredQuestions.map((question) => (
                    <QuestionCard
                      key={question.uid}
                      question={question}
                      record={progress[question.uid]}
                      mode={mode}
                      examSubmitted={examSubmitted}
                      autoShowSolution={autoShowSolution}
                      globalShowSolutions={globalShowSolutions}
                      onSelectOption={handleSelectOption}
                      onClearAnswer={handleClearAnswer}
                      onMarkEssay={handleMarkEssay}
                      onToggleFlag={handleToggleFlag}
                    />
                  ))
                )}
              </div>

              {/* Cột phải: Bảng điều hướng */}
              <aside className="order-first lg:order-last lg:sticky lg:top-20">
                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                      <BookOpen className="h-4 w-4 text-blue-600" />
                      Tiến độ làm bài
                    </h3>
                    <span className="text-xs font-bold text-blue-700">
                      {stats.answered}/{stats.total} ({progressPercent}%)
                    </span>
                  </div>

                  <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>

                  <div className="mb-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-emerald-50/80 p-2">
                      <div className="flex items-center justify-center gap-1 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {mode === 'exam' && !examSubmitted ? '—' : stats.correct}
                      </div>
                      <div className="text-[11px] text-emerald-700/80">Đúng</div>
                    </div>
                    <div className="rounded-xl bg-rose-50/80 p-2">
                      <div className="flex items-center justify-center gap-1 text-xs font-bold text-rose-700">
                        <XCircle className="h-3.5 w-3.5" />
                        {mode === 'exam' && !examSubmitted ? '—' : stats.wrong}
                      </div>
                      <div className="text-[11px] text-rose-700/80">Sai</div>
                    </div>
                    <div className="rounded-xl bg-amber-50/80 p-2">
                      <div className="flex items-center justify-center gap-1 text-xs font-bold text-amber-700">
                        <Bookmark className="h-3.5 w-3.5" />
                        {stats.flagged}
                      </div>
                      <div className="text-[11px] text-amber-700/80">Ôn lại</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8 lg:grid-cols-5">
                    {activeExam.questions.map((q) => {
                      const rec = progress[q.uid];
                      const hasAnswer = q.type === 'trac_nghiem' ? Boolean(rec?.selected) : Boolean(rec?.essayStatus);
                      const isRight =
                        q.type === 'trac_nghiem' ? rec?.selected === q.answer : rec?.essayStatus === 'correct';
                      const isWrong =
                        q.type === 'trac_nghiem'
                          ? Boolean(rec?.selected) && rec.selected !== q.answer
                          : rec?.essayStatus === 'wrong';

                      let btnStyle = 'border-slate-200 bg-slate-50 text-slate-600 hover:border-blue-400';

                      if (mode === 'exam' && !examSubmitted) {
                        if (hasAnswer) {
                          btnStyle = 'border-blue-600 bg-blue-600 text-white';
                        }
                      } else if (isRight) {
                        btnStyle = 'border-emerald-600 bg-emerald-600 text-white';
                      } else if (isWrong) {
                        btnStyle = 'border-rose-600 bg-rose-600 text-white';
                      }

                      return (
                        <button
                          key={q.uid}
                          type="button"
                          onClick={() => {
                            setStatusFilter('all');
                            setChapterFilter('all');
                            setSearchQuery('');
                            setTimeout(() => scrollToQuestion(q.uid), 30);
                          }}
                          className={`relative flex h-9 items-center justify-center rounded-lg border text-xs font-bold transition ${btnStyle}`}
                          title={`Đi tới Câu ${q.number}`}
                        >
                          {q.number}
                          {rec?.flagged && (
                            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <i className="h-2.5 w-2.5 rounded-full bg-emerald-600" /> Đúng
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <i className="h-2.5 w-2.5 rounded-full bg-rose-600" /> Sai
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <i className="h-2.5 w-2.5 rounded-full bg-blue-600" /> Đã chọn
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <i className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Cần ôn lại
                    </span>
                  </div>
                </div>
              </aside>
            </div>
          )}
        </main>
      )}

      {/* Modals: Tài khoản Google & Đặt tên, Bảng xếp hạng gộp, Phòng PK 1v1 */}
      {showAuthModal && (
        <AuthNameModal
          user={user}
          onClose={() => setShowAuthModal(false)}
          onUserChange={(u) => setUser(u)}
        />
      )}

      {showLeaderboardModal && (
        <LeaderboardModal currentUser={user} onClose={() => setShowLeaderboardModal(false)} />
      )}

      {showPkModal && (
        <PkBattleModal
          user={user}
          exams={exams}
          initialRoomCode={initialPkCode}
          onNeedAuth={() => setShowAuthModal(true)}
          onUserUpdated={(u) => setUser(u)}
          onClose={() => setShowPkModal(false)}
        />
      )}

      {showPvpModal && (
        <PvpArenaModal
          user={user}
          exams={exams}
          initialRoomCode={initialPvpCode}
          onNeedAuth={() => setShowAuthModal(true)}
          onClose={() => setShowPvpModal(false)}
        />
      )}
    </div>
  );
}
