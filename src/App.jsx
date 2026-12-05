import { useState, useEffect, useMemo, useRef, useCallback, useDeferredValue, lazy, Suspense } from 'react';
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
  ShieldCheck,
  Flame,
  ShoppingBag,
  Moon,
  Sun,
  ArrowUp,
  ListChecks,
  Keyboard,
  Palette,
  X,
} from 'lucide-react';
import {
  EXAM_STATS,
  SUBJECTS,
  TERMS,
  countAnsweredForSubject,
  getLoadedExamSnapshot,
  loadSubjectExamData,
  preloadSubjectExamData,
  loadAllExamDataAsync,
  parseOption,
} from './utils/examLoader';
import {
  POINTS,
  DAILY_QUESTS,
  CAT_STICKERS,
  subscribeCurrentUser,
  recordUserStats,
  recordDailyQuestionActivity,
  getDailyProgressState,
  getRankTier,
  getStudyLevel,
  isAdminUser,
} from './utils/rankSystem';
import { trackAnonymousVisit } from './utils/visitorService';
import { REPORT_REASONS, submitQuestionReport } from './utils/questionReportService';
import { loadLocalCustomShopItems, subscribeCustomShopItems } from './utils/shopCatalogService';
import {
  canAccessChemistry,
  loadLocalChemistryAccess,
  subscribeChemistryAccess,
} from './utils/chemistryAccessService';
import MieuOngAn from './components/MieuOngAn';
import UserAvatar from './components/UserAvatar';
import {
  SeasonalHeaderBanner,
  SeasonalBackground,
} from './themes/SeasonalDecorations';
import SeasonalHomeStage from './themes/SeasonalHomeStage';
import {
  loadLocalThemeState,
  loadLocalThemePreview,
  saveLocalThemePreview,
  subscribeSiteTheme,
  resolveActiveTheme,
} from './utils/themeService';

const QuestionCard = lazy(() => import('./components/QuestionCard'));
const TheoryCard = lazy(() => import('./components/TheoryCard'));
const ChemistryBookViewer = lazy(() => import('./components/ChemistryBookViewer'));
const OngGiaNoAn = lazy(() => import('./themes/OngGiaNoAn'));
const NoelCatAiModal = lazy(() => import('./components/NoelCatAiModal'));
const AuthNameModal = lazy(() => import('./components/AuthNameModal'));
const LeaderboardModal = lazy(() => import('./components/LeaderboardModal'));
const PkBattleModal = lazy(() => import('./components/PkBattleModal'));
const PvpArenaModal = lazy(() => import('./components/PvpArenaModal'));
const CoopArenaModal = lazy(() => import('./components/CoopArenaModal'));
const StreakShopModal = lazy(() => import('./components/StreakShopModal'));
const StudyRoomStickerLayer = lazy(() => import('./components/StudyRoomStickerLayer'));
const CommunityHubModal = lazy(() => import('./components/CommunityHubModal'));
const AdminThemeStudioModal = lazy(() => import('./components/AdminThemeStudioModal'));

const STORAGE_KEY = 'odauhoccunggioi_progress_v2';
const THEME_STORAGE_KEY = 'odauhoccunggioi_theme_v1';

// Hệ màu phẳng Cộng Cà Phê: Xanh Rêu Đậm (#1E3528) - Xanh Ô-liu (#4A5D23) - Đỏ Gạch (#A61C1C) - Kem Be (#FAF7F0 / #EAE1CE)
// Tuyệt đối không dùng gradient.
const SUBJECT_STYLES = {
  blue: {
    iconBg: 'bg-[#1E3528] text-[#FAF7F0] border-2 border-[#1E3528]',
    pill: 'bg-[#EAE1CE] text-[#1E3528] border border-[#C8B99B]',
    cta: 'text-[#1E3528]',
    accentBar: 'bg-[#1E3528]',
    Icon: Sigma,
  },
  violet: {
    iconBg: 'bg-[#A61C1C] text-[#FAF7F0] border-2 border-[#1E3528]',
    pill: 'bg-[#F8E2E2] text-[#A61C1C] border border-[#D9A3A3]',
    cta: 'text-[#A61C1C]',
    accentBar: 'bg-[#A61C1C]',
    Icon: Atom,
  },
  emerald: {
    iconBg: 'bg-[#4A5D23] text-[#FAF7F0] border-2 border-[#1E3528]',
    pill: 'bg-[#E5ECD8] text-[#2F3E12] border border-[#B8C79C]',
    cta: 'text-[#4A5D23]',
    accentBar: 'bg-[#4A5D23]',
    Icon: Grid3x3,
  },
  amber: {
    iconBg: 'bg-[#EAE1CE] text-[#1E3528] border-2 border-[#1E3528]',
    pill: 'bg-[#FAF7F0] text-[#5C6352] border border-[#C8B99B]',
    cta: 'text-[#1E3528]',
    accentBar: 'bg-[#C8B99B]',
    Icon: FlaskConical,
  },
  rose: {
    iconBg: 'bg-[#8C2323] text-[#FAF7F0] border-2 border-[#1E3528]',
    pill: 'bg-[#EAE1CE] text-[#8C2323] border border-[#C8B99B]',
    cta: 'text-[#8C2323]',
    accentBar: 'bg-[#8C2323]',
    Icon: Languages,
  },
};

