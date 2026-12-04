import { useState, useEffect, useRef, useMemo, useCallback, memo } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  List,
  X,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Columns2,
  FileText,
  Download,
  Sparkles,
  Bookmark,
  Search,
  CheckCircle2,
  ArrowRightLeft,
  Lock,
  Globe,
  UserPlus,
  Trash2,
  ShieldCheck,
} from 'lucide-react';
import { isAdminUser } from '../utils/rankSystem';
import {
  DEFAULT_CHEMISTRY_ACCESS,
  setChemistryPublicAccess,
  addChemistryAllowedUsers,
  removeChemistryAllowedUser,
} from '../utils/chemistryAccessService';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const PDF_URL = '/books/hoa-dai-cuong-ths-nguyen-quoc-vuong.pdf';
const BOOK_PAGE_STORAGE_KEY = 'odauhoccunggioi_chem_book_page_v1';
const BOOK_BOOKMARKS_STORAGE_KEY = 'odauhoccunggioi_chem_book_bookmarks_v1';

// Mục lục đầy đủ 307 trang — Tổng hợp đề thi & lời giải Hóa đại cương (ThS. Nguyễn Quốc Vương)
const BOOK_TOC_GROUPS = [
  {
    id: 'intro',
    label: 'Mở đầu & Giới hạn thi',
    badge: 'HK261',
    items: [
      { id: 'cover', title: 'Bìa trước — Hóa Đại Cương PRO', page: 1, tag: 'Bìa' },
      { id: 'hk261', title: 'Nội dung thi cuối kỳ HK261 (Giảm tải)', page: 2, tag: 'Quan trọng' },
      { id: 'toc', title: 'Mục lục sách gốc', page: 3, tag: 'tr. 3–4' },
    ],
  },
  {
    id: 'exams',
    label: 'Phần I — Bộ 13 Đề thi',
    badge: '13 đề',
    items: [
      { id: 'part1', title: 'Trang mở đầu Phần I — Đề thi', page: 5, isDivider: true },
      { id: 'e01', code: 'Đề 01', title: 'Đề thi cuối kỳ HK251', page: 6, pairPage: 102, pairLabel: 'Lời giải Đề 01' },
      { id: 'e02', code: 'Đề 02', title: 'Đề thi cuối kỳ HK242', page: 13, pairPage: 119, pairLabel: 'Lời giải Đề 02' },
      { id: 'e03', code: 'Đề 03', title: 'Đề ôn tập cuối kỳ HK221 – Đề 1', page: 19, pairPage: 133, pairLabel: 'Lời giải Đề 03' },
      { id: 'e04', code: 'Đề 04', title: 'Đề ôn tập cuối kỳ HK221 – Đề 2', page: 26, pairPage: 149, pairLabel: 'Lời giải Đề 04' },
      { id: 'e05', code: 'Đề 05', title: 'Đề ôn tập cuối kỳ HK221 – Đề 3', page: 33, pairPage: 165, pairLabel: 'Lời giải Đề 05' },
      { id: 'e06', code: 'Đề 06', title: 'Đề ôn tập cuối kỳ HK221 – Đề 4', page: 40, pairPage: 180, pairLabel: 'Lời giải Đề 06' },
      { id: 'e07', code: 'Đề 07', title: 'Đề thi cuối kỳ HK213', page: 47, pairPage: 194, pairLabel: 'Lời giải Đề 07' },
      { id: 'e08', code: 'Đề 08', title: 'Đề thi cuối kỳ HK211', page: 53, pairPage: 209, pairLabel: 'Lời giải Đề 08' },
      { id: 'e09', code: 'Đề 09', title: 'Đề thi cuối kỳ HK202 (Lớp DT)', page: 63, pairPage: 230, pairLabel: 'Lời giải Đề 09' },
      { id: 'e10', code: 'Đề 10', title: 'Đề thi cuối kỳ HK181', page: 68, pairPage: 241, pairLabel: 'Lời giải Đề 10' },
      { id: 'e11', code: 'Đề 11', title: 'Đề thi cuối kỳ ngày 02/07/2011', page: 74, pairPage: 253, pairLabel: 'Lời giải Đề 11' },
      { id: 'e12', code: 'Đề 12', title: 'Đề thi cuối kỳ ngày 15/02/2011', page: 82, pairPage: 271, pairLabel: 'Lời giải Đề 12' },
      { id: 'e13', code: 'Đề 13', title: 'Đề thi cuối kỳ ngày 20/01/2011', page: 92, pairPage: 290, pairLabel: 'Lời giải Đề 13' },
    ],
  },
  {
    id: 'solutions',
    label: 'Phần II — Lời giải chi tiết',
    badge: '13 bộ giải',
    items: [
      { id: 'part2', title: 'Trang mở đầu Phần II — Lời giải', page: 101, isDivider: true },
      { id: 's01', code: 'Giải 01', title: 'Lời giải Đề thi cuối kỳ HK251', page: 102, pairPage: 6, pairLabel: 'Về Đề 01' },
      { id: 's02', code: 'Giải 02', title: 'Lời giải Đề thi cuối kỳ HK242', page: 119, pairPage: 13, pairLabel: 'Về Đề 02' },
      { id: 's03', code: 'Giải 03', title: 'Lời giải Đề ôn tập HK221 – Đề 1', page: 133, pairPage: 19, pairLabel: 'Về Đề 03' },
      { id: 's04', code: 'Giải 04', title: 'Lời giải Đề ôn tập HK221 – Đề 2', page: 149, pairPage: 26, pairLabel: 'Về Đề 04' },
      { id: 's05', code: 'Giải 05', title: 'Lời giải Đề ôn tập HK221 – Đề 3', page: 165, pairPage: 33, pairLabel: 'Về Đề 05' },
      { id: 's06', code: 'Giải 06', title: 'Lời giải Đề ôn tập HK221 – Đề 4', page: 180, pairPage: 40, pairLabel: 'Về Đề 06' },
      { id: 's07', code: 'Giải 07', title: 'Lời giải Đề thi cuối kỳ HK213', page: 194, pairPage: 47, pairLabel: 'Về Đề 07' },
      { id: 's08', code: 'Giải 08', title: 'Lời giải Đề thi cuối kỳ HK211', page: 209, pairPage: 53, pairLabel: 'Về Đề 08' },
      { id: 's09', code: 'Giải 09', title: 'Lời giải Đề thi HK202 (Lớp DT)', page: 230, pairPage: 63, pairLabel: 'Về Đề 09' },
      { id: 's10', code: 'Giải 10', title: 'Lời giải Đề thi cuối kỳ HK181', page: 241, pairPage: 68, pairLabel: 'Về Đề 10' },
      { id: 's11', code: 'Giải 11', title: 'Lời giải Đề thi 02/07/2011', page: 253, pairPage: 74, pairLabel: 'Về Đề 11' },
      { id: 's12', code: 'Giải 12', title: 'Lời giải Đề thi 15/02/2011', page: 271, pairPage: 82, pairLabel: 'Về Đề 12' },
      { id: 's13', code: 'Giải 13', title: 'Lời giải Đề thi 20/01/2011', page: 290, pairPage: 92, pairLabel: 'Về Đề 13' },
    ],
  },
  {
    id: 'outro',
    label: 'Kết sách',
    badge: 'tr. 307',
    items: [
      { id: 'back-cover', title: 'Bìa sau — Tóm tắt 13 đề trong sách', page: 307, tag: 'Trang cuối' },
    ],
  },
];

