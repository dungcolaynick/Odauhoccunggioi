import { memo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { countAnsweredForSubject } from '../utils/examLoader';
import { PRESET_THEMES } from './themeTemplates';

/**
 * Trang trí góc trên trái của thẻ môn học theo từng chủ đề
 */
function CardLeftDecor({ decorStyle, leftDecor, subjectId }) {
  if (decorStyle === 'none' || leftDecor === 'none') return null;

  if (decorStyle === 'tet') {
    // Bao lì xì đỏ viền vàng may mắn móc vào góc trên trái thẻ
    return (
      <svg
        viewBox="0 0 46 68"
        className="pointer-events-none absolute top-1.5 -left-3 z-20 h-14 w-10"
        aria-hidden="true"
      >
        <line x1="23" y1="0" x2="23" y2="16" stroke="#7F1D1D" strokeWidth="2.4" />
        <circle cx="23" cy="3" r="2.6" fill="#F6CE46" stroke="#7F1D1D" strokeWidth="1.6" />
        <rect x="9" y="15" width="28" height="40" rx="5" fill="#C62828" stroke="#7F1D1D" strokeWidth="2.6" />
        <path d="M9,24 L23,32 L37,24" fill="none" stroke="#F6CE46" strokeWidth="2.6" strokeLinejoin="round" />
        <circle cx="23" cy="39" r="6" fill="#F6CE46" stroke="#7F1D1D" strokeWidth="1.8" />
      </svg>
    );
  }

  if (decorStyle === 'valentine') {
    if (subjectId === 'dai_so_tuyen_tinh') {
      // Hộp quà hồng buộc nơ đỏ ở góc trên trái (Đại số tuyến tính)
      return (
        <svg
          viewBox="0 0 48 48"
          className="pointer-events-none absolute -top-2.5 -left-3 z-20 h-11 w-11 -rotate-12"
          aria-hidden="true"
        >
          <rect x="10" y="18" width="28" height="24" rx="3" fill="#FDA4AF" stroke="#5C1D2E" strokeWidth="2.4" />
          <rect x="8" y="14" width="32" height="7" rx="2.5" fill="#FB7185" stroke="#5C1D2E" strokeWidth="2.4" />
          <line x1="24" y1="14" x2="24" y2="42" stroke="#9F1239" strokeWidth="3.2" />
          <path d="M24,14 C18,6 11,8 13,14 C15,16 20,15 24,14 Z" fill="#E11D48" stroke="#5C1D2E" strokeWidth="2" />
          <path d="M24,14 C30,6 37,8 35,14 C33,16 28,15 24,14 Z" fill="#E11D48" stroke="#5C1D2E" strokeWidth="2" />
        </svg>
      );
    }
    if (subjectId === 'anh_van_1' || leftDecor === 'ornament') {
      // Trái tim đỏ căng mọng ở góc trên trái (Anh văn 1)
      return (
        <svg
          viewBox="0 0 44 44"
          className="pointer-events-none absolute -top-2 -left-3 z-20 h-10 w-10 -rotate-12"
          aria-hidden="true"
        >
          <path
            d="M22,38 C10,29 6,22 6,16 C6,10 11,7 16,7 C19,7 21,9 22,11 C23,9 25,7 28,7 C33,7 38,10 38,16 C38,22 34,29 22,38 Z"
            fill="#E11D48"
            stroke="#5C1D2E"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <ellipse cx="14" cy="14" rx="2.4" ry="4" transform="rotate(-22 14 14)" fill="#FDA4AF" />
        </svg>
      );
    }
    // Phong bì thư tình hồng có dấu tim đỏ (Giải tích 1 & mặc định)
    return (
      <svg
        viewBox="0 0 54 44"
        className="pointer-events-none absolute -top-2.5 -left-3.5 z-20 h-10 w-12 -rotate-12"
        aria-hidden="true"
      >
        <rect x="4" y="8" width="46" height="30" rx="4" fill="#FFF5F7" stroke="#5C1D2E" strokeWidth="2.4" />
        <path d="M5,10 L27,25 L49,10" fill="none" stroke="#5C1D2E" strokeWidth="2.2" strokeLinejoin="round" />
        <path
          d="M27,29 C22,25 20,22 20,19.5 C20,17 22,15.5 24,15.5 C25.4,15.5 26.4,16.4 27,17.5 C27.6,16.4 28.6,15.5 30,15.5 C32,15.5 34,17 34,19.5 C34,22 32,25 27,29 Z"
          fill="#E11D48"
          stroke="#5C1D2E"
          strokeWidth="1.6"
        />
      </svg>
    );
  }

  if (decorStyle === 'minimal') return null;

  // Mặc định Noel: Tất Giáng Sinh & Quả Châu
  if (leftDecor === 'stocking') {
    return (
      <svg
        viewBox="0 0 52 74"
        className="pointer-events-none absolute top-1 -left-3.5 z-20 h-16 w-11"
        aria-hidden="true"
      >
        <path d="M29,0 L29,15" stroke="#1D241E" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="29" cy="2.5" r="2.8" fill="#F4C430" stroke="#1D241E" strokeWidth="1.6" />
        <path
          d="M18,22 L38,22 L34,47 C42,50 42,61 32,65 L12,65 C4,65 3,56 9,49 L17,38 Z"
          fill="#C92525"
          stroke="#1D241E"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path d="M18,30 L35,30" stroke="#F5E6B8" strokeWidth="2" strokeDasharray="3 2" />
        <rect x="15" y="14" width="25" height="10" rx="4" fill="#FFFFFF" stroke="#1D241E" strokeWidth="2.6" />
      </svg>
    );
  }

  if (leftDecor === 'ornament') {
    return (
      <svg
        viewBox="0 0 42 66"
        className="pointer-events-none absolute top-1.5 -left-3 z-20 h-15 w-9"
        aria-hidden="true"
      >
        <line x1="21" y1="0" x2="21" y2="25" stroke="#1D241E" strokeWidth="2.4" />
        <circle cx="21" cy="2" r="2.5" fill="#F4C430" stroke="#1D241E" strokeWidth="1.5" />
        <rect x="16" y="23" width="10" height="5" rx="1.5" fill="#F4C430" stroke="#1D241E" strokeWidth="2" />
        <circle cx="21" cy="41" r="14" fill="#C92525" stroke="#1D241E" strokeWidth="2.6" />
        <path d="M8 38 Q21 44 34 38 M8 44 Q21 50 34 44" fill="none" stroke="#6AA84F" strokeWidth="2.6" />
        <circle cx="16" cy="35" r="2.5" fill="#FFFFFF" opacity="0.85" />
      </svg>
    );
  }

  return null;
}

/**
 * Trang trí góc trên phải của thẻ môn học theo từng chủ đề
 */
function CardRightDecor({ decorStyle, rightOrnament }) {
  if (decorStyle === 'none' || !rightOrnament) return null;

  if (decorStyle === 'tet') {
    // Bông hoa mai vàng 5 cánh góc phải thẻ
    return (
      <svg
        viewBox="0 0 44 44"
        className="pointer-events-none absolute -top-2 -right-3 z-20 h-11 w-11"
        aria-hidden="true"
      >
        {[0, 72, 144, 216, 288].map((deg) => (
          <circle
            key={deg}
            cx={22 + 9 * Math.cos((deg * Math.PI) / 180)}
            cy={22 + 9 * Math.sin((deg * Math.PI) / 180)}
            r="7"
            fill="#F6CE46"
            stroke="#7F1D1D"
            strokeWidth="2"
          />
        ))}
        <circle cx="22" cy="22" r="5" fill="#C62828" stroke="#7F1D1D" strokeWidth="1.8" />
      </svg>
    );
  }

  if (decorStyle === 'valentine') {
    if (rightOrnament === 'blue') {
      // Cặp trái tim đôi hồng & đỏ góc trên phải (Vật lý 1)
      return (
        <svg
          viewBox="0 0 54 44"
          className="pointer-events-none absolute -top-2.5 -right-3 z-20 h-10 w-12"
          aria-hidden="true"
        >
          <path
            d="M20,34 C11,27 8,21 8,16 C8,11 12,8 16,8 C18,8 19.4,9.2 20,11 C20.6,9.2 22,8 24,8 C28,8 32,11 32,16 C32,21 29,27 20,34 Z"
            fill="#F472B6"
            stroke="#5C1D2E"
            strokeWidth="2.2"
          />
          <path
            d="M36,36 C28,30 25,25 25,20.5 C25,16.5 28.5,14 32,14 C33.8,14 35.2,15 36,16.6 C36.8,15 38.2,14 40,14 C43.5,14 47,16.5 47,20.5 C47,25 44,30 36,36 Z"
            fill="#E11D48"
            stroke="#5C1D2E"
            strokeWidth="2.2"
          />
        </svg>
      );
    }
    if (rightOrnament === 'striped') {
      // Hộp quà + thư tình nhỏ góc trên phải (Hóa đại cương)
      return (
        <svg
          viewBox="0 0 54 48"
          className="pointer-events-none absolute -top-2.5 -right-3 z-20 h-11 w-12 rotate-6"
          aria-hidden="true"
        >
          <rect x="4" y="14" width="24" height="17" rx="3" fill="#FFF5F7" stroke="#5C1D2E" strokeWidth="2.1" />
          <path d="M5,15 L16,23 L27,15" fill="none" stroke="#5C1D2E" strokeWidth="1.9" />
          <rect x="22" y="18" width="24" height="22" rx="3" fill="#FB7185" stroke="#5C1D2E" strokeWidth="2.2" />
          <rect x="20" y="14" width="28" height="6" rx="2" fill="#E11D48" stroke="#5C1D2E" strokeWidth="2.1" />
          <line x1="34" y1="14" x2="34" y2="40" stroke="#FFF5F7" strokeWidth="2.8" />
        </svg>
      );
    }
    return (
      <svg
        viewBox="0 0 42 42"
        className="pointer-events-none absolute -top-2 -right-2.5 z-20 h-10 w-10 rotate-12"
        aria-hidden="true"
      >
        <path
          d="M21,36 C10,28 7,22 7,16.5 C7,11 11.2,8 15.5,8 C18.2,8 20,9.6 21,11.8 C22,9.6 23.8,8 26.5,8 C30.8,8 35,11 35,16.5 C35,22 32,28 21,36 Z"
          fill="#E11D48"
          stroke="#5C1D2E"
          strokeWidth="2.3"
        />
        <ellipse cx="14.5" cy="14.5" rx="2.2" ry="3.8" transform="rotate(-22 14.5 14.5)" fill="#FDA4AF" />
      </svg>
    );
  }

  if (decorStyle === 'minimal') return null;

  return (
    <svg
      viewBox="0 0 42 68"
      className="pointer-events-none absolute top-1.5 -right-3 z-20 h-15 w-9"
      aria-hidden="true"
    >
      <line x1="21" y1="0" x2="21" y2="27" stroke="#1D241E" strokeWidth="2.4" />
      <circle cx="21" cy="2" r="2.5" fill="#F4C430" stroke="#1D241E" strokeWidth="1.5" />
      <rect x="16" y="25" width="10" height="5" rx="1.5" fill="#F4C430" stroke="#1D241E" strokeWidth="2" />
      <circle
        cx="21"
        cy="43"
        r="14"
        fill={rightOrnament === 'blue' ? '#1CA3B8' : rightOrnament === 'striped' ? '#E5D4B3' : '#C92525'}
        stroke="#1D241E"
        strokeWidth="2.6"
      />
      <path
        d="M8 41 Q21 48 34 41"
        fill="none"
        stroke={rightOrnament === 'striped' ? '#C92525' : '#F6CE46'}
        strokeWidth="3"
      />
      <circle cx="16" cy="37" r="2.6" fill="#FFFFFF" opacity="0.85" />
    </svg>
  );
}

const TET_CARD_PALETTES = {
  giai_tich_1: {
    accentBar: 'bg-[#B91C1C]',
    iconBg: 'bg-[#B91C1C] text-[#F6CE46] border-2 border-[#7F1D1D]',
    pill: 'bg-[#FEF3C7] text-[#92400E] border border-[#D97706]/40',
    cta: 'text-[#B91C1C]',
  },
  dai_so_tuyen_tinh: {
    accentBar: 'bg-[#D97706]',
    iconBg: 'bg-[#F6CE46] text-[#991B1B] border-2 border-[#991B1B]',
    pill: 'bg-[#FEE2E2] text-[#991B1B] border border-[#B91C1C]/35',
    cta: 'text-[#B91C1C]',
  },
  anh_van_1: {
    accentBar: 'bg-[#991B1B]',
    iconBg: 'bg-[#991B1B] text-[#FDE047] border-2 border-[#5C1D12]',
    pill: 'bg-[#FEF3C7] text-[#92400E] border border-[#D97706]/40',
    cta: 'text-[#B91C1C]',
  },
  vat_ly_1: {
    accentBar: 'bg-[#C62828]',
    iconBg: 'bg-[#C62828] text-[#F6CE46] border-2 border-[#7F1D1D]',
    pill: 'bg-[#FEF3C7] text-[#92400E] border border-[#D97706]/40',
    cta: 'text-[#B91C1C]',
  },
  hoa_dai_cuong: {
    accentBar: 'bg-[#D97706]',
    iconBg: 'bg-[#F6CE46] text-[#991B1B] border-2 border-[#991B1B]',
    pill: 'bg-[#FEE2E2] text-[#991B1B] border border-[#B91C1C]/35',
    cta: 'text-[#B91C1C]',
  },
};

const VALENTINE_CARD_PALETTES = {
  giai_tich_1: {
    accentBar: 'bg-[#C83254]',
    iconBg: 'bg-[#9F1239] text-[#FFF5F7] border-2 border-[#5C1D2E]',
    pill: 'bg-[#FADCE4] text-[#881337] border border-[#E5A9B8]',
    cta: 'text-[#B91C4A]',
  },
  dai_so_tuyen_tinh: {
    accentBar: 'bg-[#D9536F]',
    iconBg: 'bg-[#D9536F] text-[#FFF5F7] border-2 border-[#5C1D2E]',
    pill: 'bg-[#FCE7F3] text-[#881337] border border-[#E5A9B8]',
    cta: 'text-[#B91C4A]',
  },
  anh_van_1: {
    accentBar: 'bg-[#9F1239]',
    iconBg: 'bg-[#881337] text-[#FFF5F7] border-2 border-[#5C1D2E]',
    pill: 'bg-[#FADCE4] text-[#881337] border border-[#E5A9B8]',
    cta: 'text-[#B91C4A]',
  },
  vat_ly_1: {
    accentBar: 'bg-[#B91C4A]',
    iconBg: 'bg-[#B91C4A] text-[#FFF5F7] border-2 border-[#5C1D2E]',
    pill: 'bg-[#FADCE4] text-[#881337] border border-[#E5A9B8]',
    cta: 'text-[#B91C4A]',
  },
  hoa_dai_cuong: {
    accentBar: 'bg-[#E0526F]',
    iconBg: 'bg-[#E0526F] text-[#FFF5F7] border-2 border-[#5C1D2E]',
    pill: 'bg-[#FCE7F3] text-[#881337] border border-[#E5A9B8]',
    cta: 'text-[#B91C4A]',
  },
};

/**
 * Thẻ môn học theo sự kiện (hỗ trợ dải tuyết Noel, bao lì xì/hoa mai Tết, tim Valentine, tối giản)
 */
const SeasonalSubjectCard = memo(function SeasonalSubjectCard({
  subj,
  style,
  exams,
  examStats,
  progress,
  isAdmin = false,
  chemistryAccess = null,
  decorStyle = 'noel',
  surfaceBg = '#FAF7F0',
  onOpenSubject,
  onPrefetchSubject,
  leftDecor = 'stocking',
  rightOrnament = null,
}) {
  const IconComp = style.Icon;
  const effectiveStyle =
    decorStyle === 'tet'
      ? { ...style, ...(TET_CARD_PALETTES[subj.id] || TET_CARD_PALETTES.giai_tich_1) }
      : decorStyle === 'valentine'
        ? { ...style, ...(VALENTINE_CARD_PALETTES[subj.id] || VALENTINE_CARD_PALETTES.giai_tich_1) }
        : style;
  const statsMeta = examStats?.[subj.id];
  const subjExams = exams.filter((e) => e.subjectId === subj.id);
  const examCount = statsMeta ? statsMeta.examCount : subjExams.length;
  const subjQuestions = statsMeta
    ? statsMeta.questionCount
    : subjExams.reduce((sum, e) => sum + e.questions.length, 0);
  const subjAnswered = Math.min(subjQuestions, countAnsweredForSubject(progress, subj.id));

  return (
    <div className={`relative ${decorStyle === 'noel' ? 'pt-2.5' : 'pt-1.5'}`}>
      {/* Mảng tuyết trắng đọng trên góc trái thẻ (chỉ hiện ở style Noel) */}
      {decorStyle === 'noel' && (
        <svg
          viewBox="0 0 220 42"
          className="pointer-events-none absolute -top-1.5 -left-2.5 z-20 h-10 w-48"
          aria-hidden="true"
        >
          <path
            d="M6,26 C4,11 24,5 50,9 C76,2 110,3 136,10 C162,4 196,7 210,16 C214,23 202,28 186,25 C168,30 142,27 122,22 C96,28 66,27 44,23 C26,31 9,36 6,26 Z"
            fill="#FFFFFF"
            stroke="#1D241E"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M14,26 C26,30 42,24 58,22 M126,21 C146,25 170,26 196,22"
            fill="none"
            stroke="#BFD6E2"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      )}

      <CardLeftDecor decorStyle={decorStyle} leftDecor={leftDecor} subjectId={subj.id} />
      <CardRightDecor decorStyle={decorStyle} rightOrnament={rightOrnament} />

      <button
        type="button"
        onClick={() => onOpenSubject(subj.id)}
        onMouseEnter={() => onPrefetchSubject && onPrefetchSubject(subj.id)}
        onFocus={() => onPrefetchSubject && onPrefetchSubject(subj.id)}
        style={{ backgroundColor: surfaceBg }}
        className={`group relative flex w-full flex-col justify-between overflow-hidden rounded-2xl border-2 p-5 text-left transition-all duration-200 hover:-translate-y-0.5 ${
          decorStyle === 'tet'
            ? 'border-[#5C1D12] shadow-[4px_4px_0px_#D5C7A9] hover:shadow-[6px_6px_0px_#7F1D1D]'
            : decorStyle === 'valentine'
              ? 'border-[#5C1D2E] shadow-[4px_4px_0px_#E7B8C5] hover:shadow-[6px_6px_0px_#9F1239]'
              : 'border-[#1E3528] shadow-[4px_4px_0px_#D5C7A9] hover:shadow-[6px_6px_0px_#1E3528]'
        }`}
      >
        <span className={`absolute inset-x-0 top-0 h-2.5 ${effectiveStyle.accentBar}`} />

        <div className="flex items-start justify-between gap-3 pt-1.5">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${effectiveStyle.iconBg}`}
          >
            <IconComp className="h-5 w-5" />
          </div>

          <span className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${effectiveStyle.pill}`}>
            {examCount > 0
              ? `${examCount} đề • ${subjQuestions} câu`
              : subj.id === 'hoa_dai_cuong'
                ? !chemistryAccess?.isPublic && isAdmin
                  ? '🔒 Đang ẩn • Admin'
                  : 'Sách 13 đề • 307 trang'
                : 'Sắp cập nhật'}
          </span>
        </div>

        <div className="mt-3.5">
          <h2
            className={`font-display text-xl font-bold uppercase tracking-wide transition-colors ${
              decorStyle === 'tet'
                ? 'text-[#5C1D12] group-hover:text-[#A61C1C]'
                : decorStyle === 'valentine'
                  ? 'text-[#6B162C] group-hover:text-[#E11D48]'
                  : 'text-[#1E3528] group-hover:text-[#A61C1C]'
            }`}
          >
            {subj.name}
          </h2>
          <p className={`mt-1 text-xs leading-relaxed ${decorStyle === 'valentine' ? 'text-[#734251]' : 'text-[#5C6352]'}`}>
            {subj.subtitle}
          </p>
        </div>

        <div
          className={`mt-3.5 flex items-center justify-between border-t pt-3 ${
            decorStyle === 'valentine' ? 'border-[#ECC6D0]' : 'border-[#D5C7A9]'
          }`}
        >
          <span className={`text-[11px] font-semibold ${decorStyle === 'valentine' ? 'text-[#734251]' : 'text-[#5C6352]'}`}>
            {subjQuestions > 0
              ? `Đã luyện ${subjAnswered}/${subjQuestions} câu`
              : subj.id === 'hoa_dai_cuong'
                ? 'EBook lật trang • ThS. Nguyễn Quốc Vương'
                : 'Giữa kỳ & Cuối kỳ'}
          </span>
          <span
            className={`inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wide transition-transform duration-200 group-hover:translate-x-1 ${effectiveStyle.cta}`}
          >
            Vào học
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </button>

      {/* Hoa hồng nhỏ trang trí góc dưới thẻ cuối (Anh văn 1) ở theme Valentine */}
      {decorStyle === 'valentine' && subj.id === 'anh_van_1' && (
        <>
          <svg
            viewBox="0 0 36 36"
            className="pointer-events-none absolute -bottom-2 -left-2 z-20 h-8 w-8"
            aria-hidden="true"
          >
            <ellipse cx="25" cy="24" rx="7" ry="3.5" transform="rotate(-25 25 24)" fill="#4A7C59" stroke="#5C1D2E" strokeWidth="1.8" />
            <circle cx="15" cy="18" r="9" fill="#E11D48" stroke="#5C1D2E" strokeWidth="2.1" />
            <path d="M12,18 C12,15 16,14 18,16 C20,18 17,22 14,21" fill="none" stroke="#FDA4AF" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <svg
            viewBox="0 0 36 36"
            className="pointer-events-none absolute -right-2 -bottom-2 z-20 h-8 w-8"
            aria-hidden="true"
          >
            <ellipse cx="11" cy="24" rx="7" ry="3.5" transform="rotate(25 11 24)" fill="#4A7C59" stroke="#5C1D2E" strokeWidth="1.8" />
            <circle cx="21" cy="18" r="9" fill="#BE185D" stroke="#5C1D2E" strokeWidth="2.1" />
            <path d="M18,18 C18,15 22,14 24,16 C26,18 23,22 20,21" fill="none" stroke="#F9A8D4" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </>
      )}
    </div>
  );
});

