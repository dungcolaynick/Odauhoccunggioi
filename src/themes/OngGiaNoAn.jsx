import { memo, useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { X, Heart, Send, Sparkles, ChevronLeft, ChevronRight, Trash2, Zap, Play, Square, Crown } from 'lucide-react';
import { CatTreeMascot } from './SeasonalDecorations';
import { isAdminUser } from '../utils/rankSystem';
import {
  subscribeNoelWishes,
  addNoelWish,
  toggleNoelWishHeart,
  boostNoelWishHeartsAsAdmin,
  deleteNoelWishAsAdmin,
  loadLikedWishMap,
  saveLikedWishMap,
  loadLocalWishes,
} from '../utils/noelWishService';

/**
 * Cấu hình tách biệt hoàn toàn cách treo, tọa độ móc & kiểu thẻ điều ước cho TỪNG sự kiện:
 * - noel: Tọa độ hình tam giác bám cành cây thông Noel + thẻ giấy trắng viền màu
 * - tet: Tọa độ bám tán hoa mai vàng & dải lụa đỏ của apricot-tree.png + Bao Lì Xì đỏ viền vàng
 * - valentine / sự kiện khác: Bố cục riêng không ảnh hưởng lẫn nhau
 */
const TREE_EVENT_LAYOUTS = {
  noel: {
    aspectClass: 'aspect-[323/506]',
    tagVariant: 'noel_card',
    modalTitle: 'Cây Noel Của Ông Già Nô Ân',
    modalSubtitle: 'Bấm vào bất kỳ thẻ điều ước nào móc trên cành thông để phóng to đọc & thả tim!',
    witnessText: 'Ông Già Nô Ân chứng giám 🎅',
    headerEmoji: '🎅',
    headerBg: '#1E3528',
    badgeBg: '#4A5D23',
    formTitle: 'Mắc điều ước của con lên cây',
    formPlaceholder: 'Viết điều ước lầy lội hoặc lời chúc gửi Ông Già Nô Ân...',
    submitLabel: 'Móc lên cây',
    postedBadge: 'Đã móc lên cành! 🎄',
    cardBadgeLabel: 'Thẻ treo trên Cây Nô Ân',
    defaultDateText: 'Mùa Noel này',
    floatingLabel: 'Miếu Ông Già Nô Ân',
    defaultQuickOrnament: '🌟',
    ornamentChoices: [
      { icon: '⭐', color: '#D49B27', label: 'Sao vàng' },
      { icon: '🎄', color: '#2E5A36', label: 'Cây thông' },
      { icon: '🎁', color: '#A61C1C', label: 'Hộp quà' },
      { icon: '🔔', color: '#8C2323', label: 'Chuông đỏ' },
      { icon: '🧦', color: '#4A5D23', label: 'Tất Noel' },
      { icon: '⛄', color: '#1E3528', label: 'Người tuyết' },
    ],
    hooks: [
      { x: 50, y: 17 }, // Ngay dưới ngôi sao đỉnh cây (Ngài Santa)
      { x: 37, y: 30 }, // Dây ren tầng 1 trái
      { x: 64, y: 31 }, // Dây ren tầng 1 phải
      { x: 29, y: 44 }, // Cành tầng 2 trái
      { x: 51, y: 45 }, // Giữa tán tầng 2
      { x: 73, y: 44 }, // Cành tầng 2 phải
      { x: 23, y: 58 }, // Dây ren tầng 3 trái ngoài
      { x: 42, y: 59 }, // Dây ren tầng 3 giữa-trái
      { x: 61, y: 59 }, // Dây ren tầng 3 giữa-phải
      { x: 80, y: 58 }, // Dây ren tầng 3 phải ngoài
      { x: 31, y: 72 }, // Tán dưới trái
      { x: 52, y: 73 }, // Tán dưới giữa
      { x: 73, y: 72 }, // Tán dưới phải
    ],
  },
  tet: {
    aspectClass: 'aspect-[338/496]',
    tagVariant: 'tet_lixi',
    modalTitle: 'Cây Mai Lộc Xuân Của Ông Thần Tài',
    modalSubtitle: 'Bấm vào bất kỳ bao lì xì nào treo trên cành mai để mở lời chúc & thả tim!',
    witnessText: 'Ông Thần Tài chứng giám 🧧',
    headerEmoji: '🧧',
    headerBg: '#8B1515',
    badgeBg: '#D97706',
    formTitle: 'Treo bao lì xì điều ước lên cây mai',
    formPlaceholder: 'Viết điều ước đầu xuân hoặc lời chúc gửi Ông Thần Tài...',
    submitLabel: 'Treo lì xì',
    postedBadge: 'Đã treo lên cành mai! 🧧',
    cardBadgeLabel: 'Bao lì xì trên Cây Mai Vàng',
    defaultDateText: 'Xuân năm nay',
    floatingLabel: 'Miếu Ông Thần Tài',
    defaultQuickOrnament: '🧧',
    ornamentChoices: [
      { icon: '🧧', color: '#B91C1C', label: 'Bao lì xì' },
      { icon: '🌼', color: '#D97706', label: 'Hoa mai vàng' },
      { icon: '🏮', color: '#991B1B', label: 'Đèn lồng đỏ' },
      { icon: '🪙', color: '#B45309', label: 'Tiền vàng' },
      { icon: '✨', color: '#C2410C', label: 'Lộc phát' },
      { icon: '🍊', color: '#EA580C', label: 'Quýt cát tường' },
    ],
    // Tọa độ móc tách riêng cho dáng nghiêng tỏa tán lên trên & sang phải của apricot-tree.png
    hooks: [
      { x: 48, y: 7 },  // Đỉnh tán mai giữa
      { x: 24, y: 14 }, // Tán mai trên trái
      { x: 70, y: 15 }, // Cành mai vươn phải trên
      { x: 42, y: 24 }, // Giữa tán hoa mai tầng 1
      { x: 83, y: 29 }, // Cành hoa mai vươn phải ngoài
      { x: 23, y: 33 }, // Nhánh trái gần thân
      { x: 61, y: 34 }, // Dải lụa đỏ trung tâm
      { x: 40, y: 44 }, // Nhánh giữa-trái
      { x: 75, y: 46 }, // Cành hoa mai phải giữa
      { x: 54, y: 55 }, // Dải ruy-băng đỏ giữa
      { x: 29, y: 59 }, // Nhánh dưới trái
      { x: 68, y: 64 }, // Dải lụa đỏ dưới phải
      { x: 47, y: 72 }, // Dải lụa đỏ thấp nhất
    ],
  },
  valentine: {
    aspectClass: 'aspect-[338/512]',
    tagVariant: 'noel_card',
    modalTitle: 'Cây Tình Yêu — Miếu Thần Tình Ân',
    modalSubtitle: 'Bấm vào bất kỳ bức thư / lời nhắn nào treo trên cây hoa hồng để đọc & thả tim!',
    witnessText: 'Thần Tình Ân chứng giám 💘',
    headerEmoji: '💌',
    headerBg: '#881337',
    badgeBg: '#E11D48',
    formTitle: 'Treo lời nhắn ngọt ngào lên Cây Tình Yêu',
    formPlaceholder: 'Viết lời tỏ tình, lời chúc học tập hoặc hẹn ước Valentine...',
    submitLabel: 'Gửi yêu thương',
    postedBadge: 'Đã treo lên cây hoa hồng! 🌹',
    cardBadgeLabel: 'Thư tình trên Cây Tình Yêu',
    defaultDateText: 'Mùa Valentine này',
    floatingLabel: 'Miếu Thần Tình Ân',
    defaultQuickOrnament: '💌',
    ornamentChoices: [
      { icon: '💌', color: '#BE185D', label: 'Thư tình' },
      { icon: '💗', color: '#E11D48', label: 'Trái tim' },
      { icon: '🎀', color: '#9D174D', label: 'Nơ hồng' },
      { icon: '🌹', color: '#B91C1C', label: 'Hoa hồng' },
      { icon: '✨', color: '#D97706', label: 'Lấp lánh' },
      { icon: '🍫', color: '#78350F', label: 'Sô-cô-la' },
    ],
    hooks: [
      { x: 46, y: 12 },
      { x: 24, y: 18 },
      { x: 68, y: 17 },
      { x: 38, y: 28 },
      { x: 78, y: 29 },
      { x: 24, y: 39 },
      { x: 56, y: 38 },
      { x: 41, y: 50 },
      { x: 72, y: 49 },
      { x: 29, y: 62 },
      { x: 58, y: 63 },
      { x: 44, y: 74 },
      { x: 69, y: 75 },
    ],
  },
};

function resolveTreeEventLayout(theme) {
  const key = theme?.cards?.decorStyle || theme?.id || 'noel';
  return TREE_EVENT_LAYOUTS[key] || TREE_EVENT_LAYOUTS.noel;
}

function OngGiaNoAn({
  user,
  theme = null,
  externalOpen = false,
  onExternalClose,
  hideFloatingWidget = false,
  incomingQuickWish = null,
  onQuickWishConsumed,
}) {
  const isAdmin = isAdminUser(user);
  const treeLayout = useMemo(() => resolveTreeEventLayout(theme), [theme]);
  const treeHooks = treeLayout.hooks;
  const ornamentChoices = treeLayout.ornamentChoices;
  const likedUserKey = user?.uid || 'guest';
  const [open, setOpen] = useState(false);
  const [wishes, setWishes] = useState(() => loadLocalWishes());
  const [likedMap, setLikedMap] = useState(() => loadLikedWishMap(likedUserKey));
  const [selectedWishId, setSelectedWishId] = useState(null);
  const [heartBurstId, setHeartBurstId] = useState(null);
  const pendingHeartIdsRef = useRef(new Set());

  const [wishText, setWishText] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [pickedOrnament, setPickedOrnament] = useState(() => treeLayout.ornamentChoices[0]);
  const [justPosted, setJustPosted] = useState(false);

  useEffect(() => {
    setPickedOrnament(treeLayout.ornamentChoices[0]);
  }, [treeLayout]);

  // State & refs dành riêng cho Admin (duncar1804@gmail.com) Boost Tim & Auto-Boost
  const wishesRef = useRef(wishes);
  const autoBoostTimerRef = useRef(null);
  const autoBoostActiveRef = useRef(false);
  const noticeTimerRef = useRef(null);
  const [adminCustomAmount, setAdminCustomAmount] = useState('20');
  const [adminBoostBusyId, setAdminBoostBusyId] = useState(null);
  const [adminBoostNotice, setAdminBoostNotice] = useState('');
  const [autoBoostTargetTotal, setAutoBoostTargetTotal] = useState(50);
  const [autoBoostSpeed, setAutoBoostSpeed] = useState('natural'); // 'natural' | 'turbo'
  const [autoBoostState, setAutoBoostState] = useState({
    running: false,
    mode: null, // 'single' | 'all'
    targetWishId: null,
    added: 0,
    total: 0,
  });

  useEffect(() => {
    wishesRef.current = wishes;
  }, [wishes]);

  const showAdminNotice = useCallback((msg) => {
    setAdminBoostNotice(msg);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => {
      setAdminBoostNotice('');
    }, 3200);
  }, []);

  const stopAutoBoost = useCallback((noticeText = '') => {
    autoBoostActiveRef.current = false;
    if (autoBoostTimerRef.current) {
      clearTimeout(autoBoostTimerRef.current);
      autoBoostTimerRef.current = null;
    }
    setAutoBoostState((prev) => (prev.running ? { ...prev, running: false } : prev));
    if (noticeText) showAdminNotice(noticeText);
  }, [showAdminNotice]);

  useEffect(() => {
    if (!isAdmin && autoBoostActiveRef.current) {
      stopAutoBoost();
    }
  }, [isAdmin, stopAutoBoost]);

  useEffect(() => {
    return () => {
      autoBoostActiveRef.current = false;
      if (autoBoostTimerRef.current) clearTimeout(autoBoostTimerRef.current);
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    setLikedMap(loadLikedWishMap(likedUserKey));
  }, [likedUserKey]);

  useEffect(() => {
    const unsub = subscribeNoelWishes(setWishes);
    return () => unsub && unsub();
  }, []);

  useEffect(() => {
    if (externalOpen) setOpen(true);
  }, [externalOpen]);

  useEffect(() => {
    if (user?.displayName && !authorName) {
      setAuthorName(user.displayName);
    }
  }, [user?.displayName]);

  // Nhận điều ước gửi trực tiếp từ Miếu Ông Già Nô Ân trên Trang chủ
  useEffect(() => {
    if (!incomingQuickWish?.text) return;
    const cleanAuthor = authorName.trim() || user?.displayName || 'ẩn danh săn A+';
    addNoelWish({
      author: cleanAuthor,
      authorEmail: user?.email || '',
      isAdmin,
      ornament: treeLayout.defaultQuickOrnament || '🌟',
      color: '#A61C1C',
      text: incomingQuickWish.text,
    }).then((newWish) => {
      setWishes((prev) => (prev.some((w) => w.id === newWish.id) ? prev : [newWish, ...prev]));
      setOpen(true);
      setSelectedWishId(newWish.id);
    });
    if (onQuickWishConsumed) onQuickWishConsumed();
  }, [incomingQuickWish]);

  const handleClose = () => {
    stopAutoBoost();
    setOpen(false);
    setSelectedWishId(null);
    if (onExternalClose) onExternalClose();
  };

  const totalHearts = useMemo(
    () => wishes.reduce((sum, w) => sum + (Number(w.hearts) || 0), 0),
    [wishes]
  );

  const treeWishes = useMemo(() => wishes.slice(0, treeHooks.length), [wishes, treeHooks.length]);

  const selectedWishIndex = useMemo(
    () => (selectedWishId ? wishes.findIndex((w) => w.id === selectedWishId) : -1),
    [wishes, selectedWishId]
  );
  const selectedWish = selectedWishIndex >= 0 ? wishes[selectedWishIndex] : null;

  const handleToggleHeart = async (wishId, e) => {
    if (e) e.stopPropagation();
    if (pendingHeartIdsRef.current.has(wishId)) return;
    const target = wishes.find((w) => w.id === wishId);
    if (!target) return;

    const alreadyLiked = Boolean(likedMap[wishId]);
    const delta = alreadyLiked ? -1 : 1;
    const prevHearts = Number(target.hearts) || 0;
    const optimisticHearts = Math.max(0, prevHearts + delta);

    pendingHeartIdsRef.current.add(wishId);
    setLikedMap((prev) => {
      const next = { ...prev, [wishId]: !alreadyLiked };
      saveLikedWishMap(next, likedUserKey);
      return next;
    });
    setWishes((prev) => prev.map((w) => (w.id === wishId ? { ...w, hearts: optimisticHearts } : w)));

    if (!alreadyLiked) {
      setHeartBurstId(wishId);
      setTimeout(() => setHeartBurstId((cur) => (cur === wishId ? null : cur)), 650);
    }

    try {
      const res = await toggleNoelWishHeart(target, delta);
      if (res.ok) {
        setWishes((prev) => prev.map((w) => (w.id === wishId ? { ...w, hearts: res.hearts } : w)));
      } else {
        // Rollback nếu Firestore từ chối/mất kết nối để UI luôn khớp với server
        setLikedMap((prev) => {
          const next = { ...prev, [wishId]: alreadyLiked };
          saveLikedWishMap(next, likedUserKey);
          return next;
        });
        setWishes((prev) => prev.map((w) => (w.id === wishId ? { ...w, hearts: prevHearts } : w)));
      }
    } finally {
      pendingHeartIdsRef.current.delete(wishId);
    }
  };

  const handleAdminDeleteWish = async (wishId, e) => {
    if (e) e.stopPropagation();
    if (!isAdmin) return;
    if (autoBoostState.running && autoBoostState.targetWishId === wishId) {
      stopAutoBoost();
    }
    await deleteNoelWishAsAdmin(wishId);
    setWishes((prev) => prev.filter((w) => w.id !== wishId));
    if (selectedWishId === wishId) setSelectedWishId(null);
  };

  const handleAdminInstantBoost = async (wishId, amount, e) => {
    if (e) e.stopPropagation();
    if (!isAdmin) return;
    const safeAmount = Math.max(1, Math.min(9999, Math.round(Number(amount) || 0)));
    if (safeAmount <= 0 || adminBoostBusyId === wishId) return;

    const target = wishesRef.current.find((w) => w.id === wishId);
    if (!target) return;

    const prevHearts = Number(target.hearts) || 0;
    setAdminBoostBusyId(wishId);
    setWishes((prev) => prev.map((w) => (w.id === wishId ? { ...w, hearts: prevHearts + safeAmount } : w)));
    setHeartBurstId(wishId);
    setTimeout(() => setHeartBurstId((cur) => (cur === wishId ? null : cur)), 650);

    try {
      const res = await boostNoelWishHeartsAsAdmin(target, safeAmount);
      if (res.ok) {
        setWishes((prev) => prev.map((w) => (w.id === wishId ? { ...w, hearts: res.hearts } : w)));
        showAdminNotice(`Đã boost +${safeAmount} tim cho "${target.author}"!`);
      } else {
        setWishes((prev) => prev.map((w) => (w.id === wishId ? { ...w, hearts: prevHearts } : w)));
        showAdminNotice('Không thể đồng bộ Firestore — kiểm tra đăng nhập Google Admin.');
      }
    } finally {
      setAdminBoostBusyId((cur) => (cur === wishId ? null : cur));
    }
  };

  const startAutoBoost = useCallback(
    ({ mode, wishId = null, total = autoBoostTargetTotal, speed = autoBoostSpeed }) => {
      if (!isAdmin) return;
      const safeTotal = Math.max(1, Math.min(9999, Math.round(Number(total) || 0)));
      if (safeTotal <= 0) return;

      stopAutoBoost();
      autoBoostActiveRef.current = true;
      setAutoBoostState({
        running: true,
        mode,
        targetWishId: mode === 'single' ? wishId : null,
        added: 0,
        total: safeTotal,
      });

      const runStep = async (currentAdded) => {
        if (!autoBoostActiveRef.current) return;
        const remaining = safeTotal - currentAdded;
        if (remaining <= 0) {
          stopAutoBoost(`Hoàn tất Auto-Boost +${safeTotal} tim!`);
          return;
        }

        const pool = wishesRef.current;
        let target = null;
        if (mode === 'single') {
          target = pool.find((w) => w.id === wishId) || null;
        } else {
          const onTree = pool.slice(0, treeHooks.length);
          const candidates = onTree.length > 0 ? onTree : pool;
          if (candidates.length > 0) {
            target = candidates[Math.floor(Math.random() * candidates.length)];
          }
        }

        if (!target) {
          stopAutoBoost('Không còn điều ước phù hợp để boost.');
          return;
        }

        const chunk =
          speed === 'turbo'
            ? Math.min(remaining, 5)
            : Math.min(remaining, Math.floor(Math.random() * 3) + 1);

        const res = await boostNoelWishHeartsAsAdmin(target, chunk);
        if (!autoBoostActiveRef.current) return;

        if (!res.ok) {
          stopAutoBoost('Auto-Boost tạm dừng: lỗi đồng bộ Firestore.');
          return;
        }

        const nextAdded = currentAdded + chunk;
        setWishes((prev) => prev.map((w) => (w.id === target.id ? { ...w, hearts: res.hearts } : w)));
        setHeartBurstId(target.id);
        setTimeout(() => setHeartBurstId((cur) => (cur === target.id ? null : cur)), 500);
        setAutoBoostState((prev) => ({ ...prev, added: nextAdded }));

        if (nextAdded >= safeTotal) {
          stopAutoBoost(`Hoàn tất Auto-Boost +${safeTotal} tim!`);
          return;
        }

        const delayMs = speed === 'turbo' ? 550 : 900 + Math.floor(Math.random() * 800);
        autoBoostTimerRef.current = setTimeout(() => {
          runStep(nextAdded);
        }, delayMs);
      };

      runStep(0);
    },
    [isAdmin, autoBoostTargetTotal, autoBoostSpeed, stopAutoBoost]
  );

  const handleSubmitWish = async (e) => {
    e.preventDefault();
    const cleanText = wishText.trim();
    if (!cleanText) return;
    const cleanAuthor = authorName.trim() || user?.displayName || 'ẩn danh săn A+';

    const newWish = await addNoelWish({
      author: cleanAuthor,
      authorEmail: user?.email || '',
      isAdmin,
      ornament: pickedOrnament.icon,
      color: pickedOrnament.color,
      text: cleanText,
    });

    setWishes((prev) => (prev.some((w) => w.id === newWish.id) ? prev : [newWish, ...prev]));
    setWishText('');
    setJustPosted(true);
    setSelectedWishId(newWish.id);
    setTimeout(() => setJustPosted(false), 2600);
  };

  const handleStepWish = (dir) => {
    if (selectedWishIndex < 0 || wishes.length === 0) return;
    const nextIdx = (selectedWishIndex + dir + wishes.length) % wishes.length;
    setSelectedWishId(wishes[nextIdx].id);
  };

  return (
    <>
      {!hideFloatingWidget && (
        <div className="mt-8 flex justify-end xl:fixed xl:bottom-5 xl:right-5 xl:z-30 xl:m-0">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex items-center gap-2 rounded-2xl border-2 border-[#1E3528] bg-[#A61C1C] px-4 py-3 text-xs font-extrabold uppercase text-[#FAF7F0] shadow-[4px_4px_0px_#1E3528]"
          >
            <span>{treeLayout.headerEmoji}</span>
            <span>{treeLayout.floatingLabel} ({wishes.length})</span>
          </button>
        </div>
      )}

      {/* MODAL CÂY ĐIỀU ƯỚC THEO TỪNG SỰ KIỆN */}
      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#142018]/75 p-2 sm:p-4"
          onClick={handleClose}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-pop relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-2 border-[#1E3528] bg-[#F4EFE2] shadow-[8px_8px_0px_#1E3528]"
          >
            {/* Header Modal phẳng theo sự kiện */}
            <div
              style={{ backgroundColor: treeLayout.headerBg }}
              className="flex shrink-0 items-center justify-between border-b-2 border-[#1E3528] px-4 py-3.5 text-[#FAF7F0] sm:px-6"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#FAF7F0]/30 bg-[#A61C1C] text-xl">
                  {treeLayout.headerEmoji}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg font-bold uppercase tracking-wider sm:text-xl">
                      {treeLayout.modalTitle}
                    </h2>
                    <span
                      style={{ backgroundColor: treeLayout.badgeBg }}
                      className="rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FAF7F0]"
                    >
                      {wishes.length} điều ước • {totalHearts} tim
                    </span>
                  </div>
                  <p className="text-[11px] text-[#F4E6C8]">
                    {treeLayout.modalSubtitle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg border border-[#FAF7F0]/30 bg-black/20 p-1.5 text-[#FAF7F0] transition hover:bg-[#A61C1C]"
                aria-label="Đóng"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body 2 cột */}
            <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-4 lg:grid-cols-[1.12fr_0.88fr] sm:p-6">
              {/* CỘT TRÁI: CÂY SỰ KIỆN MẮC ĐIỀU ƯỚC TRỰC TIẾP TRÊN CÀNH */}
              <div className="relative flex flex-col items-center justify-between rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-4 shadow-[4px_4px_0px_#D5C7A9]">
                <div className="mb-1 flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-[#C8B99B] bg-[#EAE1CE] px-2.5 py-1 text-[11px] font-bold text-[#1E3528]">
                    <Sparkles className="h-3.5 w-3.5 text-[#A61C1C]" />
                    {treeLayout.tagVariant === 'tet_lixi'
                      ? 'Bấm vào bao lì xì treo trên cành để mở'
                      : 'Bấm vào thẻ mắc trên cành để phóng to'}
                  </span>
                  <span className="text-[11px] font-bold text-[#8B1515]">{treeLayout.witnessText}</span>
                </div>

                {/* Cả cây VÀ toàn bộ thẻ/bao lì xì nằm chung trong 1 khối animate-tree-wobble -> rung rinh cùng nhau 100%! */}
                <div
                  className={`animate-tree-wobble relative mx-auto my-1 w-full max-w-[390px] select-none ${treeLayout.aspectClass}`}
                >
                  <img
                    src={theme?.heroCenter?.centerpieceImageUrl || '/images/noel/christmas-tree.png?v=3'}
                    alt={theme?.heroCenter?.centerpieceAlt || treeLayout.modalTitle}
                    draggable={false}
                    className="h-full w-full object-contain"
                  />

                  {/* Các thẻ / bao lì xì treo theo đúng tọa độ riêng của từng sự kiện */}
                  {treeWishes.map((wish, idx) => {
                    const hook = treeHooks[idx];
                    if (!hook) return null;
                    const isSelected = selectedWishId === wish.id;
                    const shortName =
                      wish.author.length > 7 ? `${wish.author.slice(0, 6)}…` : wish.author;

                    // DẠNG BAO LÌ XÌ ĐỎ VIỀN VÀNG RIÊNG CHO TẾT
                    if (treeLayout.tagVariant === 'tet_lixi') {
                      return (
                        <button
                          key={wish.id}
                          type="button"
                          onClick={() => setSelectedWishId(wish.id)}
                          style={{
                            left: `${hook.x}%`,
                            top: `${hook.y}%`,
                            animationDelay: `${(idx % 5) * 0.45}s`,
                          }}
                          title={`${wish.author}: "${wish.text}"`}
                          className={`animate-ornament-sway group absolute flex cursor-pointer flex-col items-center transition-transform duration-150 hover:z-30 hover:scale-112 focus:z-30 ${
                            isSelected ? 'z-30 scale-112' : 'z-20'
                          }`}
                        >
                          {/* Khoen tròn vàng móc lên cành mai */}
                          <span className="h-2.5 w-2.5 rounded-full border-[1.6px] border-[#5C1D12] bg-[#F6CE46] shadow-xs" />
                          {/* Dây chỉ vàng treo bao lì xì */}
                          <span className="-mt-0.5 h-2.5 w-[2px] bg-[#D97706]" />
                          {/* Thân bao lì xì đỏ viền vàng */}
                          <div
                            className={`relative -mt-0.5 flex w-[50px] flex-col items-center overflow-hidden rounded-md border-[1.8px] border-[#5C1D12] bg-[#C62828] px-1 pt-0 pb-1 shadow-[2px_2px_0px_#5C1D12] ${
                              isSelected ? 'ring-2 ring-[#F6CE46]' : ''
                            }`}
                          >
                            {/* Nắp tam giác viền vàng của bao lì xì */}
                            <svg viewBox="0 0 50 13" className="w-full shrink-0" aria-hidden="true">
                              <path d="M0,0 L50,0 L25,10 Z" fill="#991B1B" />
                              <path
                                d="M0,1 L25,10 L50,1"
                                fill="none"
                                stroke="#F6CE46"
                                strokeWidth="1.6"
                                strokeLinejoin="round"
                              />
                              <circle cx="25" cy="9.5" r="2.6" fill="#F6CE46" stroke="#5C1D12" strokeWidth="0.9" />
                            </svg>

                            <span className="mt-0.5 w-full truncate text-center text-[8.5px] leading-tight font-extrabold text-[#FEF3C7]">
                              {shortName}
                            </span>

                            <span
                              className={`mt-0.5 inline-flex items-center gap-0.5 rounded-sm bg-[#F6CE46] px-1 text-[8px] font-black text-[#7F1D1D] ${
                                heartBurstId === wish.id ? 'animate-heart-pop bg-[#FFFBEB] text-[#B91C1C]' : ''
                              }`}
                            >
                              ❤️ {wish.hearts}
                            </span>
                          </div>
                          {/* Tua rua đỏ vàng nhỏ dưới đáy bao lì xì */}
                          <span className="-mt-0.5 h-2 w-[2px] bg-[#F6CE46]" />
                          <span className="-mt-0.5 h-1.5 w-1.5 rounded-full bg-[#B91C1C] border border-[#5C1D12]" />
                        </button>
                      );
                    }

                    // DẠNG THẺ GIẤY MẶC ĐỊNH CHO NOEL & SỰ KIỆN KHÁC
                    return (
                      <button
                        key={wish.id}
                        type="button"
                        onClick={() => setSelectedWishId(wish.id)}
                        style={{
                          left: `${hook.x}%`,
                          top: `${hook.y}%`,
                          animationDelay: `${(idx % 5) * 0.5}s`,
                        }}
                        title={`${wish.author}: "${wish.text}"`}
                        className={`animate-ornament-sway group absolute flex cursor-pointer flex-col items-center transition-transform duration-150 hover:z-30 hover:scale-112 focus:z-30 ${
                          isSelected ? 'z-30 scale-112' : 'z-20'
                        }`}
                      >
                        {/* Đinh ghim vàng móc thẳng trên cành thông */}
                        <span className="h-2.5 w-2.5 rounded-full border-[1.8px] border-[#1E3528] bg-[#F6CE46] shadow-xs" />
                        {/* Sợi dây chỉ đỏ treo thẻ */}
                        <span className="-mt-0.5 h-2.5 w-[2px] bg-[#8C1D1D]" />
                        {/* Thẻ giấy điều ước nhỏ gọn treo đung đưa dưới cành */}
                        <div
                          className={`relative -mt-0.5 flex w-[58px] flex-col items-center rounded-md border-[1.8px] border-[#1E3528] bg-[#FFFDF7] px-1 pt-0.5 pb-1 shadow-[2px_2px_0px_#1E3528] ${
                            isSelected ? 'ring-2 ring-[#F6CE46]' : ''
                          }`}
                        >
                          <span
                            style={{ backgroundColor: wish.color || '#A61C1C' }}
                            className="mb-0.5 h-1.5 w-full rounded-xs"
                          />
                          <span className="w-full truncate text-center text-[9px] leading-tight font-extrabold text-[#1E3528]">
                            {wish.ornament} {shortName}
                          </span>
                          <span
                            className={`mt-0.5 inline-flex items-center gap-0.5 rounded-sm bg-[#F8E2E2] px-1 text-[8.5px] font-extrabold text-[#A61C1C] ${
                              heartBurstId === wish.id ? 'animate-heart-pop bg-[#F6CE46] text-[#1E3528]' : ''
                            }`}
                          >
                            ❤️ {wish.hearts}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Bé mèo đứng canh dưới chân khung cây */}
                <div className="pointer-events-none absolute bottom-2 left-3 hidden sm:block">
                  <CatTreeMascot
                    className="w-20"
                    interactive={false}
                    imageUrl={theme?.mascot?.imageUrl}
                    blinkImageUrl={theme?.mascot?.blinkImageUrl}
                    alt={theme?.mascot?.alt}
                  />
                </div>
              </div>

              {/* CỘT PHẢI: CÔNG CỤ ADMIN BOOST + VIẾT ĐIỀU ƯỚC + DANH SÁCH LỜI CHÚC */}
              <div className="flex flex-col gap-4">
                {isAdmin && (
                  <div className="rounded-2xl border-2 border-[#1E3528] bg-[#F6E7C1] p-3.5 shadow-[4px_4px_0px_#1E3528]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#1E3528] bg-[#F6CE46] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#1E3528]">
                          <Crown className="h-3 w-3" />
                          Admin Boost Tim
                        </span>
                        <span className="text-[11px] font-bold text-[#3E4537]">
                          {autoBoostState.running
                            ? `Đang thả ${autoBoostState.added}/${autoBoostState.total} tim...`
                            : 'Tự động rải tim toàn cây hoặc từng thẻ'}
                        </span>
                      </div>

                      {autoBoostState.running ? (
                        <button
                          type="button"
                          onClick={() => stopAutoBoost('Đã dừng Auto-Boost tim.')}
                          className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1E3528] bg-[#A61C1C] px-2.5 py-1 text-[11px] font-extrabold uppercase text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] transition hover:bg-[#8B1616]"
                        >
                          <Square className="h-3 w-3 fill-current" />
                          Dừng ({autoBoostState.added}/{autoBoostState.total})
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startAutoBoost({ mode: 'all', total: autoBoostTargetTotal, speed: autoBoostSpeed })}
                          disabled={wishes.length === 0}
                          className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1E3528] bg-[#2E5A36] px-2.5 py-1 text-[11px] font-extrabold uppercase text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] transition hover:bg-[#1E3528] disabled:opacity-50"
                        >
                          <Play className="h-3 w-3 fill-current" />
                          Auto toàn cây (+{autoBoostTargetTotal})
                        </button>
                      )}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#C8B99B] pt-2.5">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="mr-1 text-[10px] font-extrabold uppercase text-[#5C6352]">Mục tiêu:</span>
                        {[30, 50, 100, 200].map((qty) => (
                          <button
                            key={qty}
                            type="button"
                            onClick={() => setAutoBoostTargetTotal(qty)}
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-extrabold transition ${
                              autoBoostTargetTotal === qty
                                ? 'border-[#1E3528] bg-[#1E3528] text-[#F6CE46]'
                                : 'border-[#C8B99B] bg-[#FAF7F0] text-[#1E3528] hover:border-[#1E3528]'
                            }`}
                          >
                            +{qty}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setAutoBoostSpeed('natural')}
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold transition ${
                            autoBoostSpeed === 'natural'
                              ? 'border-[#1E3528] bg-[#4A5D23] text-[#FAF7F0]'
                              : 'border-[#C8B99B] bg-[#FAF7F0] text-[#1E3528] hover:border-[#1E3528]'
                          }`}
                        >
                          Tự nhiên
                        </button>
                        <button
                          type="button"
                          onClick={() => setAutoBoostSpeed('turbo')}
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold transition ${
                            autoBoostSpeed === 'turbo'
                              ? 'border-[#1E3528] bg-[#A61C1C] text-[#FAF7F0]'
                              : 'border-[#C8B99B] bg-[#FAF7F0] text-[#1E3528] hover:border-[#1E3528]'
                          }`}
                        >
                          Siêu tốc
                        </button>
                      </div>
                    </div>

                    {autoBoostState.running && autoBoostState.total > 0 && (
                      <div className="mt-2 h-2 w-full overflow-hidden rounded-full border border-[#1E3528] bg-[#FAF7F0]">
                        <div
                          className="h-full bg-[#A61C1C] transition-all duration-300"
                          style={{
                            width: `${Math.min(100, Math.round((autoBoostState.added / autoBoostState.total) * 100))}%`,
                          }}
                        />
                      </div>
                    )}

                    {adminBoostNotice && (
                      <p className="mt-2 rounded-lg border border-[#C8B99B] bg-[#FAF7F0] px-2.5 py-1 text-[11px] font-bold text-[#1E3528]">
                        {adminBoostNotice}
                      </p>
                    )}
                  </div>
                )}

                <form
                  onSubmit={handleSubmitWish}
                  className="rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-4 shadow-[4px_4px_0px_#D5C7A9]"
                >
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold uppercase tracking-wide text-[#1E3528]">
                      {treeLayout.formTitle}
                    </h3>
                    {justPosted && (
                      <span className="rounded bg-[#E2EFE4] px-2 py-0.5 text-[11px] font-bold text-[#1E4620]">
                        {treeLayout.postedBadge}
                      </span>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    <input
                      type="text"
                      maxLength={32}
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      placeholder="Biệt danh (VD: beau, bí đè, linh dương đầu bò...)"
                      className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-3 py-2 text-xs font-semibold text-[#1F241D] outline-none focus:border-[#1E3528]"
                    />

                    <textarea
                      rows={3}
                      maxLength={220}
                      value={wishText}
                      onChange={(e) => setWishText(e.target.value)}
                      placeholder={treeLayout.formPlaceholder}
                      className="w-full resize-none rounded-xl border-2 border-[#C8B99B] bg-white px-3 py-2 text-xs leading-relaxed text-[#1F241D] outline-none focus:border-[#1E3528]"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        {ornamentChoices.map((opt) => {
                          const active = pickedOrnament.icon === opt.icon;
                          return (
                            <button
                              key={opt.icon}
                              type="button"
                              onClick={() => setPickedOrnament(opt)}
                              title={opt.label}
                              className={`flex h-8 w-8 items-center justify-center rounded-lg border-2 text-sm transition ${
                                active
                                  ? 'border-[#1E3528] bg-[#EAE1CE] scale-105'
                                  : 'border-[#D5C7A9] bg-white hover:border-[#4A5D23]'
                              }`}
                            >
                              {opt.icon}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="submit"
                        disabled={!wishText.trim()}
                        className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E3528] bg-[#A61C1C] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] transition hover:bg-[#8B1616] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {treeLayout.submitLabel}
                      </button>
                    </div>
                  </div>
                </form>

                {/* Danh sách toàn bộ lời chúc */}
                <div className="flex flex-1 flex-col rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-4 shadow-[4px_4px_0px_#D5C7A9]">
                  <div className="mb-2.5 flex items-center justify-between border-b border-[#D5C7A9] pb-2">
                    <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#1E3528]">
                      Lời chúc trên cây ({wishes.length})
                    </h3>
                    <span className="text-[11px] font-semibold text-[#5C6352]">Bấm để phóng to</span>
                  </div>

                  <div className="max-h-[300px] space-y-2 overflow-y-auto pr-1">
                    {wishes.map((w) => {
                      const isLiked = Boolean(likedMap[w.id]);
                      return (
                        <div
                          key={w.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => setSelectedWishId(w.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setSelectedWishId(w.id);
                            }
                          }}
                          className="group flex cursor-pointer items-start justify-between gap-2.5 rounded-xl border-2 border-[#D5C7A9] bg-white p-3 transition hover:border-[#1E3528] hover:bg-[#FFFDF8]"
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-2.5">
                            <span
                              style={{ backgroundColor: w.color || '#A61C1C' }}
                              className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#1E3528] text-sm"
                            >
                              {w.ornament || '🎁'}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate text-xs font-extrabold text-[#1E3528]">
                                  {w.author}
                                </span>
                                {w.isAdmin && (
                                  <span className="rounded bg-[#F6CE46] px-1.5 py-0.2 text-[9px] font-black text-[#1E3528]">
                                    ADMIN
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#3E4537]">
                                {w.text}
                              </p>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => handleToggleHeart(w.id, e)}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-extrabold transition ${
                                isLiked
                                  ? 'border-[#A61C1C] bg-[#A61C1C] text-[#FAF7F0]'
                                  : 'border-[#D5C7A9] bg-[#F4EFE2] text-[#A61C1C] hover:border-[#A61C1C]'
                              }`}
                              title="Thả tim lời chúc này"
                            >
                              <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-current' : ''}`} />
                              <span>{w.hearts}</span>
                            </button>
                            {isAdmin && (
                              <>
                                <button
                                  type="button"
                                  disabled={adminBoostBusyId === w.id}
                                  onClick={(e) => handleAdminInstantBoost(w.id, 10, e)}
                                  className="inline-flex items-center gap-0.5 rounded-lg border border-[#1E3528] bg-[#F6CE46] px-1.5 py-1 text-[11px] font-black text-[#1E3528] transition hover:bg-[#E5BC35] disabled:opacity-50"
                                  title="Admin: Boost nhanh +10 tim"
                                >
                                  <Zap className="h-3 w-3 fill-current" />
                                  +10
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => handleAdminDeleteWish(w.id, e)}
                                  className="rounded-lg border border-[#A61C1C] bg-[#F8E2E2] p-1.5 text-[#A61C1C] transition hover:bg-[#A61C1C] hover:text-[#FAF7F0]"
                                  title="Admin: Xóa lời chúc này"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* OVERLAY PHÓNG TO LỜI CHÚC KHI BẤM VÀO THẺ MẮC TRÊN CÂY */}
            {selectedWish && (
              <div
                className="absolute inset-0 z-40 flex items-center justify-center bg-[#142018]/65 p-4"
                onClick={() => setSelectedWishId(null)}
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="animate-modal-pop relative max-h-[88vh] w-full max-w-md overflow-y-auto rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-6 shadow-[8px_8px_0px_#1E3528]"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedWishId(null)}
                    className="absolute top-3.5 right-3.5 rounded-lg border border-[#C8B99B] bg-[#EAE1CE] p-1 text-[#1E3528] transition hover:bg-[#A61C1C] hover:text-[#FAF7F0]"
                    aria-label="Đóng thẻ điều ước"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  <div className="flex items-center gap-3">
                    <span
                      style={{ backgroundColor: selectedWish.color || '#A61C1C' }}
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#1E3528] text-2xl shadow-[3px_3px_0px_#1E3528]"
                    >
                      {selectedWish.ornament || '🎁'}
                    </span>
                    <div>
                      <span className="inline-block rounded bg-[#EAE1CE] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#A61C1C]">
                        {treeLayout.cardBadgeLabel}
                      </span>
                      <h4 className="font-display mt-0.5 text-lg font-bold text-[#1E3528]">
                        {selectedWish.author}
                      </h4>
                      <span className="text-[11px] text-[#5C6352]">{selectedWish.createdAt || treeLayout.defaultDateText}</span>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl border-2 border-dashed border-[#C8B99B] bg-[#FFFDF8] p-4">
                    <p className="text-base leading-relaxed font-medium text-[#1F241D]">
                      “{selectedWish.text}”
                    </p>
                  </div>

                  {/* BẢNG ĐIỀU KHIỂN ADMIN BOOST TIM — CHỈ HIỆN CHO duncar1804@gmail.com */}
                  {isAdmin && (
                    <div className="mt-4 rounded-xl border-2 border-[#1E3528] bg-[#F6E7C1] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded border border-[#1E3528] bg-[#F6CE46] px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#1E3528]">
                          <Crown className="h-3 w-3" />
                          Admin Boost Tim
                        </span>
                        <span className="text-[11px] font-bold text-[#3E4537]">
                          Đồng bộ online cho mọi người
                        </span>
                      </div>

                      {/* Boost nhanh tức thì */}
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {[10, 25, 50, 100].map((qty) => (
                          <button
                            key={qty}
                            type="button"
                            disabled={adminBoostBusyId === selectedWish.id}
                            onClick={(e) => handleAdminInstantBoost(selectedWish.id, qty, e)}
                            className="inline-flex items-center gap-0.5 rounded-lg border-2 border-[#1E3528] bg-[#FAF7F0] px-2.5 py-1 text-xs font-extrabold text-[#A61C1C] shadow-[2px_2px_0px_#1E3528] transition hover:bg-[#F6CE46] hover:text-[#1E3528] active:translate-y-0.5 disabled:opacity-50"
                          >
                            <Zap className="h-3 w-3" />
                            +{qty}
                          </button>
                        ))}
                      </div>

                      {/* Nhập số tim tùy chọn */}
                      <div className="mt-2 flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          max={9999}
                          value={adminCustomAmount}
                          onChange={(e) => setAdminCustomAmount(e.target.value)}
                          placeholder="Số tim..."
                          className="w-24 rounded-lg border-2 border-[#1E3528] bg-white px-2.5 py-1 text-xs font-bold text-[#1E3528] outline-none"
                        />
                        <button
                          type="button"
                          disabled={adminBoostBusyId === selectedWish.id}
                          onClick={(e) => handleAdminInstantBoost(selectedWish.id, Number(adminCustomAmount) || 10, e)}
                          className="rounded-lg border-2 border-[#1E3528] bg-[#1E3528] px-3 py-1 text-xs font-extrabold text-[#F6CE46] transition hover:bg-[#294636] disabled:opacity-50"
                        >
                          Cộng ngay
                        </button>
                      </div>

                      {/* Auto-Boost tự động nhảy tim theo nhịp */}
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#C8B99B] pt-2.5">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setAutoBoostSpeed('natural')}
                            className={`rounded border px-2 py-0.5 text-[10px] font-extrabold ${
                              autoBoostSpeed === 'natural'
                                ? 'border-[#1E3528] bg-[#4A5D23] text-[#FAF7F0]'
                                : 'border-[#C8B99B] bg-[#FAF7F0] text-[#1E3528]'
                            }`}
                          >
                            Tự nhiên
                          </button>
                          <button
                            type="button"
                            onClick={() => setAutoBoostSpeed('turbo')}
                            className={`rounded border px-2 py-0.5 text-[10px] font-extrabold ${
                              autoBoostSpeed === 'turbo'
                                ? 'border-[#1E3528] bg-[#A61C1C] text-[#FAF7F0]'
                                : 'border-[#C8B99B] bg-[#FAF7F0] text-[#1E3528]'
                            }`}
                          >
                            Siêu tốc
                          </button>
                        </div>

                        {autoBoostState.running && autoBoostState.targetWishId === selectedWish.id ? (
                          <button
                            type="button"
                            onClick={() => stopAutoBoost('Đã dừng Auto-Boost cho thẻ này.')}
                            className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1E3528] bg-[#A61C1C] px-3 py-1 text-[11px] font-extrabold uppercase text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528]"
                          >
                            <Square className="h-3 w-3 fill-current" />
                            Dừng ({autoBoostState.added}/{autoBoostState.total})
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              startAutoBoost({
                                mode: 'single',
                                wishId: selectedWish.id,
                                total: Math.max(1, Number(adminCustomAmount) || autoBoostTargetTotal),
                                speed: autoBoostSpeed,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1E3528] bg-[#2E5A36] px-3 py-1 text-[11px] font-extrabold uppercase text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] transition hover:bg-[#1E3528]"
                          >
                            <Play className="h-3 w-3 fill-current" />
                            Auto thả +{Math.max(1, Number(adminCustomAmount) || autoBoostTargetTotal)} tim
                          </button>
                        )}
                      </div>

                      {adminBoostNotice && (
                        <p className="mt-2 rounded-md border border-[#C8B99B] bg-[#FAF7F0] px-2 py-1 text-[11px] font-bold text-[#1E3528]">
                          {adminBoostNotice}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="mt-5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleStepWish(-1)}
                        className="rounded-lg border-2 border-[#1E3528] bg-[#F4EFE2] p-2 text-[#1E3528] transition hover:bg-[#EAE1CE]"
                        title="Điều ước trước"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStepWish(1)}
                        className="rounded-lg border-2 border-[#1E3528] bg-[#F4EFE2] p-2 text-[#1E3528] transition hover:bg-[#EAE1CE]"
                        title="Điều ước tiếp theo"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={(e) => handleAdminDeleteWish(selectedWish.id, e)}
                          className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#A61C1C] bg-[#F8E2E2] px-3.5 py-2.5 text-xs font-extrabold text-[#A61C1C] transition hover:bg-[#A61C1C] hover:text-[#FAF7F0]"
                          title="Admin: Xóa lời chúc này"
                        >
                          <Trash2 className="h-4 w-4" />
                          Xóa
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => handleToggleHeart(selectedWish.id, e)}
                        className={`relative inline-flex items-center gap-2 rounded-xl border-2 border-[#1E3528] px-5 py-2.5 text-sm font-extrabold shadow-[3px_3px_0px_#1E3528] transition active:translate-y-0.5 ${
                          likedMap[selectedWish.id]
                            ? 'bg-[#A61C1C] text-[#FAF7F0]'
                            : 'bg-[#EAE1CE] text-[#A61C1C] hover:bg-[#F8E2E2]'
                        }`}
                      >
                        <Heart
                          className={`h-5 w-5 ${likedMap[selectedWish.id] ? 'fill-current' : ''} ${
                            heartBurstId === selectedWish.id ? 'animate-heart-pop' : ''
                          }`}
                        />
                        <span>{selectedWish.hearts} tim</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export default memo(OngGiaNoAn);