const FLAT_TOC_ITEMS = BOOK_TOC_GROUPS.flatMap((g) => g.items).sort((a, b) => a.page - b.page);

const HK261_SCOPE_ROWS = [
  {
    chapter: 'VI – VII. Nhiệt động hóa học',
    reduced: 'Định luật Hess tính năng lượng mạng lưới tinh thể ion; tính ΔH theo năng lượng liên kết; tính ΔH, ΔS ở nhiệt độ khác 298 K.',
    note: 'Thi gần như đầy đủ, chiếm nhiều câu nhất',
    highlight: true,
  },
  {
    chapter: 'VIII. Cân bằng hóa học',
    reduced: 'Không có nội dung giảm tải.',
    note: 'Thi gần như đầy đủ',
    highlight: true,
  },
  {
    chapter: 'X. Động hóa học',
    reduced: 'Chỉ hỏi khái niệm, phương trình v = kC và các yếu tố ảnh hưởng (nồng độ, nhiệt độ, xúc tác). Không thi các dạng bài tính toán.',
    note: 'Chỉ hỏi khái niệm',
    highlight: false,
  },
  {
    chapter: 'XI. Dung dịch lỏng',
    reduced: 'Đương lượng; phương trình Clausius – Clapeyron; độ tan theo tích số tan.',
    note: 'Chỉ thi dung dịch phân tử',
    highlight: false,
  },
  {
    chapter: 'XII. Dung dịch điện ly',
    reduced: 'Không thi hoạt độ, các thuyết acid – base, thủy phân, tích số tan.',
    note: 'Thi i, α, hằng số điện ly, pH',
    highlight: false,
  },
  {
    chapter: 'Ngoài phạm vi',
    reduced: 'Điện hóa học (toàn bộ); các chương cấu tạo chất (I – V), phản ứng oxy hóa – khử.',
    note: 'Không thi cuối kỳ',
    excluded: true,
  },
];

function findCurrentTocItem(pageNum) {
  let active = FLAT_TOC_ITEMS[0];
  for (const item of FLAT_TOC_ITEMS) {
    if (item.page <= pageNum) {
      active = item;
    } else {
      break;
    }
  }
  return active;
}

/**
 * Render một trang PDF lên canvas với độ phân giải sắc nét (hỗ trợ HiDPI & huỷ task khi lật nhanh)
 */