/**
 * Thẻ Ngôi Miếu / Khung Điều Ước góc phải dưới — Tách hoàn toàn ảnh khung & nội dung:
 * - Nếu theme có shrine.imageUrl -> hiển thị đè form chuẩn trên ảnh vẽ tay (như shrine-cabin.png của Noel)
 * - Nếu chưa có ảnh khung (VD: sự kiện Tết/Valentine/tùy chỉnh mới tạo) -> tự render khung miếu phẳng retro đẹp mắt ngay!
 */
const EventShrineWidget = memo(function EventShrineWidget({
  shrine,
  decorStyle = 'noel',
  onOpenShrine,
  onSubmitQuickWish,
}) {
  const [quickText, setQuickText] = useState('');

  if (shrine?.enabled === false) return null;

  const isValentineShrine = decorStyle === 'valentine';

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = quickText.trim();
    if (!cleaned) {
      onOpenShrine();
      return;
    }
    onSubmitQuickWish(cleaned);
    setQuickText('');
    onOpenShrine();
  };

  const title = shrine?.title || 'MIẾU ÔNG GIÀ NÔ ÂN';
  const subtitle = shrine?.subtitle || 'Viết điều ước của con năm nay gửi đến\nÔng Già Nô Ân...';
  const placeholder = shrine?.inputPlaceholder || 'Viết điều ước của con tại đây...';
  const buttonText = shrine?.buttonText || 'Gửi Điều Ước';
  const leftEmoji = shrine?.buttonLeftEmoji || '🎄';
  const rightEmoji = shrine?.buttonRightEmoji || '🌟';

  if (shrine?.imageUrl) {
    return (
      <div className="relative mx-auto -mt-1 w-full max-w-[430px] lg:-ml-6 lg:w-[112%] lg:max-w-none">
        <div className="relative aspect-[428/322] w-full select-none">
          <img
            src={shrine.imageUrl}
            alt={title}
            draggable={false}
            onClick={onOpenShrine}
            title={`Bấm mở ${title}`}
            className="h-full w-full cursor-pointer object-contain"
          />

          {/* Vùng tương tác bên trái ngôi miếu */}
          <button
            type="button"
            onClick={onOpenShrine}
            title={`Mở ${title}`}
            className="absolute bottom-[4%] left-[4%] z-20 h-[48%] w-[21%] cursor-pointer rounded-2xl focus:outline-none"
            aria-label={`Mở ${title}`}
          />

          <form
            onSubmit={handleSubmit}
            className="absolute top-[34%] right-[9.5%] bottom-[8.5%] left-[26.5%] z-20 flex flex-col items-center justify-between text-center"
          >
            <div>
              <button
                type="button"
                onClick={onOpenShrine}
                className="font-display text-lg leading-none font-bold uppercase tracking-wide text-[#FAF7F0] transition hover:text-[#F6CE46] sm:text-xl xl:text-[22px]"
              >
                {title}
              </button>
              <p className="mt-1 whitespace-pre-line text-[11px] leading-snug font-medium text-[#FAF7F0]/95 sm:text-xs">
                {subtitle}
              </p>
            </div>

            <input
              type="text"
              maxLength={220}
              value={quickText}
              onChange={(e) => setQuickText(e.target.value)}
              placeholder={placeholder}
              className="w-full rounded-xl border-2 border-[#1D241E] bg-[#FAF7F0] px-3 py-1.5 text-xs font-semibold text-[#1F241D] placeholder-[#6E7464] outline-none focus:border-[#F6CE46] sm:py-2"
            />

            <button
              type="submit"
              style={{ backgroundColor: shrine?.buttonBgColor || '#D91E1E' }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-[#1D241E] px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#FAF7F0] shadow-[0_3px_0_#1D241E] transition hover:brightness-110 active:translate-y-0.5 sm:py-2 sm:text-sm"
            >
              <span>{leftEmoji}</span>
              <span>{buttonText}</span>
              <span>{rightEmoji}</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Khung miếu phẳng retro (hỗ trợ mái ngói Tết hoặc phong bì + hoa hồng Valentine)
  return (
    <div className="relative mx-auto w-full max-w-[400px]">
      {shrine?.roofImageUrl && (
        <img
          src={shrine.roofImageUrl}
          alt={`Mái ${title}`}
          draggable={false}
          onClick={onOpenShrine}
          className="relative z-20 mx-auto -mb-3.5 w-[104%] max-w-none cursor-pointer select-none object-contain"
        />
      )}

      {/* Trang trí góc phong bì thư tình & hoa hồng đỏ cho Miếu Thần Tình Ân (Valentine) */}
      {isValentineShrine && !shrine?.roofImageUrl && (
        <>
          <svg
            viewBox="0 0 60 48"
            className="pointer-events-none absolute -top-4 -left-4 z-20 h-12 w-14 -rotate-12"
            aria-hidden="true"
          >
            <rect x="4" y="8" width="50" height="32" rx="4" fill="#FFF5F7" stroke="#5C1D2E" strokeWidth="2.5" />
            <path d="M6,10 L29,26 L52,10" fill="none" stroke="#5C1D2E" strokeWidth="2.3" />
            <path
              d="M29,30 C24,26 22,23 22,20.5 C22,18 24,16.5 26,16.5 C27.4,16.5 28.4,17.4 29,18.5 C29.6,17.4 30.6,16.5 32,16.5 C34,16.5 36,18 36,20.5 C36,23 34,26 29,30 Z"
              fill="#E11D48"
              stroke="#5C1D2E"
              strokeWidth="1.6"
            />
          </svg>
          <svg
            viewBox="0 0 46 46"
            className="pointer-events-none absolute -top-3.5 -right-3 z-20 h-11 w-11"
            aria-hidden="true"
          >
            <ellipse cx="11" cy="28" rx="8" ry="4" transform="rotate(-30 11 28)" fill="#4A7C59" stroke="#5C1D2E" strokeWidth="1.9" />
            <ellipse cx="34" cy="30" rx="7" ry="3.5" transform="rotate(28 34 30)" fill="#4A7C59" stroke="#5C1D2E" strokeWidth="1.9" />
            <circle cx="23" cy="20" r="12" fill="#E11D48" stroke="#5C1D2E" strokeWidth="2.3" />
            <path d="M18,20 C18,16 23,14 26,17 C29,20 25,25 20,24" fill="none" stroke="#FDA4AF" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          <svg
            viewBox="0 0 44 44"
            className="pointer-events-none absolute -bottom-3 -left-3 z-20 h-10 w-10"
            aria-hidden="true"
          >
            <ellipse cx="30" cy="28" rx="8" ry="3.8" transform="rotate(-22 30 28)" fill="#4A7C59" stroke="#5C1D2E" strokeWidth="1.8" />
            <circle cx="18" cy="22" r="10.5" fill="#BE185D" stroke="#5C1D2E" strokeWidth="2.2" />
            <path d="M14,22 C14,19 18,17 21,19.5 C23,22 20,26 16,25" fill="none" stroke="#F9A8D4" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <svg
            viewBox="0 0 44 44"
            className="pointer-events-none absolute -right-3 -bottom-3 z-20 h-10 w-10"
            aria-hidden="true"
          >
            <ellipse cx="14" cy="28" rx="8" ry="3.8" transform="rotate(22 14 28)" fill="#4A7C59" stroke="#5C1D2E" strokeWidth="1.8" />
            <circle cx="25" cy="22" r="10.5" fill="#E11D48" stroke="#5C1D2E" strokeWidth="2.2" />
            <path d="M21,22 C21,19 25,17 28,19.5 C30,22 27,26 23,25" fill="none" stroke="#FDA4AF" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </>
      )}

      <form
        onSubmit={handleSubmit}
        style={{ backgroundColor: shrine?.cardBgColor || '#BA3F30' }}
        className={`relative z-10 flex w-full flex-col items-center justify-between gap-3 rounded-2xl border-2 p-4 text-center ${
          isValentineShrine
            ? 'border-[#5C1D2E] shadow-[4px_4px_0px_#E7B8C5]'
            : 'border-[#4A1C15] shadow-[4px_4px_0px_#D5C7A9]'
        } ${shrine?.roofImageUrl ? 'pt-5' : ''}`}
      >
        <div className="w-full">
          <button
            type="button"
            onClick={onOpenShrine}
            className="font-display text-xl leading-tight font-bold uppercase tracking-wide text-[#FAF7F0] transition hover:text-[#F6CE46]"
          >
            {title}
          </button>
          <p className="mt-1 whitespace-pre-line text-xs font-medium text-[#FAF7F0]/95">
            {subtitle}
          </p>
        </div>

        <input
          type="text"
          maxLength={220}
          value={quickText}
          onChange={(e) => setQuickText(e.target.value)}
          placeholder={placeholder}
          className={`w-full rounded-xl border-2 px-3 py-2 text-xs font-semibold outline-none ${
            isValentineShrine
              ? 'border-[#5C1D2E] bg-[#FFF5F7] text-[#5C1D2E] placeholder-[#9B6375] focus:border-[#FDE047]'
              : 'border-[#4A1C15] bg-[#FAF7F0] text-[#1F241D] placeholder-[#6E7464] focus:border-[#F6CE46]'
          }`}
        />

        <button
          type="submit"
          style={{ backgroundColor: shrine?.buttonBgColor || '#9E2A1E' }}
          className={`flex w-full items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-2 font-display text-sm font-bold uppercase tracking-wider text-[#FAF7F0] transition hover:brightness-110 active:translate-y-0.5 ${
            isValentineShrine
              ? 'border-[#5C1D2E] shadow-[0_3px_0_#5C1D2E]'
              : 'border-[#4A1C15] shadow-[0_3px_0_#4A1C15]'
          }`}
        >
          <span>{buttonText}</span>
          <span>{leftEmoji}</span>
          <span>{rightEmoji}</span>
        </button>
      </form>
    </div>
  );
});

/**
 * Sân khấu Trang Chủ 3 Cột theo Sự Kiện (Seasonal 3-Column Stage):
 * Tách biệt 100% dữ liệu hiển thị qua prop `theme` so với cấu trúc bố cục.
 */
function SeasonalHomeStage({
  theme = PRESET_THEMES.noel,
  subjects,
  subjectStyles,
  exams,
  examStats,
  progress,
  isAdmin = false,
  chemistryAccess = null,
  currentQuote,
  quoteIdx,
  quoteFadingOut,
  quotesCount,
  onSwitchQuote,
  onOpenSubject,
  onPrefetchSubject,
  onOpenShrine,
  onSubmitQuickWish,
}) {
  const byId = Object.fromEntries(subjects.map((s) => [s.id, s]));
  const decorStyle = theme?.cards?.decorStyle || 'noel';
  const hero = theme?.heroCenter || PRESET_THEMES.noel.heroCenter;
  const colors = theme?.colors || PRESET_THEMES.noel.colors;

  const leftSubjects = [
    { subj: byId.giai_tich_1, leftDecor: 'stocking', rightOrnament: 'red' },
    { subj: byId.dai_so_tuyen_tinh, leftDecor: 'stocking', rightOrnament: null },
    { subj: byId.anh_van_1, leftDecor: 'ornament', rightOrnament: null },
  ].filter((x) => x.subj);

  const rightSubjects = [
    { subj: byId.vat_ly_1, leftDecor: 'none', rightOrnament: 'blue' },
    { subj: byId.hoa_dai_cuong, leftDecor: 'none', rightOrnament: 'striped' },
  ].filter((x) => x.subj);

  return (
    <main
      key={`seasonal-home-${theme?.id || 'noel'}`}
      className="animate-view-enter relative z-10 mx-auto max-w-[1260px] px-5 py-5 sm:px-8 lg:py-6"
    >
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[31%_38%_31%] lg:gap-0">
        {/* CỘT TRÁI */}
        <div className="order-2 relative z-10 space-y-5 lg:order-1 lg:pr-2">
          {leftSubjects.map(({ subj, leftDecor, rightOrnament }) => (
            <SeasonalSubjectCard
              key={subj.id}
              subj={subj}
              style={subjectStyles[subj.accent] || subjectStyles.blue}
              exams={exams}
              examStats={examStats}
              progress={progress}
              isAdmin={isAdmin}
              chemistryAccess={chemistryAccess}
              decorStyle={decorStyle}
              surfaceBg={colors.surfaceBg}
              onOpenSubject={onOpenSubject}
              onPrefetchSubject={onPrefetchSubject}
              leftDecor={leftDecor}
              rightOrnament={rightOrnament}
            />
          ))}

          {/* Ngôi sao trang trí dưới cột trái */}
          {hero?.showSideDoodles && decorStyle === 'noel' && (
            <div className="pointer-events-none hidden items-center gap-6 pt-1 pl-4 lg:flex" aria-hidden="true">
              <svg viewBox="0 0 36 36" className="h-7 w-7">
                <polygon
                  points="18,3 22,13 33,14 25,21 27,32 18,26 9,32 11,21 3,14 14,13"
                  fill="#2D87C8"
                  stroke="#1D241E"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
              </svg>
              <svg viewBox="0 0 40 40" className="h-8 w-8">
                <polygon
                  points="20,3 25,14 37,15 28,23 30,35 20,29 10,35 12,23 3,15 15,14"
                  fill="#F6CE46"
                  stroke="#1D241E"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          )}
        </div>

        {/* CỘT GIỮA: TIÊU ĐỀ TRUNG TÂM + VẬT PHẨM TRUNG TÂM (CÂY THÔNG / CÂY MAI / ...) */}
        <div className="order-1 relative z-20 flex flex-col items-center lg:order-2">
          <div
            className={`relative z-10 flex flex-col items-center text-center ${
              hero?.showCenterpiece && hero?.centerpieceImageUrl && decorStyle === 'noel'
                ? 'lg:ml-28 lg:pt-2'
                : 'lg:pt-2'
            }`}
          >
            {hero?.showSideDoodles && decorStyle === 'noel' && (
              <svg
                viewBox="0 0 40 40"
                className="pointer-events-none hidden lg:block absolute -top-3 -left-28 h-9 w-9"
                aria-hidden="true"
              >
                <polygon
                  points="20,3 25,14 37,15 28,23 30,35 20,29 10,35 12,23 3,15 15,14"
                  fill="#F6CE46"
                  stroke="#1D241E"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
              </svg>
            )}

            <div className="relative inline-flex items-center justify-center">
              {hero?.showSideDoodles && decorStyle === 'valentine' && (
                <svg
                  viewBox="0 0 32 32"
                  className="pointer-events-none mr-2 hidden h-7 w-7 -rotate-12 sm:block"
                  aria-hidden="true"
                >
                  <path
                    d="M16,28 C8,22 5,17 5,12.5 C5,8.5 8.2,6 11.5,6 C13.6,6 15,7.3 16,9 C17,7.3 18.4,6 20.5,6 C23.8,6 27,8.5 27,12.5 C27,17 24,22 16,28 Z"
                    fill="#E11D48"
                    stroke="#5C1D2E"
                    strokeWidth="2.2"
                  />
                </svg>
              )}

              <h1
                style={{ color: colors.heroTitle || '#173B2A' }}
                className="font-display text-3xl leading-[1.08] font-bold uppercase tracking-wide sm:text-4xl xl:text-[42px]"
              >
                {hero?.line1 || 'Góc Học Tập'}
                {hero?.line2 && (
                  <>
                    <br />
                    {hero.line2}
                  </>
                )}
              </h1>

              {hero?.showSideDoodles && decorStyle === 'valentine' && (
                <svg
                  viewBox="0 0 32 32"
                  className="pointer-events-none ml-2 hidden h-7 w-7 rotate-12 sm:block"
                  aria-hidden="true"
                >
                  <path
                    d="M16,28 C8,22 5,17 5,12.5 C5,8.5 8.2,6 11.5,6 C13.6,6 15,7.3 16,9 C17,7.3 18.4,6 20.5,6 C23.8,6 27,8.5 27,12.5 C27,17 24,22 16,28 Z"
                    fill="#F472B6"
                    stroke="#5C1D2E"
                    strokeWidth="2.2"
                  />
                </svg>
              )}
            </div>

            <div className="mt-1.5 flex min-h-[44px] max-w-[290px] items-center justify-center">
              <p
                key={quoteIdx}
                className={`text-xs font-bold leading-snug text-[#2B3329] transition-all duration-200 sm:text-[13.5px] ${
                  quoteFadingOut ? 'translate-y-1 opacity-0' : currentQuote.anim
                }`}
              >
                {currentQuote.line1}
                <br />
                <span style={{ color: colors.accent || '#A61C1C' }}>{currentQuote.line2}</span>
              </p>
            </div>

            <div className="mt-1 flex items-center gap-1.5">
              {Array.from({ length: quotesCount }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSwitchQuote(idx)}
                  aria-label={`Câu truyền cảm hứng ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === quoteIdx ? 'w-5 bg-[#A61C1C]' : 'w-1.5 bg-[#C8B99B] hover:bg-[#4A5D23]'
                  }`}
                />
              ))}
            </div>

            {hero?.showSideDoodles && decorStyle === 'noel' && (
              <svg
                viewBox="0 0 150 260"
                className="pointer-events-none hidden lg:block absolute top-44 -right-14 h-56 w-36"
                aria-hidden="true"
              >
                <path
                  d="M12 22 C44 8, 52 38, 32 42 C16 44, 24 22, 50 28 C72 34, 76 56, 98 54"
                  fill="none"
                  stroke="#B91C1C"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <polygon
                  points="116,12 122,25 136,27 125,36 128,50 116,43 104,50 107,36 96,27 110,25"
                  fill="#2D87C8"
                  stroke="#1D241E"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                {[
                  [118, 118, 15],
                  [122, 224, 17],
                ].map(([x, y, s], i) => (
                  <g key={i} transform={`translate(${x}, ${y})`} stroke="#1E4D34" strokeWidth="2.2" strokeLinecap="round">
                    <line x1={-s} y1="0" x2={s} y2="0" />
                    <line x1="0" y1={-s} x2={0} y2={s} />
                    <line x1={-s * 0.7} y1={-s * 0.7} x2={s * 0.7} y2={s * 0.7} />
                    <line x1={-s * 0.7} y1={s * 0.7} x2={s * 0.7} y2={-s * 0.7} />
                  </g>
                ))}
              </svg>
            )}
          </div>

          {/* Vật phẩm trung tâm (Cây thông Noel / Cây mai / Ảnh sự kiện tùy chỉnh) */}
          {hero?.showCenterpiece && (
            <div
              className={`pointer-events-none relative -mt-1 flex w-full justify-center ${
                decorStyle === 'noel' ? 'lg:-mt-4 lg:-ml-24' : 'lg:-mt-2'
              }`}
            >
              {hero.centerpieceImageUrl ? (
                <button
                  type="button"
                  onClick={onOpenShrine}
                  title={hero.centerpieceHint || 'Bấm xem bảng điều ước sự kiện!'}
                  className={`animate-tree-wobble pointer-events-auto block cursor-pointer select-none focus:outline-none ${
                    decorStyle === 'tet'
                      ? 'w-[290px] sm:w-[340px] lg:w-[385px] xl:w-[415px]'
                      : decorStyle === 'valentine'
                        ? 'w-[330px] sm:w-[390px] lg:w-[440px] xl:w-[475px]'
                        : 'w-[320px] sm:w-[390px] lg:w-[460px] xl:w-[495px]'
                  }`}
                >
                  <img
                    src={hero.centerpieceImageUrl}
                    alt={hero.centerpieceAlt || 'Hình ảnh trung tâm sự kiện'}
                    draggable={false}
                    className="h-auto w-full object-contain"
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenShrine}
                  style={{ backgroundColor: colors.surfaceBg || '#FAF7F0' }}
                  className="pointer-events-auto mt-6 flex w-[280px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#1E3528] px-5 py-10 text-center shadow-[4px_4px_0px_#D5C7A9] transition hover:-translate-y-0.5 lg:ml-24"
                >
                  <span className="text-4xl">
                    {decorStyle === 'tet' ? '🌼🧧' : decorStyle === 'valentine' ? '💐💗' : '✨'}
                  </span>
                  <span className="mt-2 font-display text-base font-bold uppercase text-[#1E3528]">
                    {hero.centerpieceAlt || 'Vị trí ảnh trung tâm'}
                  </span>
                  <span className="mt-1 text-xs text-[#5C6352]">
                    {isAdmin
                      ? 'Mở "🎨 Giao diện" trên thanh tiêu đề để tải ảnh cây / linh vật đặt vào đây!'
                      : hero.centerpieceHint || 'Bấm mở bảng điều ước!'}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* CỘT PHẢI */}
        <div className="order-3 relative z-20 space-y-5 lg:pl-2">
          {rightSubjects.map(({ subj, leftDecor, rightOrnament }) => (
            <SeasonalSubjectCard
              key={subj.id}
              subj={subj}
              style={subjectStyles[subj.accent] || subjectStyles.blue}
              exams={exams}
              examStats={examStats}
              progress={progress}
              isAdmin={isAdmin}
              chemistryAccess={chemistryAccess}
              decorStyle={decorStyle}
              surfaceBg={colors.surfaceBg}
              onOpenSubject={onOpenSubject}
              onPrefetchSubject={onPrefetchSubject}
              leftDecor={leftDecor}
              rightOrnament={rightOrnament}
            />
          ))}

          <EventShrineWidget
            shrine={theme?.shrine}
            decorStyle={decorStyle}
            onOpenShrine={onOpenShrine}
            onSubmitQuickWish={onSubmitQuickWish}
          />
        </div>
      </div>
    </main>
  );
}

export default memo(SeasonalHomeStage);