const INSPIRATION_QUOTES = [
  {
    line1: '“Thương cha mẹ nên em cố gắng học',
    line2: 'Quyết nên người không phụ nghĩa mẹ cha”',
    anim: 'quote-anim-0',
  },
  {
    line1: '“Mỗi trang vở mở ra hôm nay',
    line2: 'Là một bước vững vàng cho ngày mai”',
    anim: 'quote-anim-1',
  },
  {
    line1: '“Đề khó không làm chùn bước chân',
    line2: 'Bền bỉ từng câu, ắt qua mùa thi lớn”',
    anim: 'quote-anim-2',
  },
  {
    line1: '“Học ở đâu cũng có thể giỏi',
    line2: 'Chỉ cần lòng kiên định không bỏ cuộc”',
    anim: 'quote-anim-3',
  },
];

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
  const [{ fileGroups, exams }, setExamStore] = useState(() => getLoadedExamSnapshot());
  const [loadingSubjectId, setLoadingSubjectId] = useState(null);
  const [focusedQuestionUid, setFocusedQuestionUid] = useState(null);
  const [showMobileNav, setShowMobileNav] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);

  const ensureSubjectExamsLoaded = useCallback(async (subjectId) => {
    if (!subjectId || subjectId === 'vip_mix') return;
    setLoadingSubjectId(subjectId);
    try {
      const snapshot = await loadSubjectExamData(subjectId);
      setExamStore(snapshot);
    } finally {
      setLoadingSubjectId((cur) => (cur === subjectId ? null : cur));
    }
  }, []);

  const ensureAllExamsLoaded = useCallback(async () => {
    const snapshot = await loadAllExamDataAsync();
    setExamStore(snapshot);
    return snapshot;
  }, []);

  const handlePrefetchSubject = useCallback((subjectId) => {
    preloadSubjectExamData(subjectId);
    // Preload sẵn chunk KaTeX + QuestionCard khi người dùng di chuột lên thẻ môn học
    import('./components/QuestionCard').catch(() => {});
  }, []);

  // null = đang ở Trang chủ chọn môn học; string = đã chọn 1 môn cụ thể
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [selectedTermId, setSelectedTermId] = useState('cuoi_ky');
  const [selectedFileKey, setSelectedFileKey] = useState('all');
  const [selectedExamUid, setSelectedExamUid] = useState('');

  const [mode, setMode] = useState('practice'); // 'practice' | 'exam'
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(70 * 60);
  const submitExamRef = useRef(null);

  const [statusFilter, setStatusFilter] = useState('all');
  const [chapterFilter, setChapterFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [autoShowSolution, setAutoShowSolution] = useState(true);
  const [globalShowSolutions, setGlobalShowSolutions] = useState(null);

  const [progress, setProgress] = useState(() => loadSavedProgress());
  const modeRef = useRef(mode);
  const userRef = useRef(null);
  modeRef.current = mode;

  // Câu truyền cảm hứng chuyển động mượt mà với nhiều hiệu ứng khác nhau
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [quoteFadingOut, setQuoteFadingOut] = useState(false);

  // Tài khoản, Xếp hạng & Đấu trường PK / PvP
  const [user, setUser] = useState(null);
  userRef.current = user;
  const [authReady, setAuthReady] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState('profile');
  const [pendingArena, setPendingArena] = useState(null); // 'pk' | 'pvp' | null
  const [showLeaderboardModal, setShowLeaderboardModal] = useState(false);
  const [showPkModal, setShowPkModal] = useState(false);
  const [initialPkCode, setInitialPkCode] = useState('');
  const [showPvpModal, setShowPvpModal] = useState(false);
  const [initialPvpCode, setInitialPvpCode] = useState('');
  const [showCoopModal, setShowCoopModal] = useState(false);
  const [initialCoopCode, setInitialCoopCode] = useState('');
  const [openNoAnModal, setOpenNoAnModal] = useState(false);
  const [showCatAiModal, setShowCatAiModal] = useState(false);
  const [showThemeStudioModal, setShowThemeStudioModal] = useState(false);
  const [publishedThemeState, setPublishedThemeState] = useState(() => loadLocalThemeState());
  const [previewThemeState, setPreviewThemeState] = useState(() => loadLocalThemePreview());
  const [customShopItems, setCustomShopItems] = useState(() => loadLocalCustomShopItems());
  const [chemistryAccess, setChemistryAccess] = useState(() => loadLocalChemistryAccess());
  const [quickWishPayload, setQuickWishPayload] = useState(null);
  const [showStreakShopModal, setShowStreakShopModal] = useState(false);
  const [streakShopInitialTab, setStreakShopInitialTab] = useState('streak');
  const [showCommunityModal, setShowCommunityModal] = useState(false);
  const [communityShareItem, setCommunityShareItem] = useState(null);
  const [showExamConfirmModal, setShowExamConfirmModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState(false);
  const [reportingQuestion, setReportingQuestion] = useState(null);
  const [reportReason, setReportReason] = useState('Sai đáp án');
  const [reportDetail, setReportDetail] = useState('');
  const [reportSending, setReportSending] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);
  const [vipExam, setVipExam] = useState(null);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });
  const effectiveThemeState = useMemo(() => {
    if (isAdminUser(user) && previewThemeState) return previewThemeState;
    return publishedThemeState;
  }, [user, previewThemeState, publishedThemeState]);
  const activeTheme = useMemo(() => resolveActiveTheme(effectiveThemeState), [effectiveThemeState]);
  const isSeasonal3ColMode = activeTheme?.layoutMode === 'seasonal_3col';
  const isTetTheme = activeTheme?.id === 'tet' || activeTheme?.cards?.decorStyle === 'tet';
  const isValentineTheme = activeTheme?.id === 'valentine' || activeTheme?.cards?.decorStyle === 'valentine';

  useEffect(() => {
    const unsub = subscribeSiteTheme(setPublishedThemeState);
    return () => unsub && unsub();
  }, []);

  const handleSetThemePreview = useCallback((nextPreview) => {
    setPreviewThemeState(nextPreview);
    saveLocalThemePreview(nextPreview);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark-mode', darkMode);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [darkMode]);

  const deepLinkCheckedRef = useRef(false);

  useEffect(() => {
    const unsub = subscribeCurrentUser((profile) => {
      setUser(profile);
      setAuthReady(true);
    });
    return () => unsub && unsub();
  }, []);

  useEffect(() => {
    const unsub = subscribeCustomShopItems(setCustomShopItems);
    return () => unsub && unsub();
  }, []);

  // Đồng bộ quyền truy cập môn Hóa đại cương (mặc định tạm ẩn, Admin bật chia sẻ hoặc cấp quyền từng Gmail)
  useEffect(() => {
    const unsub = subscribeChemistryAccess(setChemistryAccess);
    return () => unsub && unsub();
  }, []);

  const canViewChemistry = useMemo(
    () => canAccessChemistry(user, chemistryAccess),
    [user, chemistryAccess]
  );

  const visibleSubjects = useMemo(
    () => SUBJECTS.filter((s) => s.id !== 'hoa_dai_cuong' || canViewChemistry),
    [canViewChemistry]
  );

  // Ghi nhận khách truy cập ẩn danh (chưa đăng nhập Google) để Admin theo dõi
  useEffect(() => {
    if (!authReady) return;
    trackAnonymousVisit(user);
  }, [authReady, user?.isGoogle]);

  // Nạp đủ dữ liệu tất cả các môn khi mở Đấu trường PK / PvP / Hợp sức
  useEffect(() => {
    if (showPkModal || showPvpModal || showCoopModal) {
      ensureAllExamsLoaded();
    }
  }, [showPkModal, showPvpModal, showCoopModal, ensureAllExamsLoaded]);

  // Cổng đăng nhập trước khi vào PK 1v1 hoặc PvP nhiều người để tránh đè cửa sổ
  const handleRequestPk = useCallback(
    (roomCode = '') => {
      ensureAllExamsLoaded();
      if (roomCode) setInitialPkCode(roomCode.toUpperCase());
      if (!user) {
        setPendingArena('pk');
        setShowAuthModal(true);
      } else {
        setShowPkModal(true);
      }
    },
    [user, ensureAllExamsLoaded]
  );

  const handleRequestPvp = useCallback(
    (roomCode = '') => {
      ensureAllExamsLoaded();
      if (roomCode) setInitialPvpCode(roomCode.toUpperCase());
      if (!user) {
        setPendingArena('pvp');
        setShowAuthModal(true);
      } else {
        setShowPvpModal(true);
      }
    },
    [user, ensureAllExamsLoaded]
  );

  const handleRequestCoop = useCallback(
    (roomCode = '') => {
      ensureAllExamsLoaded();
      if (roomCode) setInitialCoopCode(roomCode.toUpperCase());
      if (!user) {
        setPendingArena('coop');
        setShowAuthModal(true);
      } else {
        setShowCoopModal(true);
      }
    },
    [user, ensureAllExamsLoaded]
  );

  // Tự mở phòng PK, PvP hoặc Hợp sức từ link mời (?pk=CODE, ?pvp=CODE, ?coop=CODE)
  useEffect(() => {
    if (!authReady || deepLinkCheckedRef.current) return;
    deepLinkCheckedRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const pkCode = params.get('pk');
    const pvpCode = params.get('pvp');
    const coopCode = params.get('coop');
    if (pkCode) {
      setInitialPkCode(pkCode.toUpperCase());
      if (user) {
        setShowPkModal(true);
      } else {
        setPendingArena('pk');
        setShowAuthModal(true);
      }
    } else if (pvpCode) {
      setInitialPvpCode(pvpCode.toUpperCase());
      if (user) {
        setShowPvpModal(true);
      } else {
        setPendingArena('pvp');
        setShowAuthModal(true);
      }
    } else if (coopCode) {
      setInitialCoopCode(coopCode.toUpperCase());
      if (user) {
        setShowCoopModal(true);
      } else {
        setPendingArena('coop');
        setShowAuthModal(true);
      }
    }
  }, [authReady, user]);

  // Chuyển đổi câu truyền cảm hứng mượt mà ở Trang chủ
  const switchQuoteTo = useCallback((nextIdx) => {
    setQuoteFadingOut(true);
    setTimeout(() => {
      setQuoteIdx(nextIdx);
      setQuoteFadingOut(false);
    }, 220);
  }, []);

  useEffect(() => {
    if (selectedSubjectId) return;
    const timer = setInterval(() => {
      setQuoteFadingOut(true);
      setTimeout(() => {
        setQuoteIdx((prev) => (prev + 1) % INSPIRATION_QUOTES.length);
        setQuoteFadingOut(false);
      }, 220);
    }, 5800);
    return () => clearInterval(timer);
  }, [selectedSubjectId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors
    }
  }, [progress]);

  const activeSubject = useMemo(() => {
    if (selectedSubjectId === 'vip_mix' && vipExam) {
      return {
        id: 'vip_mix',
        name: 'Bộ Đề Tổng Hợp VIP',
        description: '25 câu trắc nghiệm tổng lực trộn ngẫu nhiên từ tất cả các môn đại cương',
        accent: 'amber',
      };
    }
    return SUBJECTS.find((s) => s.id === selectedSubjectId) || null;
  }, [selectedSubjectId, vipExam]);

  const termFileGroups = useMemo(
    () =>
      selectedSubjectId && selectedSubjectId !== 'vip_mix'
        ? fileGroups.filter((g) => g.subjectId === selectedSubjectId && g.termId === selectedTermId)
        : [],
    [fileGroups, selectedSubjectId, selectedTermId]
  );

  const termExams = useMemo(() => {
    if (selectedSubjectId === 'vip_mix' && vipExam) return [vipExam];
    return selectedSubjectId
      ? exams.filter((e) => e.subjectId === selectedSubjectId && e.termId === selectedTermId)
      : [];
  }, [exams, selectedSubjectId, selectedTermId, vipExam]);

  const visibleExams = useMemo(() => {
    if (selectedSubjectId === 'vip_mix' && vipExam) return [vipExam];
    if (selectedFileKey === 'all') return termExams;
    return termExams.filter((e) => e.fileKey === selectedFileKey);
  }, [termExams, selectedFileKey, selectedSubjectId, vipExam]);

  const activeExam = useMemo(() => {
    if (selectedSubjectId === 'vip_mix' && vipExam) return vipExam;
    return visibleExams.find((e) => e.uid === selectedExamUid) || visibleExams[0] || null;
  }, [visibleExams, selectedExamUid, selectedSubjectId, vipExam]);

  // Ghi nhận thời gian học thực tế (Thi thử: mỗi 15s; Ôn tập: mỗi 30s) để học lâu leo lên nhiều cấp độ
  useEffect(() => {
    if (!activeExam || !selectedSubjectId || !user) return;
    if (mode === 'exam' && examSubmitted) return;
    const stepSeconds = mode === 'exam' ? 15 : 30;
    const id = setInterval(() => {
      if (document.hidden) return;
      recordUserStats(userRef.current, { deltaStudySeconds: stepSeconds }).then((u) => {
        if (u) setUser(u);
      });
    }, stepSeconds * 1000);
    return () => clearInterval(id);
  }, [mode, examSubmitted, activeExam?.uid, selectedSubjectId, Boolean(user)]);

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

  // Đặt lại trạng thái khi đổi đề thi
  useEffect(() => {
    setExamSubmitted(false);
    setGlobalShowSolutions(null);
    setChapterFilter('all');
    setStatusFilter('all');
    setSearchQuery('');
    if (activeExam) {
      setTimeLeft((activeExam.duration || 70) * 60);
    }
  }, [activeExam?.uid]);

  // Đếm ngược giờ Thi thử và tự động nộp bài khi về 00:00 (tránh race condition khi vừa bấm sang Thi thử)
  useEffect(() => {
    if (mode !== 'exam' || examSubmitted || !activeExam || !selectedSubjectId) return;
    const id = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setTimeout(() => {
            if (submitExamRef.current) submitExamRef.current();
          }, 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [mode, examSubmitted, activeExam?.uid, selectedSubjectId]);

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
    const qLower = deferredSearchQuery.trim().toLowerCase();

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
        const hay = q.searchHaystack || `câu ${q.number} ${q.question} ${(q.options || []).join(' ')}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }

      return true;
    });
  }, [activeExam, progress, statusFilter, chapterFilter, deferredSearchQuery]);

  const handleOpenSubject = useCallback(
    (subjectId) => {
      setSelectedSubjectId(subjectId);
      setShowMobileNav(false);
      const termStats = EXAM_STATS[subjectId]?.terms;
      const hasFinal = termStats
        ? (termStats.cuoi_ky || 0) > 0
        : exams.some((e) => e.subjectId === subjectId && e.termId === 'cuoi_ky');
      const hasMid = termStats
        ? (termStats.giua_ky || 0) > 0
        : exams.some((e) => e.subjectId === subjectId && e.termId === 'giua_ky');
      setSelectedTermId(hasFinal || !hasMid ? 'cuoi_ky' : 'giua_ky');
      ensureSubjectExamsLoaded(subjectId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [exams, ensureSubjectExamsLoaded]
  );

  const handleLaunchVipExam = useCallback(async () => {
    const { exams: allExams } = await ensureAllExamsLoaded();
    const pool = [];
    for (const ex of allExams) {
      for (const q of ex.questions || []) {
        if (q.type === 'trac_nghiem' && Array.isArray(q.options) && q.options.length >= 2) {
          pool.push(q);
        }
      }
    }
    if (pool.length === 0) return;
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, 25);
    const vipQuestions = shuffled.map((q, idx) => ({
      ...q,
      uid: `vip_${Date.now().toString(36)}_${idx}`,
      number: idx + 1,
    }));
    const generated = {
      uid: `vip_exam_${Date.now().toString(36)}`,
      subjectId: 'vip_mix',
      termId: 'cuoi_ky',
      fileKey: 'vip',
      exam_title: 'Đề Tổng Hợp VIP — 25 Câu Liên Môn',
      title: 'Đề Tổng Hợp VIP — 25 Câu Liên Môn',
      subtitle: 'Trộn ngẫu nhiên từ Giải tích 1, Vật lý 1, Đại số tuyến tính & Anh văn 1',
      duration: 45,
      questions: vipQuestions,
      theorySections: [],
    };
    setVipExam(generated);
    setSelectedSubjectId('vip_mix');
    setSelectedExamUid(generated.uid);
    setMode('practice');
    setExamSubmitted(false);
    setStatusFilter('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [ensureAllExamsLoaded]);

  const handleSelectOption = useCallback(
    (qUid, optionKey, correctAnswer) => {
      const isNowCorrect = optionKey === correctAnswer;
      const isPractice = modeRef.current === 'practice';
      const currentUser = userRef.current;

      setProgress((prev) => {
        const wasAnswered = Boolean(prev[qUid]?.selected);
        const wasAlreadyRewarded = Boolean(prev[qUid]?.rewarded);
        const nextProgress = {
          ...prev,
          [qUid]: {
            ...prev[qUid],
            selected: optionKey,
            isCorrect: isNowCorrect,
            rewarded: wasAlreadyRewarded || (isPractice && isNowCorrect),
          },
        };

        if (currentUser && (!wasAnswered || (isPractice && isNowCorrect && !wasAlreadyRewarded))) {
          // Kiểm tra điều kiện mở khóa Huy hiệu hoàn thành 100% ngân hàng môn học
          const vl1Qs = exams.filter((e) => e.subjectId === 'vat_ly_1').flatMap((e) => e.questions);
          const gt1Qs = exams.filter((e) => e.subjectId === 'giai_tich_1').flatMap((e) => e.questions);
          const vl1Completed = vl1Qs.length > 0 && vl1Qs.every((q) => Boolean(nextProgress[q.uid]?.selected));
          const gt1Completed = gt1Qs.length > 0 && gt1Qs.every((q) => Boolean(nextProgress[q.uid]?.selected));
          const totalLocalAnswered = Object.values(nextProgress).filter((r) => Boolean(r?.selected)).length;
          const badgeFlags = { vl1Completed, gt1Completed, totalLocalAnswered };

          (async () => {
            let u = currentUser;
            if (isPractice && isNowCorrect && !wasAlreadyRewarded) {
              const updatedStats = await recordUserStats(u, {
                deltaScore: POINTS.PRACTICE_CORRECT,
                extraBadgeFlags: badgeFlags,
              });
              if (updatedStats) u = updatedStats;
            }
            if (!wasAnswered) {
              const updatedDaily = await recordDailyQuestionActivity(u, 1, badgeFlags);
              if (updatedDaily) u = updatedDaily;
            }
            if (u) setUser(u);
          })();
        }

        return nextProgress;
      });
    },
    [exams]
  );

  const startExamModeNow = useCallback(() => {
    setShowExamConfirmModal(false);
    setExamSubmitted(false);
    setStatusFilter('all');
    setGlobalShowSolutions(false);
    setTimeLeft(((activeExam?.duration) || 70) * 60);
    setMode('exam');
  }, [activeExam]);

  const handleSwitchMode = (nextMode) => {
    if (nextMode === mode) return;
    if (nextMode === 'exam') {
      setShowExamConfirmModal(true);
      return;
    }
    setExamSubmitted(false);
    setStatusFilter('all');
    setGlobalShowSolutions(null);
    setMode('practice');
  };

  const handleSubmitExam = () => {
    setExamSubmitted(true);
    if (user && activeExam) {
      const mcqQuestions = activeExam.questions.filter((q) => q.type === 'trac_nghiem');
      const correctCount = mcqQuestions.filter((q) => progress[q.uid]?.selected === q.answer).length;
      const examScore10 = mcqQuestions.length > 0 ? Math.round((correctCount / mcqQuestions.length) * 100) / 10 : 0;
      recordUserStats(user, {
        deltaScore: correctCount * POINTS.EXAM_CORRECT,
        extraBadgeFlags: { examScore10 },
      }).then((u) => {
        if (u) setUser(u);
      });
    }
  };
  submitExamRef.current = handleSubmitExam;

  const handleClearAnswer = useCallback((qUid) => {
    setProgress((prev) => {
      const next = { ...prev };
      if (!next[qUid]) return prev;
      const { selected, isCorrect, essayStatus, ...rest } = next[qUid];
      if (Object.keys(rest).length === 0) delete next[qUid];
      else next[qUid] = rest;
      return next;
    });
  }, []);

  const handleMarkEssay = useCallback((qUid, status) => {
    setProgress((prev) => ({
      ...prev,
      [qUid]: {
        ...prev[qUid],
        essayStatus: status,
      },
    }));
  }, []);

  const handleToggleFlag = useCallback((qUid) => {
    setProgress((prev) => ({
      ...prev,
      [qUid]: {
        ...prev[qUid],
        flagged: !prev[qUid]?.flagged,
      },
    }));
  }, []);

  const handleOpenReportQuestion = useCallback((question) => {
    setReportingQuestion(question);
    setReportReason('Sai đáp án');
    setReportDetail('');
    setReportSuccess(false);
  }, []);

  const handleShareQuestionToChat = useCallback(
    (question) => {
      setCommunityShareItem({
        subjectId: activeSubject?.id || selectedSubjectId || 'giai_tich_1',
        subjectName: activeSubject?.name || 'Đại cương',
        examTitle: activeExam?.exam_title || activeExam?.title || 'Đề ôn tập',
        questionNumber: question.number,
        snippet: String(question.question || '').replace(/\s+/g, ' ').trim().slice(0, 140),
      });
      setShowCommunityModal(true);
    },
    [activeSubject, activeExam, selectedSubjectId]
  );

  const handleSubmitQuestionReport = async (e) => {
    e.preventDefault();
    if (!reportingQuestion || reportSending) return;
    setReportSending(true);
    try {
      await submitQuestionReport({
        subjectName: activeSubject?.name || '',
        examTitle: activeExam?.title || '',
        questionNumber: reportingQuestion.number,
        questionUid: reportingQuestion.uid,
        questionSnippet: reportingQuestion.question || '',
        reason: reportReason,
        detail: reportDetail,
        reporterName: user?.displayName || 'Khách ẩn danh',
        reporterEmail: user?.email || '',
      });
      setReportSuccess(true);
      setTimeout(() => {
        setReportingQuestion(null);
        setReportSuccess(false);
      }, 1400);
    } finally {
      setReportSending(false);
    }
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

  const scrollToQuestion = useCallback((qUid) => {
    setFocusedQuestionUid(qUid);
    const el = document.getElementById(`q-${qUid}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // Tự động đồng bộ câu đang tập trung (focus) khi đổi đề hoặc đổi bộ lọc
  useEffect(() => {
    if (!selectedSubjectId || filteredQuestions.length === 0) {
      setFocusedQuestionUid(null);
      return;
    }
    setFocusedQuestionUid((prev) =>
      prev && filteredQuestions.some((q) => q.uid === prev) ? prev : filteredQuestions[0].uid
    );
  }, [selectedSubjectId, activeExam?.uid, filteredQuestions]);

  // Hiện nút Lên đầu trang khi cuộn xuống sâu trong màn hình làm bài
  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 420);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Phím tắt làm bài nhanh trên máy tính: A-D / 1-4 chọn đáp án, ← / → (hoặc J/K) chuyển câu, F đánh dấu ôn lại
  useEffect(() => {
    if (!selectedSubjectId || !activeExam || filteredQuestions.length === 0) return;
    const hasBlockingModal =
      showAuthModal ||
      showLeaderboardModal ||
      showPkModal ||
      showPvpModal ||
      showCoopModal ||
      showStreakShopModal ||
      showExamConfirmModal ||
      openNoAnModal ||
      showCatAiModal ||
      showThemeStudioModal ||
      showMobileNav ||
      Boolean(reportingQuestion);
    if (hasBlockingModal) return;

    const handleKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;

      const curIndex = Math.max(
        0,
        filteredQuestions.findIndex((q) => q.uid === focusedQuestionUid)
      );
      const currentQ = filteredQuestions[curIndex];
      if (!currentQ) return;

      const key = e.key.toLowerCase();

      if (e.key === 'ArrowRight' || key === 'j') {
        const nextQ = filteredQuestions[Math.min(filteredQuestions.length - 1, curIndex + 1)];
        if (nextQ && nextQ.uid !== currentQ.uid) {
          e.preventDefault();
          scrollToQuestion(nextQ.uid);
        }
        return;
      }

      if (e.key === 'ArrowLeft' || key === 'k') {
        const prevQ = filteredQuestions[Math.max(0, curIndex - 1)];
        if (prevQ && prevQ.uid !== currentQ.uid) {
          e.preventDefault();
          scrollToQuestion(prevQ.uid);
        }
        return;
      }

      if (key === 'f') {
        e.preventDefault();
        handleToggleFlag(currentQ.uid);
        return;
      }

      if (currentQ.type === 'trac_nghiem' && Array.isArray(currentQ.options) && currentQ.options.length > 0) {
        if (mode === 'exam' && examSubmitted) return;
        const digitMap = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
        if (Object.prototype.hasOwnProperty.call(digitMap, key)) {
          const optIdx = digitMap[key];
          if (optIdx < currentQ.options.length) {
            const parsed = parseOption(currentQ.options[optIdx], optIdx);
            if (parsed?.key) {
              e.preventDefault();
              handleSelectOption(currentQ.uid, parsed.key, currentQ.answer);
            }
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    selectedSubjectId,
    activeExam,
    filteredQuestions,
    focusedQuestionUid,
    mode,
    examSubmitted,
    showAuthModal,
    showLeaderboardModal,
    showPkModal,
    showPvpModal,
    showCoopModal,
    showStreakShopModal,
    showExamConfirmModal,
    openNoAnModal,
    showCatAiModal,
    showThemeStudioModal,
    showMobileNav,
    reportingQuestion,
    scrollToQuestion,
    handleSelectOption,
    handleToggleFlag,
  ]);

  const focusedQuestion = useMemo(() => {
    if (!activeExam || !selectedSubjectId) return null;
    if (focusedQuestionUid) {
      const found = activeExam.questions.find((q) => q.uid === focusedQuestionUid);
      if (found) return found;
    }
    return filteredQuestions[0] || activeExam.questions[0] || null;
  }, [activeExam, selectedSubjectId, focusedQuestionUid, filteredQuestions]);

  const activeTerm = TERMS.find((t) => t.id === selectedTermId) || TERMS[1];
  const progressPercent = stats.total > 0 ? Math.round((stats.answered / stats.total) * 100) : 0;
  const accuracyPercent = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
  const currentQuote = INSPIRATION_QUOTES[quoteIdx] || INSPIRATION_QUOTES[0];

  return (
    <div
      style={{ backgroundColor: darkMode ? undefined : activeTheme?.colors?.pageBg || '#F4EFE2' }}
      className="relative min-h-screen bg-[#F4EFE2] text-[#1F241D]"
    >
      {/* Thanh báo Admin đang bật chế độ xem thử giao diện */}
      {isAdminUser(user) && previewThemeState && (
        <div className="relative z-50 flex flex-wrap items-center justify-center gap-3 border-b-2 border-[#1E3528] bg-[#F6CE46] px-4 py-1.5 text-xs font-extrabold text-[#1E3528]">
          <span>👁️ Bạn đang XEM THỬ giao diện "{activeTheme?.name}" (chỉ mình Admin thấy).</span>
          <button
            type="button"
            onClick={() => setShowThemeStudioModal(true)}
            className="rounded-lg border border-[#1E3528] bg-[#FAF7F0] px-2.5 py-0.5 text-[11px] font-black hover:bg-[#EAE1CE]"
          >
            Mở Studio chỉnh tiếp
          </button>
          <button
            type="button"
            onClick={() => handleSetThemePreview(null)}
            className="rounded-lg border border-[#1E3528] bg-[#A61C1C] px-2.5 py-0.5 text-[11px] font-black text-[#FAF7F0] hover:bg-[#8E1616]"
          >
            Thoát xem thử
          </button>
        </div>
      )}

      {/* Nền & hiệu ứng trang trí theo sự kiện (tách riêng trong src/themes/) */}
      <SeasonalBackground theme={activeTheme} />

      {/* Banner sự kiện lớn phía trên thanh điều hướng — Click vào bé Mèo để mở Gia sư AI */}
      <SeasonalHeaderBanner theme={activeTheme} onOpenCatAi={() => setShowCatAiModal(true)} />

      {/* Top Header — Nền Kem Giấy phẳng, viền Xanh Rêu Cộng / Đỏ Tết / Nâu Hồng Valentine */}
      <header
        className={`sticky top-0 z-40 border-b-2 ${
          isValentineTheme
            ? 'border-[#5C1D2E] bg-[#FFF8F9]'
            : 'border-[#1E3528] bg-[#FAF7F0]'
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setSelectedSubjectId(null)}
            className="group flex items-center gap-3 text-left transition"
            title="Về trang chọn môn học"
          >
            <div
              className={`relative flex h-10 w-10 items-center justify-center rounded-lg border-2 text-xl font-bold transition-transform duration-200 group-hover:-translate-y-0.5 ${
                isTetTheme
                  ? 'border-[#5C1D12] bg-[#B91C1C] text-[#F6CE46]'
                  : isValentineTheme
                    ? 'border-[#5C1D2E] bg-[#B91C4A] text-[#FFF5F7]'
                    : 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
              }`}
            >
              {isValentineTheme ? '♥' : '∫'}
              <span
                className={`absolute -bottom-1 left-1.5 right-1.5 h-1 rounded-full ${
                  isTetTheme
                    ? 'bg-[#F6CE46]'
                    : isValentineTheme
                      ? 'bg-[#F472B6]'
                      : 'bg-[#A61C1C]'
                }`}
              />
            </div>
            <div>
              <span
                className={`font-display block text-lg font-bold uppercase tracking-wider sm:text-xl ${
                  isTetTheme
                    ? 'text-[#7F1D1D]'
                    : isValentineTheme
                      ? 'text-[#6B162C]'
                      : 'text-[#1E3528]'
                }`}
              >
                Ở đâu học cũng giỏi
              </span>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {/* Nút PK 1v1 — Đỏ Gạch Cộng / Đỏ Vàng Tết / Đỏ Dâu Valentine */}
            <button
              type="button"
              onClick={() => handleRequestPk('')}
              className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wide transition hover:-translate-y-0.5 active:translate-y-0 ${
                isTetTheme
                  ? 'border-[#5C1D12] bg-[#B91C1C] text-[#FEF3C7] shadow-[2px_2px_0px_#5C1D12] hover:bg-[#991B1B]'
                  : isValentineTheme
                    ? 'border-[#5C1D2E] bg-[#B91C4A] text-[#FFF5F7] shadow-[2px_2px_0px_#5C1D2E] hover:bg-[#9F1239]'
                    : 'border-[#1E3528] bg-[#A61C1C] text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] hover:bg-[#8E1616]'
              }`}
            >
              <Swords className={`h-3.5 w-3.5 ${isTetTheme ? 'text-[#F6CE46]' : isValentineTheme ? 'text-[#FBCFE8]' : ''}`} />
              <span>PK 1v1</span>
            </button>

            {/* Nút PvP (10) — Vàng Kim Tết / Hồng Đỏ Valentine / Xanh Ô-liu Cộng */}
            <button
              type="button"
              onClick={() => handleRequestPvp('')}
              className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wide transition hover:-translate-y-0.5 active:translate-y-0 ${
                isTetTheme
                  ? 'border-[#5C1D12] bg-[#D97706] text-[#FFFBEB] shadow-[2px_2px_0px_#5C1D12] hover:bg-[#B45309]'
                  : isValentineTheme
                    ? 'border-[#5C1D2E] bg-[#C83254] text-[#FFF5F7] shadow-[2px_2px_0px_#5C1D2E] hover:bg-[#AD2544]'
                    : 'border-[#1E3528] bg-[#4A5D23] text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] hover:bg-[#3B4B1B]'
              }`}
              title="Phòng PvP tối đa 10 người (không tính xếp hạng)"
            >
              <Users className={`h-3.5 w-3.5 ${isTetTheme ? 'text-[#FEF08A]' : isValentineTheme ? 'text-[#FBCFE8]' : ''}`} />
              <span>PvP (10)</span>
            </button>

            {/* Nút Hợp sức (5) — Đỏ Son Tết / Đỏ Rượu Valentine / Xanh Rêu Hợp Tác */}
            <button
              type="button"
              onClick={() => handleRequestCoop('')}
              className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-extrabold uppercase tracking-wide transition hover:-translate-y-0.5 active:translate-y-0 ${
                isTetTheme
                  ? 'border-[#5C1D12] bg-[#991B1B] text-[#FDE047] shadow-[2px_2px_0px_#5C1D12] hover:bg-[#7F1D1D]'
                  : isValentineTheme
                    ? 'border-[#5C1D2E] bg-[#881337] text-[#FDE047] shadow-[2px_2px_0px_#5C1D2E] hover:bg-[#6B162C]'
                    : 'border-[#1E3528] bg-[#2E5A36] text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] hover:bg-[#23472A]'
              }`}
              title="Hợp sức nhóm tối đa 5 người cùng làm bài — Tính điểm Rank Hợp Tác riêng!"
            >
              <span>{isValentineTheme ? '❤️' : '🤝'}</span>
              <span>Hợp sức (5)</span>
            </button>

            {/* Bảng xếp hạng */}
            <button
              type="button"
              onClick={() => setShowLeaderboardModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-bold transition ${
                isTetTheme
                  ? 'border-[#5C1D12] bg-[#FEF3C7] text-[#7F1D1D] hover:bg-[#FDE68A]'
                  : isValentineTheme
                    ? 'border-[#5C1D2E] bg-[#FCE7F3] text-[#881337] hover:bg-[#FBCFE8]'
                    : 'border-[#1E3528] bg-[#EAE1CE] text-[#1E3528] hover:bg-[#DFD3BA]'
              }`}
            >
              <Trophy className={`h-3.5 w-3.5 ${isTetTheme ? 'text-[#B91C1C]' : isValentineTheme ? 'text-[#E11D48]' : 'text-[#A61C1C]'}`} />
              <span className="hidden sm:inline">Xếp hạng</span>
            </button>

            {/* Cộng đồng: Chat Thế Giới, Kết bạn & Chia sẻ bài */}
            <button
              type="button"
              onClick={() => {
                setCommunityShareItem(null);
                setShowCommunityModal(true);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-1.5 text-xs font-extrabold transition ${
                isTetTheme
                  ? 'border-[#5C1D12] bg-[#FAF7F0] text-[#7F1D1D] hover:bg-[#FEF3C7]'
                  : isValentineTheme
                    ? 'border-[#5C1D2E] bg-[#FFF5F7] text-[#881337] hover:bg-[#FCE7F3]'
                    : 'border-[#1E3528] bg-[#FAF7F0] text-[#1E3528] hover:bg-[#EAE1CE]'
              }`}
              title="Chat Thế Giới, Kết bạn, Nhắn tin riêng & Chia sẻ bài học (có AI kiểm duyệt)"
            >
              <span>{isValentineTheme ? '💗' : '💬'}</span>
              <span className="hidden md:inline">Cộng đồng</span>
            </button>

            {/* Chuỗi ngày học & Nhiệm vụ ngày */}
            {(() => {
              const dailyState = getDailyProgressState(user);
              const hasClaimableQuest = DAILY_QUESTS.some(
                (q) => dailyState.dailyQuestionsToday >= q.target && !dailyState.dailyClaimedQuests.includes(q.id)
              );
              return (
                <button
                  type="button"
                  onClick={() => {
                    setStreakShopInitialTab('streak');
                    setShowStreakShopModal(true);
                  }}
                  className={`relative inline-flex items-center gap-1 rounded-lg border-2 bg-[#FFF2E5] px-2.5 py-1.5 text-xs font-extrabold text-[#C2410C] transition hover:bg-[#FDE4CA] ${
                    isTetTheme
                      ? 'border-[#5C1D12]'
                      : isValentineTheme
                        ? 'border-[#5C1D2E]'
                        : 'border-[#1E3528]'
                  }`}
                  title="Chuỗi ngày học liên tiếp (Daily Streak) & Nhiệm vụ ngày"
                >
                  <Flame className="h-3.5 w-3.5 text-[#D9531E]" />
                  <span>{dailyState.currentStreak}</span>
                  {hasClaimableQuest && (
                    <span className="absolute -right-1 -top-1 flex h-2.5 w-2.5 rounded-full border border-[#FAF7F0] bg-[#A61C1C]" />
                  )}
                </button>
              );
            })()}

            {/* Cửa hàng đổi thưởng (Point Shop) */}
            <button
              type="button"
              onClick={() => {
                setStreakShopInitialTab('shop');
                setShowStreakShopModal(true);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-1.5 text-xs font-bold transition ${
                isTetTheme
                  ? 'border-[#5C1D12] bg-[#FEF3C7] text-[#7F1D1D] hover:bg-[#FDE68A]'
                  : isValentineTheme
                    ? 'border-[#5C1D2E] bg-[#FCE7F3] text-[#881337] hover:bg-[#FBCFE8]'
                    : 'border-[#1E3528] bg-[#E5ECD8] text-[#1E3528] hover:bg-[#D7E3C3]'
              }`}
              title="Cửa hàng Đổi thưởng (Khung Avatar, Danh hiệu BXH & Đề VIP)"
            >
              <ShoppingBag className={`h-3.5 w-3.5 ${isTetTheme ? 'text-[#B91C1C]' : isValentineTheme ? 'text-[#BE185D]' : 'text-[#4A5D23]'}`} />
              <span className="hidden md:inline">Cửa hàng</span>
            </button>

            {/* Nút Chế độ Nền tối (Dark Mode) */}
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border-2 bg-[#FAF7F0] transition ${
                isTetTheme
                  ? 'border-[#5C1D12] text-[#B91C1C] hover:bg-[#FEF3C7]'
                  : isValentineTheme
                    ? 'border-[#5C1D2E] text-[#B91C4A] hover:bg-[#FCE7F3]'
                    : 'border-[#1E3528] text-[#1E3528] hover:bg-[#EAE1CE]'
              }`}
              title={darkMode ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang Chế độ Nền tối (Dark Mode)'}
              aria-label="Chuyển chế độ Sáng/Tối"
            >
              {darkMode ? (
                <Sun className="h-4 w-4 text-[#E8A317]" />
              ) : (
                <Moon className={`h-4 w-4 ${isTetTheme ? 'text-[#B91C1C]' : isValentineTheme ? 'text-[#B91C4A]' : 'text-[#1E3528]'}`} />
              )}
            </button>

            {/* Nút Quản trị nhanh & Tùy biến Giao Diện — CHỈ HIỆN VỚI ADMIN (duncar1804@gmail.com) */}
            {isAdminUser(user) && (
              <>
                <button
                  type="button"
                  onClick={() => setShowThemeStudioModal(true)}
                  className={`inline-flex items-center gap-1 rounded-lg border-2 px-2.5 py-1.5 text-xs font-black uppercase tracking-wide transition hover:-translate-y-0.5 ${
                    isTetTheme
                      ? 'border-[#5C1D12] bg-[#FEF3C7] text-[#7F1D1D] shadow-[2px_2px_0px_#5C1D12] hover:bg-[#FDE68A]'
                      : isValentineTheme
                        ? 'border-[#5C1D2E] bg-[#FADCE4] text-[#6B162C] shadow-[2px_2px_0px_#5C1D2E] hover:bg-[#FBCFE8]'
                        : 'border-[#1E3528] bg-[#E5ECD8] text-[#1E3528] shadow-[2px_2px_0px_#1E3528] hover:bg-[#D5E4C1]'
                  }`}
                  title="Admin Studio: Đổi sự kiện (Noel, Tết, Valentine...), thay hình nền, mèo & các thành phần"
                >
                  <Palette className="h-3.5 w-3.5 text-[#B91C1C]" />
                  <span className="hidden sm:inline">Giao diện</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPendingArena(null);
                    setAuthInitialTab('admin');
                    setShowAuthModal(true);
                  }}
                  className={`inline-flex items-center gap-1 rounded-lg border-2 bg-[#F6CE46] px-2.5 py-1.5 text-xs font-black uppercase tracking-wide transition hover:-translate-y-0.5 ${
                    isTetTheme
                      ? 'border-[#5C1D12] text-[#7F1D1D] shadow-[2px_2px_0px_#5C1D12]'
                      : isValentineTheme
                        ? 'border-[#5C1D2E] text-[#6B162C] shadow-[2px_2px_0px_#5C1D2E]'
                        : 'border-[#1E3528] text-[#1E3528] shadow-[2px_2px_0px_#1E3528]'
                  }`}
                  title="Bảng điều khiển Admin (Lượt truy cập, Gmail & Duyệt lời chúc)"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#B91C1C]" />
                  <span>Admin</span>
                </button>
              </>
            )}

            {/* Hồ sơ / Đăng nhập */}
            <button
              type="button"
              onClick={() => {
                setPendingArena(null);
                setAuthInitialTab('profile');
                setShowAuthModal(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E3528] bg-[#FAF7F0] px-2.5 py-1.5 text-xs font-bold text-[#1E3528] transition hover:bg-[#EAE1CE]"
            >
              {user ? (
                <>
                  <UserAvatar user={user} size="xs" />
                  <span className="max-w-[95px] truncate">{user.displayName}</span>
                  <span className="hidden rounded border border-[#1E3528]/30 bg-[#E5ECD8] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1E3528] sm:inline">
                    Lv.{getStudyLevel(user.studySeconds).level}
                  </span>
                  <span className="rounded border border-[#1E3528]/30 bg-[#EAE1CE] px-1.5 py-0.5 text-[10px] font-extrabold text-[#1E3528]">
                    {getRankTier(user.score).emoji} {user.score || 0}đ
                  </span>
                </>
              ) : (
                <>
                  <UserCircle2 className="h-4 w-4 text-[#1E3528]" />
                  <span>Đăng nhập</span>
                </>
              )}
            </button>

            {selectedSubjectId && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setEditingRoom(false);
                    setSelectedSubjectId(null);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#C8B99B] bg-[#F4EFE2] px-3 py-1.5 text-xs font-bold text-[#1E3528] transition hover:border-[#1E3528]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Chọn môn</span>
                </button>

                {/* Nút Edit Phòng — Dán, di chuyển, xoay, phóng to/thu nhỏ & chỉnh độ mờ sticker */}
                <button
                  type="button"
                  onClick={() => setEditingRoom((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-1.5 text-xs font-extrabold transition ${
                    editingRoom
                      ? 'border-[#1E3528] bg-[#F6CE46] text-[#1E3528] shadow-[2px_2px_0px_#1E3528]'
                      : 'border-[#1E3528] bg-[#E5ECD8] text-[#1E3528] hover:bg-[#D7E3C3]'
                  }`}
                  title="Trang trí phòng ôn tập bằng sticker (di chuyển, xoay, phóng to/thu nhỏ, chỉnh độ mờ, tải ảnh từ máy)"
                >
                  <span>🎨</span>
                  <span>{editingRoom ? 'Đang Edit Phòng' : 'Edit Phòng'}</span>
                </button>

                <div className="inline-flex rounded-lg border-2 border-[#1E3528] bg-[#EAE1CE] p-0.5">
                  <button
                    type="button"
                    onClick={() => handleSwitchMode('practice')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold transition ${
                      mode === 'practice'
                        ? 'bg-[#1E3528] text-[#FAF7F0]'
                        : 'text-[#3E4537] hover:text-[#1E3528]'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Ôn tập
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchMode('exam')}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold transition ${
                      mode === 'exam'
                        ? 'bg-[#A61C1C] text-[#FAF7F0]'
                        : 'text-[#3E4537] hover:text-[#1E3528]'
                    }`}
                  >
                    <GraduationCap className="h-3.5 w-3.5" />
                    Thi thử
                  </button>
                </div>

                {mode === 'exam' && activeExam && (
                  <div
                    className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1 text-sm font-extrabold tabular-nums ${
                      timeLeft <= 300
                        ? 'border-[#A61C1C] bg-[#F8E2E2] text-[#A61C1C]'
                        : 'border-[#1E3528] bg-[#EAE1CE] text-[#1E3528]'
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

      {/* TRANG CHỦ: HỖ TRỢ GIAO DIỆN SỰ KIỆN TÁCH RIÊNG (3 CỘT HOẶC LƯỚI PHẲNG) */}
      {!selectedSubjectId ? (
        isSeasonal3ColMode ? (
          <>
            <SeasonalHomeStage
              theme={activeTheme}
              subjects={visibleSubjects}
              subjectStyles={SUBJECT_STYLES}
              exams={exams}
              examStats={EXAM_STATS}
              progress={progress}
              isAdmin={isAdminUser(user)}
              chemistryAccess={chemistryAccess}
              currentQuote={currentQuote}
              quoteIdx={quoteIdx}
              quoteFadingOut={quoteFadingOut}
              quotesCount={INSPIRATION_QUOTES.length}
              onSwitchQuote={switchQuoteTo}
              onOpenSubject={handleOpenSubject}
              onPrefetchSubject={handlePrefetchSubject}
              onOpenShrine={() => setOpenNoAnModal(true)}
              onSubmitQuickWish={(text) => setQuickWishPayload({ text, ts: Date.now() })}
            />
            <Suspense fallback={null}>
              <OngGiaNoAn
                user={user}
                theme={activeTheme}
                hideFloatingWidget
                externalOpen={openNoAnModal}
                onExternalClose={() => setOpenNoAnModal(false)}
                incomingQuickWish={quickWishPayload}
                onQuickWishConsumed={() => setQuickWishPayload(null)}
              />
            </Suspense>
          </>
        ) : (
        <main key="home-view" className="animate-view-enter relative z-10 mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          {/* Khung chữ truyền cảm hứng động mượt mà */}
          <div className="mb-10 flex flex-col items-center text-center">
            <div className="mb-3 flex items-center gap-2.5">
              <span className="h-0.5 w-8 bg-[#1E3528]" />
              <span className="font-display text-xs font-bold uppercase tracking-[0.2em] text-[#4A5D23]">
                Góc Học Tập Đại Cương
              </span>
              <span className="h-0.5 w-8 bg-[#A61C1C]" />
            </div>

            <div className="flex min-h-[86px] items-center justify-center px-2 sm:min-h-[96px]">
              <h1
                key={quoteIdx}
                className={`text-xl font-extrabold leading-relaxed tracking-tight text-[#1E3528] transition-all duration-200 sm:text-3xl ${
                  quoteFadingOut ? 'translate-y-1 opacity-0' : currentQuote.anim
                }`}
              >
                {currentQuote.line1}
                <br />
                <span className="text-[#A61C1C]">{currentQuote.line2}</span>
              </h1>
            </div>

            {/* Chấm điều hướng câu truyền cảm hứng */}
            <div className="mt-2 flex items-center gap-2">
              {INSPIRATION_QUOTES.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => switchQuoteTo(idx)}
                  aria-label={`Câu truyền cảm hứng ${idx + 1}`}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    idx === quoteIdx
                      ? 'w-7 bg-[#A61C1C]'
                      : 'w-2 bg-[#C8B99B] hover:bg-[#4A5D23]'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Lưới thẻ môn học phong cách Cộng Cà Phê (Kem Be chủ đạo, phẳng, không gradient) */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {visibleSubjects.map((subj, idx) => {
              const style = SUBJECT_STYLES[subj.accent] || SUBJECT_STYLES.blue;
              const IconComp = style.Icon;
              const statsMeta = EXAM_STATS[subj.id];
              const subjExams = exams.filter((e) => e.subjectId === subj.id);
              const examCount = statsMeta ? statsMeta.examCount : subjExams.length;
              const subjQuestions = statsMeta
                ? statsMeta.questionCount
                : subjExams.reduce((sum, e) => sum + e.questions.length, 0);
              const subjAnswered = Math.min(subjQuestions, countAnsweredForSubject(progress, subj.id));

              return (
                <button
                  key={subj.id}
                  type="button"
                  style={{ animationDelay: `${idx * 55}ms` }}
                  onClick={() => handleOpenSubject(subj.id)}
                  onMouseEnter={() => handlePrefetchSubject(subj.id)}
                  onFocus={() => handlePrefetchSubject(subj.id)}
                  className="animate-view-enter group relative flex min-h-[212px] flex-col justify-between overflow-hidden rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-6 text-left shadow-[4px_4px_0px_#D5C7A9] transition-all duration-250 hover:-translate-y-1 hover:bg-[#FFFDF8] hover:shadow-[6px_6px_0px_#1E3528] active:translate-y-0 sm:p-7"
                >
                  {/* Thanh nhấn màu phẳng trên đầu thẻ */}
                  <span className={`absolute inset-x-0 top-0 h-1.5 ${style.accentBar}`} />

                  <div className="flex items-start justify-between gap-4 pt-1">
                    <div
                      className={`flex h-13 w-13 items-center justify-center rounded-xl transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105 ${style.iconBg}`}
                    >
                      <IconComp className="h-6 w-6" />
                    </div>

                    <span className={`rounded-md px-3 py-1 text-xs font-bold ${style.pill}`}>
                      {examCount > 0
                        ? `${examCount} đề • ${subjQuestions} câu`
                        : subj.id === 'hoa_dai_cuong'
                          ? !chemistryAccess?.isPublic && isAdminUser(user)
                            ? '🔒 Đang ẩn • Admin'
                            : 'Sách 13 đề • 307 trang'
                          : 'Sắp cập nhật'}
                    </span>
                  </div>

                  <div className="mt-5">
                    <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#1E3528] transition-colors group-hover:text-[#A61C1C]">
                      {subj.name}
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#5C6352]">{subj.subtitle}</p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#D5C7A9] pt-4">
                    <span className="text-xs font-semibold text-[#5C6352]">
                      {subjQuestions > 0
                        ? `Đã luyện ${subjAnswered}/${subjQuestions} câu`
                        : subj.id === 'hoa_dai_cuong'
                          ? 'EBook lật trang • ThS. Nguyễn Quốc Vương'
                          : 'Giữa kỳ & Cuối kỳ'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-sm font-extrabold uppercase tracking-wide transition-transform duration-200 group-hover:translate-x-1 ${style.cta}`}
                    >
                      Vào học
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <MieuOngAn />
        </main>
        )
      ) : (
        /* MÀN HÌNH CHI TIẾT MÔN HỌC — Kèm lớp Sticker trang trí phòng (nằm sau chữ khi lưu) */
        <>
          <Suspense fallback={null}>
            <StudyRoomStickerLayer
              user={user}
              isEditing={editingRoom}
              onFinishEdit={() => setEditingRoom(false)}
            />
          </Suspense>

          <main
            key={`${selectedSubjectId}-${selectedTermId}`}
            className="animate-view-enter relative z-10 mx-auto max-w-7xl px-4 py-6 sm:px-6"
          >
          {/* Thanh chọn Kỳ thi -> Bộ đề -> Đề thi */}
          <section className="mb-6 rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-4 shadow-[4px_4px_0px_#D5C7A9] sm:p-5">
            <div className="flex flex-col gap-4">
              {/* Tên môn & chuyển đổi Giữa kỳ / Cuối kỳ */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D5C7A9] pb-4">
                <div className="flex items-center gap-3">
                  <span className="h-6 w-1.5 rounded-full bg-[#A61C1C]" />
                  <h2 className="font-display text-xl font-bold uppercase tracking-wide text-[#1E3528] sm:text-2xl">
                    {activeSubject?.name}
                  </h2>
                  <span className="rounded-md border border-[#C8B99B] bg-[#EAE1CE] px-2.5 py-0.5 text-xs font-bold text-[#1E3528]">
                    {activeTerm.name}
                  </span>
                </div>

                <div className="inline-flex rounded-xl border-2 border-[#1E3528] bg-[#EAE1CE] p-1">
                  {TERMS.map((term) => {
                    const loadedCount = exams.filter(
                      (e) => e.subjectId === selectedSubjectId && e.termId === term.id
                    ).length;
                    const statCount = EXAM_STATS[selectedSubjectId]?.terms?.[term.id];
                    const count = loadedCount > 0 ? loadedCount : (statCount ?? 0);
                    const isActive = selectedTermId === term.id;
                    return (
                      <button
                        key={term.id}
                        type="button"
                        onClick={() => setSelectedTermId(term.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                          isActive
                            ? 'bg-[#1E3528] text-[#FAF7F0]'
                            : 'text-[#3E4537] hover:text-[#1E3528]'
                        }`}
                      >
                        <span>{term.name}</span>
                        <span className="text-[11px] opacity-80">({count})</span>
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
                      className={`rounded-lg border px-3 py-1 text-xs font-bold transition ${
                        selectedFileKey === 'all'
                          ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                          : 'border-[#C8B99B] bg-[#F4EFE2] text-[#3E4537] hover:border-[#1E3528]'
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
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-bold transition ${
                        selectedFileKey === group.fileKey
                          ? 'border-[#A61C1C] bg-[#A61C1C] text-[#FAF7F0]'
                          : 'border-[#C8B99B] bg-[#F4EFE2] text-[#1E3528] hover:border-[#1E3528] hover:bg-[#EAE1CE]'
                      }`}
                    >
                      <span>{group.fileLabel}</span>
                      <span className="opacity-80">({group.exams.length} đề)</span>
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
                        className={`exam-picker-card flex flex-col justify-between rounded-xl border-2 p-3.5 text-left transition-all duration-200 ${
                          isSelected
                            ? 'exam-picker-card-active border-[#1E3528] bg-[#EAE1CE] shadow-[3px_3px_0px_#1E3528]'
                            : 'border-[#D5C7A9] bg-[#F4EFE2] hover:-translate-y-0.5 hover:border-[#1E3528] hover:bg-[#EAE1CE]'
                        }`}
                      >
                        <div>
                          <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-[#5C6352]">
                            <span>{exam.duration} phút • {exam.questions.length} câu hỏi</span>
                            {isSelected && (
                              <span className="rounded bg-[#A61C1C] px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#FAF7F0]">
                                Đang mở
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm font-bold leading-snug text-[#1E3528]">{exam.exam_title}</h3>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-xs text-[#5C6352]">
                          <span>
                            Đã làm:{' '}
                            <strong className="text-[#1E3528]">
                              {examAnswered}/{exam.questions.length}
                            </strong>
                          </span>
                          {examAnswered > 0 && (
                            <span className="font-bold text-[#2E5A36]">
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

          {loadingSubjectId === selectedSubjectId && !activeExam ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] px-6 py-14 text-center shadow-[4px_4px_0px_#D5C7A9]">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#1E3528] bg-[#EAE1CE] text-[#1E3528]">
                <BookOpen className="h-6 w-6 animate-pulse" />
              </div>
              <h3 className="font-display text-lg font-bold uppercase text-[#1E3528]">
                Đang tải bộ đề {activeSubject?.name}...
              </h3>
              <p className="mt-1 text-xs font-medium text-[#5C6352]">
                Chỉ tải riêng dữ liệu môn bạn chọn để web chạy siêu mượt.
              </p>
            </div>
          ) : selectedSubjectId === 'hoa_dai_cuong' && !activeExam ? (
            !canViewChemistry ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] px-6 py-14 text-center shadow-[4px_4px_0px_#D5C7A9]">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#1E3528] bg-[#EAE1CE] text-[#A61C1C]">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg font-bold uppercase text-[#1E3528]">
                  Hóa đại cương đang tạm ẩn
                </h3>
                <p className="mt-1 max-w-md text-sm text-[#5C6352]">
                  Mục này hiện chỉ mở cho Admin và các tài khoản đã được cấp quyền truy cập.
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedSubjectId(null)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E3528] bg-[#1E3528] px-4 py-2 text-xs font-bold text-[#FAF7F0] hover:bg-[#2C4A39]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Về trang chọn môn
                </button>
              </div>
            ) : (
              <Suspense
                fallback={
                  <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] px-6 py-14 text-center shadow-[4px_4px_0px_#D5C7A9]">
                    <BookOpen className="mb-3 h-8 w-8 animate-pulse text-[#A61C1C]" />
                    <h3 className="font-display text-lg font-bold uppercase text-[#1E3528]">
                      Đang mở sách lật trang Hóa đại cương...
                    </h3>
                  </div>
                }
              >
                <ChemistryBookViewer
                  user={user}
                  accessConfig={chemistryAccess}
                  onAccessConfigChange={setChemistryAccess}
                />
              </Suspense>
            )
          ) : !activeExam ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#C8B99B] bg-[#FAF7F0] px-6 py-14 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-[#C8B99B] bg-[#EAE1CE] text-[#5C6352]">
                <FolderOpen className="h-6 w-6" />
              </div>
              <h3 className="font-display text-lg font-bold uppercase text-[#1E3528]">
                Chưa có đề thi cho {activeSubject?.name} — {activeTerm.name}
              </h3>
              <p className="mt-1 max-w-md text-sm text-[#5C6352]">
                Bộ đề cho mục này sẽ hiển thị ngay tại đây sau khi được bổ sung.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
              {/* Cột chính */}
              <div key={activeExam.uid} className="animate-view-enter space-y-4">
                <div className="rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-4 shadow-[4px_4px_0px_#D5C7A9] sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-[#5C6352]">
                        <span>{activeExam.duration} phút</span>
                        <span>•</span>
                        <span>{activeExam.questions.length} câu hỏi</span>
                      </div>
                      <h2 className="font-display text-lg font-bold uppercase tracking-wide text-[#1E3528] sm:text-xl">
                        {activeExam.exam_title}
                      </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {mode === 'practice' && (
                        <button
                          type="button"
                          onClick={() => setGlobalShowSolutions((prev) => (prev === true ? false : true))}
                          className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E3528] bg-[#EAE1CE] px-3 py-2 text-xs font-bold text-[#1E3528] transition hover:bg-[#DFD3BA]"
                        >
                          {globalShowSolutions ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          {globalShowSolutions ? 'Ẩn tất cả lời giải' : 'Hiện tất cả lời giải'}
                        </button>
                      )}

                      {mode === 'exam' && !examSubmitted && (
                        <button
                          type="button"
                          onClick={handleSubmitExam}
                          className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E3528] bg-[#A61C1C] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] transition hover:bg-[#8E1616]"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Nộp bài ({stats.answered}/{stats.total})
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleResetCurrentExam}
                        className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#C8B99B] bg-[#FAF7F0] px-3 py-2 text-xs font-bold text-[#5C6352] transition hover:border-[#A61C1C] hover:text-[#A61C1C]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Làm lại đề
                      </button>
                    </div>
                  </div>

                  {mode === 'exam' && examSubmitted && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-[#2E5A36] bg-[#E5ECD8] p-4">
                      <div className="flex items-center gap-3.5">
                        <div className="font-display flex h-14 w-14 flex-col items-center justify-center rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] text-[#1E3528]">
                          <span className="text-base font-bold leading-none">
                            {stats.correct}/{stats.total}
                          </span>
                          <span className="text-[10px] font-bold text-[#2E5A36]">{accuracyPercent}%</span>
                        </div>
                        <div>
                          <h3 className="text-sm font-extrabold text-[#1E3528]">Đã hoàn thành bài thi thử</h3>
                          <p className="text-xs font-medium text-[#2F3E12]">
                            Đúng {stats.correct} câu • Sai {stats.wrong} câu • Chưa làm {stats.unanswered} câu
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="mt-4 flex flex-col gap-3 border-t border-[#D5C7A9] pt-4">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="relative min-w-[200px] flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A806E]" />
                        <input
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Tìm theo từ khóa trong câu hỏi..."
                          className="w-full rounded-xl border-2 border-[#C8B99B] bg-white py-2 pl-9 pr-3 text-xs text-[#1F241D] outline-none transition focus:border-[#1E3528]"
                        />
                      </div>

                      {mode === 'practice' && (
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-[#C8B99B] bg-[#F4EFE2] px-3 py-2 text-xs font-semibold text-[#3E4537]">
                          <input
                            type="checkbox"
                            checked={autoShowSolution}
                            onChange={(e) => setAutoShowSolution(e.target.checked)}
                            className="h-3.5 w-3.5 rounded accent-[#1E3528]"
                          />
                          Tự mở lời giải khi chọn
                        </label>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-[#5C6352]">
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
                          className={`rounded-lg border px-3 py-1 text-xs font-bold transition ${
                            statusFilter === item.id
                              ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                              : 'border-[#C8B99B] bg-[#F4EFE2] text-[#3E4537] hover:border-[#1E3528]'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>

                    {availableChapters.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="mr-1 text-xs font-semibold text-[#5C6352]">Chương/Dạng:</span>
                        <button
                          type="button"
                          onClick={() => setChapterFilter('all')}
                          className={`rounded-md border px-2.5 py-0.5 text-xs font-bold transition ${
                            chapterFilter === 'all'
                              ? 'border-[#4A5D23] bg-[#4A5D23] text-[#FAF7F0]'
                              : 'border-[#C8B99B] bg-[#EAE1CE] text-[#3E4537] hover:border-[#4A5D23]'
                          }`}
                        >
                          Tất cả
                        </button>
                        {availableChapters.map((ch) => (
                          <button
                            key={ch}
                            type="button"
                            onClick={() => setChapterFilter(ch)}
                            className={`rounded-md border px-2.5 py-0.5 text-xs font-bold transition ${
                              chapterFilter === ch
                                ? 'border-[#4A5D23] bg-[#4A5D23] text-[#FAF7F0]'
                                : 'border-[#C8B99B] bg-[#EAE1CE] text-[#3E4537] hover:border-[#4A5D23]'
                            }`}
                          >
                            {ch}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <Suspense
                  fallback={
                    <div className="rounded-2xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-8 text-center text-xs font-semibold text-[#5C6352]">
                      Đang hiển thị câu hỏi và công thức toán học...
                    </div>
                  }
                >
                  {mode === 'practice' && activeExam?.theory && (
                    <TheoryCard key={activeExam.uid} theory={activeExam.theory} />
                  )}

                  {filteredQuestions.length === 0 ? (
                    <div className="rounded-2xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-10 text-center text-sm font-medium text-[#5C6352]">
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
                        isFocused={focusedQuestionUid === question.uid}
                        onFocusQuestion={setFocusedQuestionUid}
                        onSelectOption={handleSelectOption}
                        onClearAnswer={handleClearAnswer}
                        onMarkEssay={handleMarkEssay}
                        onToggleFlag={handleToggleFlag}
                        onReportQuestion={handleOpenReportQuestion}
                        onShareQuestion={handleShareQuestionToChat}
                      />
                    ))
                  )}
                </Suspense>

                {/* Nút Nộp bài nằm ở dưới cùng góc phải ngay dưới bài thi (chế độ Thi thử) */}
                {mode === 'exam' && !examSubmitted && filteredQuestions.length > 0 && (
                  <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-4 shadow-[4px_4px_0px_#D5C7A9]">
                    <div className="text-xs font-semibold text-[#5C6352]">
                      Đã hoàn thành <strong className="text-[#1E3528]">{stats.answered}/{stats.total}</strong> câu • Kiểm tra kỹ trước khi nộp bài nhé!
                    </div>
                    <button
                      type="button"
                      onClick={handleSubmitExam}
                      className="ml-auto inline-flex items-center gap-2 rounded-xl border-2 border-[#1E3528] bg-[#A61C1C] px-6 py-2.5 text-sm font-black uppercase tracking-wide text-[#FAF7F0] shadow-[3px_3px_0px_#1E3528] transition hover:-translate-y-0.5 hover:bg-[#8E1616] active:translate-y-0"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Nộp bài ({stats.answered}/{stats.total})</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Cột phải: Bảng điều hướng */}
              <aside className="order-first space-y-4 lg:order-last lg:sticky lg:top-20">
                <div className="rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-4 shadow-[4px_4px_0px_#D5C7A9] sm:p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-display flex items-center gap-1.5 text-base font-bold uppercase tracking-wide text-[#1E3528]">
                      <BookOpen className="h-4 w-4 text-[#A61C1C]" />
                      Tiến độ làm bài
                    </h3>
                    <span className="text-xs font-extrabold text-[#1E3528]">
                      {stats.answered}/{stats.total} ({progressPercent}%)
                    </span>
                  </div>

                  <div className="mb-4 h-2.5 w-full overflow-hidden rounded-full border border-[#C8B99B] bg-[#EAE1CE]">
                    <div
                      className="h-full bg-[#4A5D23] transition-all duration-300"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>

                  <div className="mb-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl border border-[#B8C79C] bg-[#E5ECD8] p-2">
                      <div className="flex items-center justify-center gap-1 text-xs font-extrabold text-[#2E5A36]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {mode === 'exam' && !examSubmitted ? '—' : stats.correct}
                      </div>
                      <div className="text-[11px] font-semibold text-[#2E5A36]">Đúng</div>
                    </div>
                    <div className="rounded-xl border border-[#D9A3A3] bg-[#F8E2E2] p-2">
                      <div className="flex items-center justify-center gap-1 text-xs font-extrabold text-[#A61C1C]">
                        <XCircle className="h-3.5 w-3.5" />
                        {mode === 'exam' && !examSubmitted ? '—' : stats.wrong}
                      </div>
                      <div className="text-[11px] font-semibold text-[#A61C1C]">Sai</div>
                    </div>
                    <div className="rounded-xl border border-[#C8B99B] bg-[#EAE1CE] p-2">
                      <div className="flex items-center justify-center gap-1 text-xs font-extrabold text-[#1E3528]">
                        <Bookmark className="h-3.5 w-3.5 text-[#A61C1C]" />
                        {stats.flagged}
                      </div>
                      <div className="text-[11px] font-semibold text-[#5C6352]">Ôn lại</div>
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

                      let btnStyle = 'border-[#C8B99B] bg-[#F4EFE2] text-[#3E4537] hover:border-[#1E3528]';

                      if (mode === 'exam' && !examSubmitted) {
                        if (hasAnswer) {
                          btnStyle = 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]';
                        }
                      } else if (isRight) {
                        btnStyle = 'border-[#2E5A36] bg-[#2E5A36] text-[#FAF7F0]';
                      } else if (isWrong) {
                        btnStyle = 'border-[#A61C1C] bg-[#A61C1C] text-[#FAF7F0]';
                      }

                      const isFocusedBtn = focusedQuestionUid === q.uid;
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
                          className={`relative flex h-9 items-center justify-center rounded-lg border text-xs font-bold transition ${btnStyle} ${
                            isFocusedBtn ? 'ring-2 ring-[#F6CE46] ring-offset-1 ring-offset-[#FAF7F0]' : ''
                          }`}
                          title={`Đi tới Câu ${q.number}`}
                        >
                          {q.number}
                          {rec?.flagged && (
                            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#A61C1C] ring-2 ring-[#FAF7F0]" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1.5 border-t border-[#D5C7A9] pt-3 text-[11px] font-medium text-[#5C6352]">
                    <span className="inline-flex items-center gap-1">
                      <i className="h-2.5 w-2.5 rounded-sm bg-[#2E5A36]" /> Đúng
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <i className="h-2.5 w-2.5 rounded-sm bg-[#A61C1C]" /> Sai
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <i className="h-2.5 w-2.5 rounded-sm bg-[#1E3528]" /> Đã chọn
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <i className="h-2.5 w-2.5 rounded-full bg-[#A61C1C]" /> Cần ôn lại
                    </span>
                  </div>

                  {/* Gợi ý phím tắt bàn phím (chỉ hiện trên desktop) */}
                  <div className="mt-3 hidden items-start gap-1.5 rounded-lg border border-[#D5C7A9] bg-[#F4EFE2] px-2.5 py-2 text-[10.5px] leading-snug font-semibold text-[#4A5240] lg:flex">
                    <Keyboard className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1E3528]" />
                    <span>
                      <strong className="text-[#1E3528]">Phím tắt:</strong> A–D / 1–4 chọn đáp án • ← → chuyển câu • F đánh dấu
                    </span>
                  </div>
                </div>

                {/* Góc Sticker Mèo trang trí khung làm bài (Trang bị từ Túi đồ, hỗ trợ cả Sticker do Admin đăng) */}
                {(() => {
                  const allStickerList = [
                    ...customShopItems.filter((i) => i.kind === 'sticker'),
                    ...CAT_STICKERS,
                  ];
                  const equippedSticker = allStickerList.find((s) => s.id === user?.equippedSticker);
                  if (equippedSticker) {
                    return (
                      <div className="flex items-center gap-3 rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-3.5 shadow-[4px_4px_0px_#D5C7A9]">
                        <img
                          src={equippedSticker.image}
                          alt={equippedSticker.name}
                          className="h-16 w-16 shrink-0 rounded-xl border-2 border-[#1E3528] bg-[#F4EFE2] object-contain p-0.5"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate text-xs font-extrabold text-[#1E3528]">
                              {equippedSticker.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setStreakShopInitialTab('inventory');
                                setShowStreakShopModal(true);
                              }}
                              className="shrink-0 rounded border border-[#D5C7A9] bg-[#EAE1CE] px-1.5 py-0.5 text-[10px] font-bold text-[#1E3528] hover:bg-[#DFD3BA]"
                            >
                              Đổi mèo
                            </button>
                          </div>
                          <p className="mt-1 text-[11px] font-semibold italic leading-snug text-[#5C6352]">
                            “{mode === 'exam' && !examSubmitted ? 'Bình tĩnh tự tin, đừng bấm nhầm nha sen!' : equippedSticker.quote}”
                          </p>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        setStreakShopInitialTab('shop');
                        setShowStreakShopModal(true);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-2xl border-2 border-dashed border-[#C8B99B] bg-[#FAF7F0] px-4 py-3 text-left transition hover:border-[#1E3528] hover:bg-[#EAE1CE]"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-xl">🐱</span>
                        <div>
                          <div className="text-xs font-extrabold text-[#1E3528]">Gắn Sticker Mèo đồng hành</div>
                          <div className="text-[11px] text-[#5C6352]">Mở Cửa hàng Sticker Mèo để trang trí góc bài làm</div>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[#A61C1C]" />
                    </button>
                  );
                })()}
              </aside>
            </div>
          )}
          </main>

          {/* Cụm nút nổi nhanh: Phiếu tô câu hỏi (Mobile/Tablet) + Lên đầu trang */}
          {activeExam && (
            <div className="fixed right-4 bottom-4 z-30 flex flex-col items-end gap-2">
              {showBackToTop && (
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] text-[#1E3528] shadow-[3px_3px_0px_#1E3528] transition hover:-translate-y-0.5 hover:bg-[#EAE1CE]"
                  title="Cuộn lên đầu trang"
                  aria-label="Cuộn lên đầu trang"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowMobileNav(true)}
                className="inline-flex items-center gap-2 rounded-xl border-2 border-[#1E3528] bg-[#1E3528] px-3.5 py-2.5 text-xs font-extrabold uppercase tracking-wide text-[#FAF7F0] shadow-[3px_3px_0px_#A61C1C] transition hover:bg-[#294636] lg:hidden"
                title="Mở phiếu tô câu hỏi nhanh"
              >
                <ListChecks className="h-4 w-4 text-[#F6CE46]" />
                <span>
                  Phiếu câu ({stats.answered}/{stats.total})
                </span>
                {mode === 'exam' && !examSubmitted && (
                  <span className="rounded bg-[#A61C1C] px-1.5 py-0.5 font-mono text-[10px] font-black text-[#FAF7F0]">
                    {formatTimer(timeLeft)}
                  </span>
                )}
              </button>
            </div>
          )}

          {/* Drawer Phiếu tô câu hỏi nhanh cho Mobile / Tablet */}
          {showMobileNav && activeExam && (
            <div
              className="fixed inset-0 z-50 flex items-end justify-center bg-[#142018]/70 p-2 sm:items-center sm:p-4 lg:hidden"
              onClick={() => setShowMobileNav(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="animate-modal-pop flex max-h-[82vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] shadow-[6px_6px_0px_#1E3528]"
              >
                <div className="flex items-center justify-between border-b-2 border-[#1E3528] bg-[#1E3528] px-4 py-3 text-[#FAF7F0]">
                  <div className="flex items-center gap-2">
                    <ListChecks className="h-4 w-4 text-[#F6CE46]" />
                    <h3 className="font-display text-base font-bold uppercase tracking-wider">
                      Phiếu Câu Hỏi ({stats.answered}/{stats.total})
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowMobileNav(false)}
                    className="rounded-lg border border-[#4A5D23] bg-[#294636] p-1 text-[#FAF7F0]"
                    aria-label="Đóng phiếu câu hỏi"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="overflow-y-auto p-4">
                  <div className="mb-3 h-2 w-full overflow-hidden rounded-full border border-[#C8B99B] bg-[#EAE1CE]">
                    <div className="h-full bg-[#4A5D23] transition-all duration-300" style={{ width: `${progressPercent}%` }} />
                  </div>

                  <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8">
                    {activeExam.questions.map((q) => {
                      const rec = progress[q.uid];
                      const hasAnswer = q.type === 'trac_nghiem' ? Boolean(rec?.selected) : Boolean(rec?.essayStatus);
                      const isRight =
                        q.type === 'trac_nghiem' ? rec?.selected === q.answer : rec?.essayStatus === 'correct';
                      const isWrong =
                        q.type === 'trac_nghiem'
                          ? Boolean(rec?.selected) && rec.selected !== q.answer
                          : rec?.essayStatus === 'wrong';

                      let btnStyle = 'border-[#C8B99B] bg-[#F4EFE2] text-[#3E4537]';
                      if (mode === 'exam' && !examSubmitted) {
                        if (hasAnswer) btnStyle = 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]';
                      } else if (isRight) {
                        btnStyle = 'border-[#2E5A36] bg-[#2E5A36] text-[#FAF7F0]';
                      } else if (isWrong) {
                        btnStyle = 'border-[#A61C1C] bg-[#A61C1C] text-[#FAF7F0]';
                      }

                      return (
                        <button
                          key={q.uid}
                          type="button"
                          onClick={() => {
                            setStatusFilter('all');
                            setChapterFilter('all');
                            setSearchQuery('');
                            setShowMobileNav(false);
                            setTimeout(() => scrollToQuestion(q.uid), 40);
                          }}
                          className={`relative flex h-9 items-center justify-center rounded-lg border text-xs font-bold ${btnStyle} ${
                            focusedQuestionUid === q.uid ? 'ring-2 ring-[#F6CE46]' : ''
                          }`}
                        >
                          {q.number}
                          {rec?.flagged && (
                            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#A61C1C] ring-2 ring-[#FAF7F0]" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {mode === 'exam' && !examSubmitted && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowMobileNav(false);
                        handleSubmitExam();
                      }}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#1E3528] bg-[#A61C1C] px-4 py-2.5 text-xs font-black uppercase tracking-wide text-[#FAF7F0] shadow-[3px_3px_0px_#1E3528]"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Nộp bài ngay ({stats.answered}/{stats.total})
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Hộp thoại Báo lỗi câu hỏi (Report Question) */}
      {reportingQuestion && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-[#1E3528]/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReportingQuestion(null);
          }}
        >
          <div className="animate-modal-pop w-full max-w-md overflow-hidden rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] shadow-[6px_6px_0px_#1E3528]">
            <div className="border-b-2 border-[#1E3528] bg-[#A61C1C] px-5 py-3.5 text-[#FAF7F0]">
              <h3 className="font-display text-lg font-bold uppercase tracking-wider">
                Báo Lỗi Câu {reportingQuestion.number}
              </h3>
              <p className="truncate text-[11px] text-[#F4EFE2]">
                {activeSubject?.name} • {activeExam?.title}
              </p>
            </div>

            {reportSuccess ? (
              <div className="p-6 text-center">
                <div className="text-3xl">✅</div>
                <p className="mt-2 text-sm font-extrabold text-[#2E5A36]">
                  Đã gửi báo lỗi tới Admin! Cảm ơn bạn đã góp phần làm sạch ngân hàng đề.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitQuestionReport} className="space-y-3.5 p-5">
                <div>
                  <label className="mb-1.5 block text-xs font-extrabold uppercase text-[#1E3528]">
                    Loại lỗi gặp phải
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {REPORT_REASONS.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setReportReason(r)}
                        className={`rounded-lg border-2 px-3 py-1.5 text-xs font-bold transition ${
                          reportReason === r
                            ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                            : 'border-[#D5C7A9] bg-[#F4EFE2] text-[#1E3528] hover:border-[#1E3528]'
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase text-[#1E3528]">
                    Mô tả chi tiết (không bắt buộc)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={300}
                    value={reportDetail}
                    onChange={(e) => setReportDetail(e.target.value)}
                    placeholder="Ví dụ: Đáp án đúng phải là B vì dấu trừ ở bước tích phân..."
                    className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-3 py-2 text-xs text-[#1F241D] outline-none focus:border-[#1E3528]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setReportingQuestion(null)}
                    className="rounded-xl border-2 border-[#D5C7A9] bg-[#EAE1CE] px-4 py-2 text-xs font-extrabold text-[#1E3528]"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={reportSending}
                    className="rounded-xl border-2 border-[#1E3528] bg-[#A61C1C] px-5 py-2 text-xs font-black uppercase tracking-wide text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] transition hover:bg-[#8E1616] disabled:opacity-60"
                  >
                    {reportSending ? 'Đang gửi...' : 'Gửi báo lỗi'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Hộp thoại xác nhận "Vào thi?" trước khi bắt đầu chế độ Thi thử */}
      {showExamConfirmModal && activeExam && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E3528]/70 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowExamConfirmModal(false);
          }}
        >
          <div className="animate-modal-pop w-full max-w-md overflow-hidden rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] shadow-[6px_6px_0px_#1E3528]">
            <div className="border-b-2 border-[#1E3528] bg-[#1E3528] px-5 py-3.5 text-[#FAF7F0]">
              <h3 className="font-display text-xl font-bold uppercase tracking-wider">Vào thi?</h3>
              <p className="text-xs text-[#D5C7A9]">Xác nhận bắt đầu làm bài ở chế độ Thi thử</p>
            </div>
            <div className="space-y-3 p-5 text-sm text-[#1F241D]">
              <div className="rounded-xl border border-[#D5C7A9] bg-[#F4EFE2] p-3.5 text-xs space-y-1.5">
                <div className="font-extrabold text-[#1E3528]">{activeExam.title}</div>
                <div className="flex flex-wrap gap-3 text-[#5C6352]">
                  <span>• Số câu: <strong className="text-[#1E3528]">{activeExam.questions.length} câu</strong></span>
                  <span>• Thời gian: <strong className="text-[#A61C1C]">{activeExam.duration || 70} phút</strong></span>
                </div>
              </div>
              <p className="text-xs leading-relaxed text-[#5C6352]">
                Khi bấm <strong>Bắt đầu thi</strong>, đồng hồ sẽ bắt đầu đếm ngược và toàn bộ đáp án / lời giải sẽ tạm ẩn cho đến khi bạn bấm nút <strong>Nộp bài</strong> ở cuối đề thi.
              </p>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowExamConfirmModal(false)}
                  className="rounded-xl border-2 border-[#D5C7A9] bg-[#EAE1CE] px-4 py-2 text-xs font-extrabold text-[#1E3528] hover:bg-[#DFD3BA]"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={startExamModeNow}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E3528] bg-[#A61C1C] px-5 py-2 text-xs font-black uppercase tracking-wide text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] transition hover:-translate-y-0.5 hover:bg-[#8E1616]"
                >
                  <Clock className="h-3.5 w-3.5" />
                  Bắt đầu thi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cửa sổ Đăng nhập / Đặt tên & các Modal tải lười (lazy-load) */}
      <Suspense fallback={null}>
        {showAuthModal && (
          <AuthNameModal
            user={user}
            initialTab={authInitialTab}
            pendingActionLabel={
              pendingArena === 'pk'
                ? 'Đấu trường PK 1v1'
                : pendingArena === 'pvp'
                  ? 'Phòng PvP Nhóm'
                  : pendingArena === 'coop'
                    ? 'Đấu trường Hợp sức (5 người)'
                    : ''
            }
            onUserChange={(u) => setUser(u)}
            onClose={(loggedInProfile) => {
              setShowAuthModal(false);
              const target = pendingArena;
              setPendingArena(null);
              const activeProfile = loggedInProfile || user;
              if (activeProfile && target === 'pk') {
                setShowPkModal(true);
              } else if (activeProfile && target === 'pvp') {
                setShowPvpModal(true);
              } else if (activeProfile && target === 'coop') {
                setShowCoopModal(true);
              }
            }}
          />
        )}

        {showLeaderboardModal && (
          <LeaderboardModal currentUser={user} onClose={() => setShowLeaderboardModal(false)} />
        )}

        {showStreakShopModal && (
          <StreakShopModal
            user={user}
            initialTab={streakShopInitialTab}
            onUserChange={(u) => setUser(u)}
            onNeedAuth={() => {
              setShowStreakShopModal(false);
              setAuthInitialTab('profile');
              setShowAuthModal(true);
            }}
            onLaunchVipExam={handleLaunchVipExam}
            onClose={() => setShowStreakShopModal(false)}
          />
        )}

        {showPkModal && (
          <PkBattleModal
            user={user}
            exams={exams}
            initialRoomCode={initialPkCode}
            onNeedAuth={() => {
              setShowPkModal(false);
              setPendingArena('pk');
              setShowAuthModal(true);
            }}
            onUserUpdated={(u) => setUser(u)}
            onClose={() => setShowPkModal(false)}
          />
        )}

        {showPvpModal && (
          <PvpArenaModal
            user={user}
            exams={exams}
            initialRoomCode={initialPvpCode}
            onNeedAuth={() => {
              setShowPvpModal(false);
              setPendingArena('pvp');
              setShowAuthModal(true);
            }}
            onUserUpdated={(u) => setUser(u)}
            onClose={() => setShowPvpModal(false)}
          />
        )}

        {showCoopModal && (
          <CoopArenaModal
            user={user}
            exams={exams}
            initialRoomCode={initialCoopCode}
            onNeedAuth={() => {
              setShowCoopModal(false);
              setPendingArena('coop');
              setShowAuthModal(true);
            }}
            onUserUpdated={(u) => setUser(u)}
            onClose={() => setShowCoopModal(false)}
          />
        )}
        {showCommunityModal && (
          <CommunityHubModal
            user={user}
            activeSubject={activeSubject}
            activeExam={activeExam}
            initialSharedItem={communityShareItem}
            onUserUpdated={(u) => setUser(u)}
            onNeedAuth={() => {
              setShowCommunityModal(false);
              setAuthInitialTab('profile');
              setShowAuthModal(true);
            }}
            onOpenSharedExam={(subjectId) => {
              if (subjectId) handleOpenSubject(subjectId);
            }}
            onClose={() => {
              setShowCommunityModal(false);
              setCommunityShareItem(null);
            }}
          />
        )}

        {showCatAiModal && (
          <NoelCatAiModal
            open={showCatAiModal}
            onClose={() => setShowCatAiModal(false)}
            currentQuestion={focusedQuestion}
            subjectName={activeSubject?.name || ''}
            isExamLocked={mode === 'exam' && !examSubmitted}
          />
        )}

        {showThemeStudioModal && isAdminUser(user) && (
          <AdminThemeStudioModal
            user={user}
            publishedThemeState={publishedThemeState}
            previewThemeState={previewThemeState}
            onSetPreviewState={handleSetThemePreview}
            onPublishedSuccess={(saved) => setPublishedThemeState(saved)}
            onClose={() => setShowThemeStudioModal(false)}
          />
        )}
      </Suspense>
    </div>
  );
}