const BookPageCanvas = memo(function BookPageCanvas({
  pdfDoc,
  pageNumber,
  targetWidth,
  side, // 'single' | 'left' | 'right' | 'cover'
  onClickPage,
  flipHint,
}) {
  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);
  const [rendering, setRendering] = useState(true);
  const [aspectRatio, setAspectRatio] = useState(1.414);

  useEffect(() => {
    if (!pdfDoc || !pageNumber || pageNumber < 1 || pageNumber > pdfDoc.numPages) return;
    let cancelled = false;
    setRendering(true);

    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        setAspectRatio(baseViewport.height / baseViewport.width);

        const cssWidth = Math.max(260, targetWidth);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const scale = (cssWidth / baseViewport.width) * dpr;
        const viewport = page.getViewport({ scale });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // ignore cancel error
          }
        }

        const ctx = canvas.getContext('2d', { alpha: false });
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(cssWidth)}px`;
        canvas.style.height = `${Math.floor((cssWidth * baseViewport.height) / baseViewport.width)}px`;

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const task = page.render({ canvasContext: ctx, viewport });
        renderTaskRef.current = task;
        await task.promise;
        if (!cancelled) {
          setRendering(false);
        }
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException' && !cancelled) {
          setRendering(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [pdfDoc, pageNumber, targetWidth]);

  const cornerRadiusClass =
    side === 'left'
      ? 'rounded-l-md rounded-r-none border-r border-[#C8B99B]'
      : side === 'right'
        ? 'rounded-r-md rounded-l-none border-l border-[#C8B99B]'
        : 'rounded-md';

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClickPage}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClickPage?.();
        }
      }}
      title={flipHint}
      style={{
        width: `${Math.floor(Math.max(260, targetWidth))}px`,
        minHeight: `${Math.floor(Math.max(260, targetWidth) * aspectRatio)}px`,
      }}
      className={`group relative select-none overflow-hidden bg-white transition-transform duration-200 ${cornerRadiusClass} ${
        onClickPage ? 'cursor-pointer' : ''
      }`}
    >
      <canvas ref={canvasRef} className="block h-auto w-full" />

      {/* Gáy sách bóng nhẹ tạo cảm giác sách giấy thật (màu phẳng, không dùng gradient) */}
      {side === 'left' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-2 bg-[#1E3528]/10"
        />
      )}
      {side === 'right' && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-2 bg-[#1E3528]/10"
        />
      )}

      {/* Số trang ở góc dưới */}
      <span
        className={`pointer-events-none absolute bottom-2 rounded border border-[#D5C7A9] bg-[#FAF7F0]/95 px-2 py-0.5 text-[10px] font-bold text-[#1E3528] opacity-0 transition-opacity duration-150 group-hover:opacity-100 ${
          side === 'left' ? 'left-2.5' : 'right-2.5'
        }`}
      >
        Trang {pageNumber}
      </span>

      {/* Gợi ý lật trang khi hover mép trang */}
      {flipHint && (
        <span
          className={`pointer-events-none absolute top-2.5 rounded border border-[#1E3528] bg-[#FAF7F0]/95 px-2 py-0.5 text-[10px] font-bold text-[#1E3528] opacity-0 transition-opacity duration-150 group-hover:opacity-100 ${
            side === 'left' ? 'left-2.5' : 'right-2.5'
          }`}
        >
          {flipHint}
        </span>
      )}

      {rendering && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#FAF7F0]/85 text-[#1E3528]">
          <BookOpen className="mb-1.5 h-6 w-6 animate-pulse text-[#A61C1C]" />
          <span className="text-xs font-bold">Đang mở trang {pageNumber}...</span>
        </div>
      )}
    </div>
  );
});

export default function ChemistryBookViewer({
  user = null,
  accessConfig = DEFAULT_CHEMISTRY_ACCESS,
  onAccessConfigChange = null,
}) {
  const isAdmin = isAdminUser(user);
  const [showAccessPanel, setShowAccessPanel] = useState(false);
  const [allowInput, setAllowInput] = useState('');
  const [accessBusy, setAccessBusy] = useState(false);
  const [accessNotice, setAccessNotice] = useState({ type: '', text: '' });

  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(307);
  const [loadingPdf, setLoadingPdf] = useState(true);
  const [loadProgress, setLoadProgress] = useState(0);
  const [pdfError, setPdfError] = useState('');

  const [currentPage, setCurrentPage] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(BOOK_PAGE_STORAGE_KEY));
      if (Number.isInteger(saved) && saved >= 1 && saved <= 307) return saved;
    } catch {
      // ignore
    }
    return 1;
  });

  const [bookmarks, setBookmarks] = useState(() => {
    try {
      const raw = localStorage.getItem(BOOK_BOOKMARKS_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [spreadMode, setSpreadMode] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [tocOpen, setTocOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : true
  );
  const [tocSearch, setTocSearch] = useState('');
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showScopeTable, setShowScopeTable] = useState(false);
  const [pageInput, setPageInput] = useState(String(currentPage));
  const [flipAnim, setFlipAnim] = useState(null); // 'next' | 'prev' | null

  const viewerRootRef = useRef(null);
  const stageRef = useRef(null);
  const touchStartXRef = useRef(null);
  const flipTimerRef = useRef(null);
  const [stageWidth, setStageWidth] = useState(900);

  // Tải file PDF sách Hóa Đại Cương
  useEffect(() => {
    let active = true;
    setLoadingPdf(true);
    setPdfError('');

    const loadingTask = pdfjsLib.getDocument({
      url: PDF_URL,
      cMapPacked: true,
    });

    loadingTask.onProgress = ({ loaded, total }) => {
      if (!active) return;
      if (total > 0) {
        setLoadProgress(Math.min(100, Math.round((loaded / total) * 100)));
      }
    };

    loadingTask.promise
      .then((doc) => {
        if (!active) return;
        setPdfDoc(doc);
        setNumPages(doc.numPages);
        setCurrentPage((prev) => Math.min(Math.max(1, prev), doc.numPages));
        setLoadingPdf(false);
      })
      .catch((err) => {
        if (!active) return;
        console.error('Failed to load chemistry PDF:', err);
        setPdfError('Không thể tải sách PDF Hóa đại cương. Vui lòng thử tải lại trang.');
        setLoadingPdf(false);
      });

    return () => {
      active = false;
      loadingTask.destroy().catch(() => {});
    };
  }, []);

  // Đo chiều rộng khung sách để tính kích thước trang vừa vặn
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setStageWidth(w);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [tocOpen, isFullscreen]);

  // Đồng bộ trạng thái Fullscreen của trình duyệt
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Lưu trang đang đọc
  useEffect(() => {
    setPageInput(String(currentPage));
    try {
      localStorage.setItem(BOOK_PAGE_STORAGE_KEY, String(currentPage));
    } catch {
      // ignore
    }
  }, [currentPage]);

  // Lưu bookmark
  useEffect(() => {
    try {
      localStorage.setItem(BOOK_BOOKMARKS_STORAGE_KEY, JSON.stringify(bookmarks));
    } catch {
      // ignore
    }
  }, [bookmarks]);

  // Tính các trang hiển thị ở chế độ sách đôi (Trang 1 bìa đứng 1 mình, sau đó 2-3, 4-5, ..., 306-307)
  const visiblePages = useMemo(() => {
    if (!spreadMode) return [currentPage];
    if (currentPage === 1) return [1];
    const leftPage = currentPage % 2 === 0 ? currentPage : currentPage - 1;
    const rightPage = leftPage + 1 <= numPages ? leftPage + 1 : null;
    return rightPage ? [leftPage, rightPage] : [leftPage];
  }, [spreadMode, currentPage, numPages]);

  const triggerFlip = useCallback((dir) => {
    setFlipAnim(dir);
    if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
    flipTimerRef.current = setTimeout(() => {
      setFlipAnim(null);
    }, 340);
  }, []);

  useEffect(() => {
    return () => {
      if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
    };
  }, []);

  const goToPage = useCallback(
    (targetPage, animateDir = null) => {
      const clamped = Math.min(Math.max(1, Number(targetPage) || 1), numPages);
      setCurrentPage((prev) => {
        if (clamped === prev) return prev;
        const dir = animateDir || (clamped > prev ? 'next' : 'prev');
        triggerFlip(dir);
        return clamped;
      });
    },
    [numPages, triggerFlip]
  );

  const handleNext = useCallback(() => {
    setCurrentPage((prev) => {
      if (prev >= numPages) return prev;
      let next;
      if (!spreadMode) {
        next = prev + 1;
      } else if (prev === 1) {
        next = 2;
      } else {
        const left = prev % 2 === 0 ? prev : prev - 1;
        next = Math.min(numPages, left + 2);
      }
      if (next !== prev) triggerFlip('next');
      return next;
    });
  }, [numPages, spreadMode, triggerFlip]);

  const handlePrev = useCallback(() => {
    setCurrentPage((prev) => {
      if (prev <= 1) return prev;
      let target;
      if (!spreadMode) {
        target = prev - 1;
      } else if (prev <= 3) {
        target = 1;
      } else {
        const left = prev % 2 === 0 ? prev : prev - 1;
        target = Math.max(1, left - 2);
      }
      if (target !== prev) triggerFlip('prev');
      return target;
    });
  }, [spreadMode, triggerFlip]);

  // Điều hướng bằng phím mũi tên ← / → / Home / End
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.target?.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'Home') {
        e.preventDefault();
        goToPage(1, 'prev');
      } else if (e.key === 'End') {
        e.preventDefault();
        goToPage(numPages, 'next');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev, goToPage, numPages]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement && viewerRootRef.current) {
        await viewerRootRef.current.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      // fallback: ignore
    }
  }, []);

  const toggleBookmark = useCallback(() => {
    setBookmarks((prev) => {
      if (prev.includes(currentPage)) {
        return prev.filter((p) => p !== currentPage);
      }
      return [...prev, currentPage].sort((a, b) => a - b);
    });
  }, [currentPage]);

  const isBookmarked = bookmarks.includes(currentPage);

  const activeTocItem = useMemo(() => findCurrentTocItem(currentPage), [currentPage]);

  const filteredTocGroups = useMemo(() => {
    const q = tocSearch.trim().toLowerCase();
    if (!q) return BOOK_TOC_GROUPS;
    return BOOK_TOC_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const hay = `${item.code || ''} ${item.title} trang ${item.page} ${item.tag || ''}`.toLowerCase();
        return hay.includes(q);
      }),
    })).filter((g) => g.items.length > 0);
  }, [tocSearch]);

  // Tính chiều rộng mỗi trang dựa theo khung hiển thị & mức zoom
  const pageCanvasWidth = useMemo(() => {
    const horizontalPadding = 40;
    const avail = Math.max(300, stageWidth - horizontalPadding);
    const isTwoPages = visiblePages.length === 2;
    const baseWidth = isTwoPages
      ? Math.min(520, Math.floor((avail - 24) / 2))
      : Math.min(680, avail);
    return Math.max(260, Math.floor(baseWidth * zoom));
  }, [stageWidth, visiblePages.length, zoom]);

  const handlePageInputSubmit = (e) => {
    e.preventDefault();
    const num = parseInt(pageInput, 10);
    if (!Number.isNaN(num)) {
      goToPage(num);
    } else {
      setPageInput(String(currentPage));
    }
  };

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current == null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) < 48) return;
    if (delta < 0) handleNext();
    else handlePrev();
  };

  const canGoPrev = currentPage > 1;
  const canGoNext = visiblePages[visiblePages.length - 1] < numPages;
  const progressPct = Math.round((currentPage / numPages) * 100);
  const allowedEmails = accessConfig?.allowedEmails || [];
  const allowedUids = accessConfig?.allowedUids || [];
  const allowedTotal = allowedEmails.length + allowedUids.length;
  const isPublicAccess = Boolean(accessConfig?.isPublic);

  const handleTogglePublic = async () => {
    if (!isAdmin || accessBusy) return;
    setAccessBusy(true);
    setAccessNotice({ type: '', text: '' });
    try {
      const next = await setChemistryPublicAccess(user, accessConfig, !isPublicAccess);
      onAccessConfigChange?.(next);
      setAccessNotice({
        type: 'success',
        text: next.isPublic
          ? 'Đã bật chia sẻ công khai Hóa đại cương cho tất cả mọi người!'
          : 'Đã tạm ẩn Hóa đại cương (chỉ Admin và người được cấp quyền mới xem được).',
      });
    } catch (err) {
      setAccessNotice({
        type: 'error',
        text: err?.message || 'Không thể cập nhật quyền truy cập.',
      });
    } finally {
      setAccessBusy(false);
    }
  };

  const handleAddAllowed = async (e) => {
    e.preventDefault();
    if (!isAdmin || accessBusy) return;
    setAccessBusy(true);
    setAccessNotice({ type: '', text: '' });
    try {
      const next = await addChemistryAllowedUsers(user, accessConfig, allowInput);
      onAccessConfigChange?.(next);
      setAllowInput('');
      setAccessNotice({
        type: 'success',
        text: 'Đã thêm vào danh sách được phép truy cập Hóa đại cương!',
      });
    } catch (err) {
      setAccessNotice({
        type: 'error',
        text: err?.message || 'Không thể thêm người truy cập.',
      });
    } finally {
      setAccessBusy(false);
    }
  };

  const handleRemoveAllowed = async (identifier) => {
    if (!isAdmin || accessBusy) return;
    setAccessBusy(true);
    setAccessNotice({ type: '', text: '' });
    try {
      const next = await removeChemistryAllowedUser(user, accessConfig, identifier);
      onAccessConfigChange?.(next);
      setAccessNotice({
        type: 'success',
        text: `Đã thu hồi quyền truy cập của ${identifier}.`,
      });
    } catch (err) {
      setAccessNotice({
        type: 'error',
        text: err?.message || 'Không thể xóa người này khỏi danh sách.',
      });
    } finally {
      setAccessBusy(false);
    }
  };

  return (
    <div
      ref={viewerRootRef}
      className={`rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] shadow-[5px_5px_0px_#D5C7A9] ${
        isFullscreen ? 'flex h-screen flex-col overflow-hidden rounded-none border-0 p-3 sm:p-4' : 'overflow-hidden'
      }`}
    >
      {/* THANH TIÊU ĐỀ SÁCH */}
      <div className="border-b-2 border-[#1E3528] bg-[#1E3528] px-4 py-3 text-[#FAF7F0] sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#FAF7F0] bg-[#A61C1C] text-[#FAF7F0]">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-bold uppercase tracking-wide sm:text-lg">
                  Tổng hợp đề thi & lời giải Hóa đại cương
                </h2>
                <span className="rounded bg-[#A61C1C] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FAF7F0]">
                  307 trang • 13 đề
                </span>
              </div>
              <p className="text-xs text-[#EAE1CE]">
                Biên soạn: <strong className="text-[#FAF7F0]">ThS. Nguyễn Quốc Vương</strong> — Lớp Hóa Đại Cương PRO (HCMUT)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowAccessPanel((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                  isPublicAccess
                    ? 'border-[#FAF7F0] bg-[#4A5D23] text-[#FAF7F0] hover:bg-[#3B4B1C]'
                    : 'border-[#F6CE46] bg-[#F6CE46] text-[#1E3528] hover:bg-[#E7BE34]'
                }`}
                title="Admin: Bật/tắt chia sẻ công khai hoặc cấp quyền cho từng Gmail"
              >
                {isPublicAccess ? <Globe className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                {isPublicAccess ? 'Công khai • Phân quyền' : `Đang ẩn (${allowedTotal} người)`}
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowScopeTable((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-bold transition ${
                showScopeTable
                  ? 'border-[#FAF7F0] bg-[#A61C1C] text-[#FAF7F0]'
                  : 'border-[#D5C7A9] bg-[#FAF7F0] text-[#1E3528] hover:bg-[#EAE1CE]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Giới hạn thi HK261
            </button>

            <a
              href={PDF_URL}
              download="Tong_hop_de_thi_va_loi_giai_Hoa_dai_cuong_ThS_Nguyen_Quoc_Vuong.pdf"
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#D5C7A9] bg-[#2D4A3A] px-3 py-1.5 text-xs font-bold text-[#FAF7F0] transition hover:bg-[#3A5E4A]"
              title="Tải bản PDF đầy đủ về máy"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Tải PDF</span>
            </a>
          </div>
        </div>
      </div>

      {/* BẢNG QUẢN LÝ QUYỀN TRUY CẬP HÓA ĐẠI CƯƠNG (CHỈ ADMIN) */}
      {isAdmin && showAccessPanel && (
        <div className="border-b-2 border-[#1E3528] bg-[#F4EFE2] p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[#1E3528] bg-[#1E3528] text-[#F6CE46]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold uppercase tracking-wide text-[#1E3528]">
                  Quyền truy cập Hóa đại cương (Admin)
                </h3>
                <p className="text-xs text-[#5C6352]">
                  {isPublicAccess
                    ? 'Hiện đang CHIA SẺ CÔNG KHAI — mọi người truy cập web đều thấy mục Hóa đại cương.'
                    : 'Hiện đang TẠM ẨN — chỉ Admin và những tài khoản trong danh sách dưới đây mới thấy & mở được sách.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={accessBusy}
                onClick={handleTogglePublic}
                className={`inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E3528] px-3.5 py-1.5 text-xs font-extrabold shadow-[2px_2px_0px_#1E3528] transition disabled:opacity-50 ${
                  isPublicAccess
                    ? 'bg-[#A61C1C] text-[#FAF7F0] hover:bg-[#8E1616]'
                    : 'bg-[#4A5D23] text-[#FAF7F0] hover:bg-[#3B4B1C]'
                }`}
              >
                {isPublicAccess ? (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    Tạm ẩn khỏi người khác
                  </>
                ) : (
                  <>
                    <Globe className="h-3.5 w-3.5" />
                    Chia sẻ công khai cho tất cả
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowAccessPanel(false)}
                className="rounded-lg border border-[#C8B99B] bg-[#FAF7F0] p-1.5 text-[#1E3528] hover:bg-[#EAE1CE]"
                aria-label="Đóng bảng phân quyền"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Form cấp quyền từng người theo Gmail Google hoặc UID */}
          <form onSubmit={handleAddAllowed} className="mt-4 flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={allowInput}
              onChange={(e) => setAllowInput(e.target.value)}
              placeholder="Nhập Gmail Google (VD: banbe@gmail.com) hoặc UID, nhiều email cách nhau dấu phẩy..."
              className="min-w-[260px] flex-1 rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] px-3 py-2 text-xs font-semibold text-[#1F241D] outline-none focus:border-[#A61C1C]"
            />
            <button
              type="submit"
              disabled={accessBusy || !allowInput.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E3528] bg-[#1E3528] px-4 py-2 text-xs font-extrabold text-[#FAF7F0] shadow-[2px_2px_0px_#A61C1C] transition hover:bg-[#2C4A39] disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" />
              Cấp quyền truy cập
            </button>
          </form>

          {accessNotice.text && (
            <p
              className={`mt-2.5 rounded-lg border px-3 py-1.5 text-xs font-bold ${
                accessNotice.type === 'error'
                  ? 'border-[#A61C1C] bg-[#F8E2E2] text-[#A61C1C]'
                  : 'border-[#4A5D23] bg-[#E5ECD8] text-[#1E3528]'
              }`}
            >
              {accessNotice.text}
            </p>
          )}

          {/* Danh sách người đã được cấp quyền riêng */}
          <div className="mt-3.5 rounded-xl border-2 border-[#C8B99B] bg-[#FAF7F0] p-3">
            <div className="mb-2 flex items-center justify-between text-xs font-bold text-[#1E3528]">
              <span>Danh sách được cấp quyền riêng ({allowedTotal})</span>
              <span className="text-[11px] font-semibold text-[#5C6352]">
                Admin (duncar1804@gmail.com) luôn có quyền
              </span>
            </div>

            {allowedTotal === 0 ? (
              <p className="text-xs text-[#5C6352]">
                Chưa thêm người nào. Khi đang ở chế độ tạm ẩn, chỉ một mình bạn (Admin) thấy mục Hóa đại cương.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {allowedEmails.map((email) => (
                  <span
                    key={email}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3528] bg-[#EAE1CE] px-2.5 py-1 text-xs font-bold text-[#1E3528]"
                  >
                    <span>{email}</span>
                    <button
                      type="button"
                      disabled={accessBusy}
                      onClick={() => handleRemoveAllowed(email)}
                      className="rounded p-0.5 text-[#A61C1C] hover:bg-[#F8E2E2]"
                      title={`Thu hồi quyền của ${email}`}
                      aria-label={`Thu hồi quyền của ${email}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
                {allowedUids.map((uid) => (
                  <span
                    key={uid}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3528] bg-[#E5ECD8] px-2.5 py-1 text-xs font-bold text-[#1E3528]"
                  >
                    <span>UID: {uid}</span>
                    <button
                      type="button"
                      disabled={accessBusy}
                      onClick={() => handleRemoveAllowed(uid)}
                      className="rounded p-0.5 text-[#A61C1C] hover:bg-[#F8E2E2]"
                      title={`Thu hồi quyền của ${uid}`}
                      aria-label={`Thu hồi quyền của ${uid}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* BẢNG PHẠM VI THI CUỐI KỲ HK261 (MỞ NHANH) */}
      {showScopeTable && (
        <div className="border-b-2 border-[#1E3528] bg-[#F4EFE2] p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold uppercase tracking-wide text-[#1E3528]">
                Nội dung thi cuối kỳ HK261 — Hóa đại cương
              </h3>
              <p className="text-xs text-[#5C6352]">
                Bảng tổng hợp các chương trọng tâm & phần giảm tải (cũng có ở Trang 2 của sách).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  goToPage(2);
                  setShowScopeTable(false);
                }}
                className="rounded-lg border-2 border-[#1E3528] bg-[#EAE1CE] px-3 py-1 text-xs font-bold text-[#1E3528] hover:bg-[#DFD3BA]"
              >
                Mở Trang 2 trong sách
              </button>
              <button
                type="button"
                onClick={() => setShowScopeTable(false)}
                className="rounded-lg border border-[#C8B99B] bg-[#FAF7F0] p-1 text-[#1E3528] hover:bg-[#EAE1CE]"
                aria-label="Đóng bảng phạm vi thi"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0]">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b-2 border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]">
                  <th className="px-3 py-2 font-bold">Chương</th>
                  <th className="px-3 py-2 font-bold">Nội dung giảm tải (không thi)</th>
                  <th className="px-3 py-2 font-bold">Ghi chú</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5C7A9]">
                {HK261_SCOPE_ROWS.map((row) => (
                  <tr
                    key={row.chapter}
                    className={
                      row.excluded
                        ? 'bg-[#F8E2E2]/60 text-[#7A2020]'
                        : row.highlight
                          ? 'bg-[#E5ECD8]/65 text-[#1E3528]'
                          : 'bg-[#FAF7F0] text-[#1F241D]'
                    }
                  >
                    <td className="px-3 py-2 font-bold align-top">{row.chapter}</td>
                    <td className="px-3 py-2 leading-relaxed align-top">{row.reduced}</td>
                    <td className="px-3 py-2 font-bold align-top whitespace-nowrap">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* THANH CÔNG CỤ LẬT SÁCH */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#D5C7A9] bg-[#EAE1CE] px-3 py-2.5 sm:px-4">
        {/* Cụm trái: Mục lục + Đang xem mục nào + Nút chuyển nhanh Đề <-> Lời giải */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTocOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-2.5 py-1.5 text-xs font-bold transition ${
              tocOpen
                ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                : 'border-[#1E3528] bg-[#FAF7F0] text-[#1E3528] hover:bg-[#F4EFE2]'
            }`}
          >
            <List className="h-4 w-4" />
            Mục lục
          </button>

          {activeTocItem && (
            <span className="hidden max-w-[260px] truncate rounded-lg border border-[#C8B99B] bg-[#FAF7F0] px-2.5 py-1.5 text-xs font-bold text-[#1E3528] md:inline-block">
              {activeTocItem.code ? `${activeTocItem.code}: ` : ''}
              {activeTocItem.title}
            </span>
          )}

          {activeTocItem?.pairPage && (
            <button
              type="button"
              onClick={() => goToPage(activeTocItem.pairPage)}
              className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E3528] bg-[#A61C1C] px-2.5 py-1.5 text-xs font-extrabold text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] transition hover:bg-[#8E1616]"
              title={`Nhảy nhanh đến trang ${activeTocItem.pairPage}`}
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              {activeTocItem.pairLabel} (tr. {activeTocItem.pairPage})
            </button>
          )}
        </div>

        {/* Cụm phải: Chế độ sách đôi/đơn, Zoom, Bookmark, Fullscreen */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-lg border-2 border-[#1E3528] bg-[#FAF7F0] p-0.5">
            <button
              type="button"
              onClick={() => setSpreadMode(true)}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-bold transition ${
                spreadMode ? 'bg-[#1E3528] text-[#FAF7F0]' : 'text-[#3E4537] hover:text-[#1E3528]'
              }`}
              title="Xem 2 trang mở ra như sách thật"
            >
              <Columns2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sách đôi</span>
            </button>
            <button
              type="button"
              onClick={() => setSpreadMode(false)}
              className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-bold transition ${
                !spreadMode ? 'bg-[#1E3528] text-[#FAF7F0]' : 'text-[#3E4537] hover:text-[#1E3528]'
              }`}
              title="Xem từng trang đơn to rõ"
            >
              <FileText className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Trang đơn</span>
            </button>
          </div>

          <div className="inline-flex items-center rounded-lg border-2 border-[#1E3528] bg-[#FAF7F0]">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
              className="px-2 py-1.5 text-[#1E3528] hover:bg-[#EAE1CE]"
              title="Thu nhỏ"
              aria-label="Thu nhỏ"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="border-x border-[#D5C7A9] px-2 py-1 text-[11px] font-extrabold tabular-nums text-[#1E3528] hover:bg-[#EAE1CE]"
              title="Đặt lại 100%"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
              className="px-2 py-1.5 text-[#1E3528] hover:bg-[#EAE1CE]"
              title="Phóng to"
              aria-label="Phóng to"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={toggleBookmark}
            className={`inline-flex items-center gap-1 rounded-lg border-2 px-2 py-1.5 text-xs font-bold transition ${
              isBookmarked
                ? 'border-[#1E3528] bg-[#F6CE46] text-[#1E3528]'
                : 'border-[#1E3528] bg-[#FAF7F0] text-[#1E3528] hover:bg-[#F4EFE2]'
            }`}
            title={isBookmarked ? 'Bỏ đánh dấu trang này' : 'Đánh dấu trang này'}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-[#1E3528]' : ''}`} />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center rounded-lg border-2 border-[#1E3528] bg-[#FAF7F0] p-1.5 text-[#1E3528] hover:bg-[#F4EFE2]"
            title={isFullscreen ? 'Thoát toàn màn hình' : 'Đọc toàn màn hình'}
            aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Đọc toàn màn hình'}
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* THÂN CHÍNH: SIDEBAR MỤC LỤC + SÂN KHẤU LẬT SÁCH */}
      <div className={`relative flex ${isFullscreen ? 'min-h-0 flex-1' : 'min-h-[640px]'}`}>
        {/* SIDEBAR MỤC LỤC */}
        {tocOpen && (
          <aside className="flex w-72 shrink-0 flex-col border-r-2 border-[#1E3528] bg-[#F4EFE2] max-lg:absolute max-lg:inset-y-0 max-lg:left-0 max-lg:z-30 max-lg:shadow-[6px_0_0_rgba(30,53,40,0.25)]">
            <div className="border-b border-[#D5C7A9] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-display text-sm font-bold uppercase tracking-wide text-[#1E3528]">
                  Mục lục sách (307 tr.)
                </span>
                <button
                  type="button"
                  onClick={() => setTocOpen(false)}
                  className="rounded p-1 text-[#5C6352] hover:bg-[#EAE1CE] hover:text-[#1E3528] lg:hidden"
                  aria-label="Đóng mục lục"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#7A806E]" />
                <input
                  type="search"
                  value={tocSearch}
                  onChange={(e) => setTocSearch(e.target.value)}
                  placeholder="Tìm đề (VD: HK251, Đề 04...)"
                  className="w-full rounded-lg border border-[#C8B99B] bg-[#FAF7F0] py-1.5 pl-8 pr-2.5 text-xs text-[#1F241D] outline-none focus:border-[#1E3528]"
                />
              </div>

              {bookmarks.length > 0 && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1">
                  <span className="text-[10px] font-bold uppercase text-[#5C6352]">Đã đánh dấu:</span>
                  {bookmarks.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => goToPage(p)}
                      className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                        visiblePages.includes(p)
                          ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                          : 'border-[#C8B99B] bg-[#FAF7F0] text-[#1E3528] hover:border-[#1E3528]'
                      }`}
                    >
                      tr.{p}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 space-y-3" style={{ maxHeight: isFullscreen ? 'none' : '640px' }}>
              {filteredTocGroups.map((group) => (
                <div key={group.id}>
                  <div className="mb-1.5 flex items-center justify-between px-1.5">
                    <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#4A5D23]">
                      {group.label}
                    </span>
                    <span className="rounded bg-[#EAE1CE] px-1.5 py-0.5 text-[10px] font-bold text-[#1E3528]">
                      {group.badge}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const isActive = activeTocItem?.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            goToPage(item.page);
                            if (window.innerWidth < 1024) setTocOpen(false);
                          }}
                          className={`flex w-full items-start justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-xs transition ${
                            isActive
                              ? 'border-[#1E3528] bg-[#1E3528] font-bold text-[#FAF7F0] shadow-[2px_2px_0px_#A61C1C]'
                              : item.isDivider
                                ? 'border-transparent bg-[#EAE1CE]/70 font-semibold text-[#3E4537] hover:border-[#C8B99B]'
                                : 'border-transparent bg-[#FAF7F0] text-[#1F241D] hover:border-[#1E3528] hover:bg-[#FFFDF8]'
                          }`}
                        >
                          <span className="min-w-0 leading-snug">
                            {item.code && (
                              <span
                                className={`mr-1.5 inline-block rounded px-1 py-0.2 text-[10px] font-extrabold ${
                                  isActive ? 'bg-[#A61C1C] text-[#FAF7F0]' : 'bg-[#EAE1CE] text-[#1E3528]'
                                }`}
                              >
                                {item.code}
                              </span>
                            )}
                            <span>{item.title}</span>
                          </span>
                          <span
                            className={`shrink-0 tabular-nums text-[11px] font-bold ${
                              isActive ? 'text-[#F6CE46]' : 'text-[#5C6352]'
                            }`}
                          >
                            {item.page}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </aside>
        )}

        {/* SÂN KHẤU LẬT SÁCH */}
        <div
          ref={stageRef}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative flex flex-1 flex-col items-center justify-center overflow-auto bg-[#E5DAC2] px-3 py-6 sm:px-6"
        >
          {loadingPdf ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] px-8 py-10 text-center shadow-[4px_4px_0px_#1E3528]">
              <BookOpen className="mb-3 h-10 w-10 animate-bounce text-[#A61C1C]" />
              <h3 className="font-display text-lg font-bold uppercase text-[#1E3528]">
                Đang mở sách Hóa Đại Cương...
              </h3>
              <p className="mt-1 text-xs font-medium text-[#5C6352]">
                307 trang • Biên soạn bởi ThS. Nguyễn Quốc Vương ({loadProgress}%)
              </p>
              <div className="mt-3 h-2.5 w-52 overflow-hidden rounded-full border border-[#1E3528] bg-[#EAE1CE]">
                <div
                  className="h-full bg-[#4A5D23] transition-all duration-200"
                  style={{ width: `${Math.max(12, loadProgress)}%` }}
                />
              </div>
            </div>
          ) : pdfError ? (
            <div className="max-w-md rounded-2xl border-2 border-[#A61C1C] bg-[#FAF7F0] p-6 text-center shadow-[4px_4px_0px_#A61C1C]">
              <p className="text-sm font-bold text-[#A61C1C]">{pdfError}</p>
              <a
                href={PDF_URL}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E3528] bg-[#1E3528] px-4 py-2 text-xs font-bold text-[#FAF7F0]"
              >
                Mở file PDF trực tiếp
              </a>
            </div>
          ) : (
            <div className="relative flex items-center justify-center gap-2 sm:gap-4">
              {/* Nút lật trang trái lớn bên cạnh sách */}
              <button
                type="button"
                onClick={handlePrev}
                disabled={!canGoPrev}
                aria-label="Lật trang trước"
                className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] text-[#1E3528] shadow-[3px_3px_0px_#1E3528] transition hover:bg-[#EAE1CE] disabled:cursor-not-allowed disabled:opacity-35 md:inline-flex"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>

              {/* KHUNG BÌA SÁCH 3D VỚI HIỆU ỨNG LẬT TRANG */}
              <div className="book-perspective">
                <div
                  className={`relative flex items-stretch rounded-xl border-[3px] border-[#1E3528] bg-[#1E3528] p-1.5 shadow-[8px_8px_0px_#1E3528]/25 sm:p-2 ${
                    flipAnim === 'next'
                      ? 'animate-book-flip-next'
                      : flipAnim === 'prev'
                        ? 'animate-book-flip-prev'
                        : ''
                  }`}
                >
                  {visiblePages.length === 2 ? (
                    <div className="relative flex items-stretch">
                      <BookPageCanvas
                        pdfDoc={pdfDoc}
                        pageNumber={visiblePages[0]}
                        targetWidth={pageCanvasWidth}
                        side="left"
                        onClickPage={canGoPrev ? handlePrev : undefined}
                        flipHint={canGoPrev ? '← Lật trang trước' : ''}
                      />
                      {/* Gáy giữa sách */}
                      <div
                        aria-hidden="true"
                        className="w-1.5 shrink-0 bg-[#1E3528]"
                      />
                      <BookPageCanvas
                        pdfDoc={pdfDoc}
                        pageNumber={visiblePages[1]}
                        targetWidth={pageCanvasWidth}
                        side="right"
                        onClickPage={canGoNext ? handleNext : undefined}
                        flipHint={canGoNext ? 'Lật trang sau →' : ''}
                      />
                    </div>
                  ) : (
                    <BookPageCanvas
                      pdfDoc={pdfDoc}
                      pageNumber={visiblePages[0]}
                      targetWidth={pageCanvasWidth}
                      side={visiblePages[0] === 1 ? 'cover' : 'single'}
                      onClickPage={canGoNext ? handleNext : undefined}
                      flipHint={canGoNext ? 'Bấm để lật trang sau →' : 'Trang cuối sách'}
                    />
                  )}
                </div>
              </div>

              {/* Nút lật trang phải lớn bên cạnh sách */}
              <button
                type="button"
                onClick={handleNext}
                disabled={!canGoNext}
                aria-label="Lật trang sau"
                className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] text-[#1E3528] shadow-[3px_3px_0px_#1E3528] transition hover:bg-[#EAE1CE] disabled:cursor-not-allowed disabled:opacity-35 md:inline-flex"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* THANH ĐIỀU HƯỚNG DƯỚI CÙNG (LẬT TRANG + THANH TRƯỢT + NHẢY TRANG) */}
      <div className="border-t-2 border-[#1E3528] bg-[#FAF7F0] px-3 py-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Nút lật trang */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => goToPage(1, 'prev')}
              disabled={!canGoPrev}
              className="rounded-lg border-2 border-[#1E3528] bg-[#EAE1CE] p-1.5 text-[#1E3528] hover:bg-[#DFD3BA] disabled:opacity-40"
              title="Trang bìa (Trang 1)"
              aria-label="Trang đầu"
            >
              <ChevronsLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handlePrev}
              disabled={!canGoPrev}
              className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1E3528] bg-[#FAF7F0] px-3 py-1.5 text-xs font-bold text-[#1E3528] hover:bg-[#EAE1CE] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              Trước
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={!canGoNext}
              className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1E3528] bg-[#1E3528] px-3 py-1.5 text-xs font-bold text-[#FAF7F0] hover:bg-[#2C4A39] disabled:opacity-40"
            >
              Sau
              <ChevronRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => goToPage(numPages, 'next')}
              disabled={!canGoNext}
              className="rounded-lg border-2 border-[#1E3528] bg-[#EAE1CE] p-1.5 text-[#1E3528] hover:bg-[#DFD3BA] disabled:opacity-40"
              title={`Trang cuối (${numPages})`}
              aria-label="Trang cuối"
            >
              <ChevronsRight className="h-4 w-4" />
            </button>
          </div>

          {/* Thanh trượt lật nhanh từ trang 1 đến 307 */}
          <div className="flex min-w-[180px] flex-1 items-center gap-3 px-1">
            <input
              type="range"
              min={1}
              max={numPages}
              value={currentPage}
              onChange={(e) => goToPage(Number(e.target.value))}
              aria-label="Thanh trượt chọn trang sách"
              className="h-2 w-full cursor-pointer accent-[#A61C1C]"
            />
            <span className="hidden shrink-0 text-[11px] font-bold tabular-nums text-[#5C6352] sm:inline">
              {progressPct}%
            </span>
          </div>

          {/* Ô nhập số trang trực tiếp */}
          <form onSubmit={handlePageInputSubmit} className="flex items-center gap-1.5 text-xs font-bold text-[#1E3528]">
            <span>Trang</span>
            <input
              type="text"
              inputMode="numeric"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value.replace(/[^\d]/g, ''))}
              onBlur={handlePageInputSubmit}
              aria-label="Nhập số trang"
              className="w-14 rounded-lg border-2 border-[#1E3528] bg-white px-2 py-1 text-center text-xs font-extrabold tabular-nums text-[#1E3528] outline-none focus:border-[#A61C1C]"
            />
            <span className="text-[#5C6352]">/ {numPages}</span>
          </form>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C6352]">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#4A5D23]" />
            Mẹo: Bấm trực tiếp vào trang trái/phải, vuốt màn hình, hoặc nhấn phím <kbd className="rounded border border-[#C8B99B] bg-[#EAE1CE] px-1 font-bold text-[#1E3528]">←</kbd> <kbd className="rounded border border-[#C8B99B] bg-[#EAE1CE] px-1 font-bold text-[#1E3528]">→</kbd> để lật sách.
          </span>
          <span className="font-semibold text-[#1E3528]">
            Đang mở:{' '}
            {visiblePages.length === 2 ? `Trang ${visiblePages[0]} – ${visiblePages[1]}` : `Trang ${visiblePages[0]}`}
          </span>
        </div>
      </div>
    </div>
  );
}
