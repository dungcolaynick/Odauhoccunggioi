import { memo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { countAnsweredForSubject } from '../utils/examLoader';

/**
 * Thẻ môn học kèm dải tuyết đọng vẽ tay + tất Noel / quả châu treo mép thẻ y đúc bản mẫu
 */
const NoelSubjectCard = memo(function NoelSubjectCard({
  subj,
  style,
  exams,
  examStats,
  progress,
  isAdmin = false,
  chemistryAccess = null,
  onOpenSubject,
  onPrefetchSubject,
  leftDecor = 'stocking', // 'stocking' | 'ornament' | 'none'
  rightOrnament = null, // 'red' | 'blue' | 'striped' | null
}) {
  const IconComp = style.Icon;
  const statsMeta = examStats?.[subj.id];
  const subjExams = exams.filter((e) => e.subjectId === subj.id);
  const examCount = statsMeta ? statsMeta.examCount : subjExams.length;
  const subjQuestions = statsMeta
    ? statsMeta.questionCount
    : subjExams.reduce((sum, e) => sum + e.questions.length, 0);
  const subjAnswered = Math.min(subjQuestions, countAnsweredForSubject(progress, subj.id));

  return (
    <div className="relative pt-2.5">
      {/* Mảng tuyết trắng dày nét vẽ tay đọng trên góc trái thẻ */}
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

      {/* Tất Giáng Sinh đỏ cổ trắng móc trực tiếp vào góc trên trái mép tuyết của thẻ */}
      {leftDecor === 'stocking' && (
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
      )}

      {/* Quả châu hoa văn móc vào góc trên trái thẻ Anh văn 1 */}
      {leftDecor === 'ornament' && (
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
      )}

      {/* Quả châu móc vào góc trên phải thẻ (đỏ / xanh ngọc / hoa văn kem-đỏ) */}
      {rightOrnament && (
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
      )}

      <button
        type="button"
        onClick={() => onOpenSubject(subj.id)}
        onMouseEnter={() => onPrefetchSubject && onPrefetchSubject(subj.id)}
        onFocus={() => onPrefetchSubject && onPrefetchSubject(subj.id)}
        className="group relative flex w-full flex-col justify-between overflow-hidden rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-5 text-left shadow-[4px_4px_0px_#D5C7A9] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#FFFDF8] hover:shadow-[6px_6px_0px_#1E3528]"
      >
        <span className={`absolute inset-x-0 top-0 h-2.5 ${style.accentBar}`} />

        <div className="flex items-start justify-between gap-3 pt-1.5">
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${style.iconBg}`}
          >
            <IconComp className="h-5 w-5" />
          </div>

          <span className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${style.pill}`}>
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
          <h2 className="font-display text-xl font-bold uppercase tracking-wide text-[#1E3528] transition-colors group-hover:text-[#A61C1C]">
            {subj.name}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#5C6352]">{subj.subtitle}</p>
        </div>

        <div className="mt-3.5 flex items-center justify-between border-t border-[#D5C7A9] pt-3">
          <span className="text-[11px] font-semibold text-[#5C6352]">
            {subjQuestions > 0
              ? `Đã luyện ${subjAnswered}/${subjQuestions} câu`
              : subj.id === 'hoa_dai_cuong'
                ? 'EBook lật trang • ThS. Nguyễn Quốc Vương'
                : 'Giữa kỳ & Cuối kỳ'}
          </span>
          <span
            className={`inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wide transition-transform duration-200 group-hover:translate-x-1 ${style.cta}`}
          >
            Vào học
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </div>
      </button>
    </div>
  );
});

/**
 * MIẾU ÔNG GIÀ NÔ ÂN dùng ĐÚNG 100% ảnh gốc (shrine-cabin.png):
 * Có sẵn mái tuyết vẽ tay, mũ Noel đội nghiêng, bé mèo cây thông thò chân bám vách miếu,
 * và bên trong là ô nhập điều ước + nút Gửi Điều Ước thật tương tác 100%!
 */
const NoelShrineCabin = memo(function NoelShrineCabin({ onSubmitQuickWish, onOpenShrine }) {
  const [quickText, setQuickText] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = quickText.trim();
    if (trimmed) {
      onSubmitQuickWish(trimmed);
      setQuickText('');
    } else {
      onOpenShrine();
    }
  };

  return (
    <div className="relative mx-auto -mt-1 w-full max-w-[430px] lg:-ml-6 lg:w-[112%] lg:max-w-none">
      {/* Khung tỉ lệ chuẩn 428:322 của tấm ảnh gốc shrine-cabin.png */}
      <div className="relative aspect-[428/322] w-full select-none">
        <img
          src="/images/noel/shrine-cabin.png"
          alt="Miếu Ông Già Nô Ân"
          draggable={false}
          onClick={onOpenShrine}
          title="Bấm mở Cây Noel của Ông Già Nô Ân"
          className="h-full w-full cursor-pointer object-contain"
        />

        {/* Vùng tương tác trên bé mèo ló mặt bên trái miếu */}
        <button
          type="button"
          onClick={onOpenShrine}
          title="Meow~ Bấm mở Cây Noel Ông Già Nô Ân nha!"
          className="absolute bottom-[4%] left-[4%] z-20 h-[48%] w-[21%] cursor-pointer rounded-2xl focus:outline-none"
          aria-label="Mở Cây Noel Ông Già Nô Ân"
        />

        {/* Nội dung tương tác thật đặt khớp 100% vào lòng ngôi miếu gỗ đỏ */}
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
              MIẾU ÔNG GIÀ NÔ ÂN
            </button>
            <p className="mt-1 text-[11px] leading-snug font-medium text-[#FAF7F0]/95 sm:text-xs">
              Viết điều ước của con năm nay gửi đến
              <br />
              Ông Già Nô Ân...
            </p>
          </div>

          <input
            type="text"
            maxLength={220}
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            placeholder="Viết điều ước của con tại đây..."
            className="w-full rounded-xl border-2 border-[#1D241E] bg-[#FAF7F0] px-3 py-1.5 text-xs font-semibold text-[#1F241D] placeholder-[#6E7464] outline-none focus:border-[#F6CE46] sm:py-2"
          />

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-[#1D241E] bg-[#D91E1E] px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-[#FAF7F0] shadow-[0_3px_0_#1D241E] transition hover:bg-[#E52525] active:translate-y-0.5 sm:py-2 sm:text-sm"
          >
            <span>🎄</span>
            <span>Gửi Điều Ước</span>
            <span>🌟</span>
          </button>
        </form>
      </div>
    </div>
  );
});

/**
 * SÂN KHẤU TRANG CHỦ NOEL — RÁP Y NHƯ ĐÚC 100% BẢN GỐC CỦA NGƯỜI DÙNG:
 * - Cột trái: Giải tích 1, Đại số tuyến tính, Anh văn 1
 * - Chính giữa: Tiêu đề GÓC HỌC TẬP ĐẠI CƯƠNG (lệch nhẹ phải ở phần đầu, ngay bên trái là đỉnh sao vàng của Cây Thông vẽ tay khổng lồ vươn tán lá chạm nhẹ sang cột trái y hệt ảnh gốc!)
 * - Cột phải: Vật lý 1, Hóa đại cương, và Miếu Ông Già Nô Ân vẽ tay có bé mèo bám vách!
 */
function NoelHomeStage({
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
      key="noel-home-view"
      className="animate-view-enter relative z-10 mx-auto max-w-[1260px] px-5 py-5 sm:px-8 lg:py-6"
    >
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[31%_38%_31%] lg:gap-0">
        {/* CỘT TRÁI: Giải tích 1 • Đại số tuyến tính • Anh văn 1 */}
        <div className="order-2 relative z-10 space-y-5 lg:order-1 lg:pr-2">
          {leftSubjects.map(({ subj, leftDecor, rightOrnament }) => (
            <NoelSubjectCard
              key={subj.id}
              subj={subj}
              style={subjectStyles[subj.accent] || subjectStyles.blue}
              exams={exams}
              examStats={examStats}
              progress={progress}
              isAdmin={isAdmin}
              chemistryAccess={chemistryAccess}
              onOpenSubject={onOpenSubject}
              onPrefetchSubject={onPrefetchSubject}
              leftDecor={leftDecor}
              rightOrnament={rightOrnament}
            />
          ))}

          {/* Ngôi sao xanh & vàng trang trí dưới thẻ Anh văn 1 giống ảnh mẫu */}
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
        </div>

        {/* CỘT GIỮA: GÓC HỌC TẬP ĐẠI CƯƠNG + CÂY THÔNG NOEL VẼ TAY KHỔNG LỒ */}
        <div className="order-1 relative z-20 flex flex-col items-center lg:order-2">
          {/* Cụm tiêu đề đặt lệch sang phải giống y bố cục ảnh gốc (không bị ngôi sao đỉnh cây thông che chữ!) */}
          <div className="relative z-10 flex flex-col items-center text-center lg:ml-28 lg:pt-2">
            {/* Ngôi sao vàng góc trái trên đỉnh cây */}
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

            <h1 className="font-display text-3xl leading-[1.08] font-bold uppercase tracking-wide text-[#173B2A] sm:text-4xl xl:text-[42px]">
              Góc Học Tập
              <br />
              Đại Cương
            </h1>

            <div className="mt-1.5 flex min-h-[44px] max-w-[290px] items-center justify-center">
              <p
                key={quoteIdx}
                className={`text-xs font-bold leading-snug text-[#2B3329] transition-all duration-200 sm:text-[13.5px] ${
                  quoteFadingOut ? 'translate-y-1 opacity-0' : currentQuote.anim
                }`}
              >
                {currentQuote.line1}
                <br />
                <span className="text-[#A61C1C]">{currentQuote.line2}</span>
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

            {/* Dây xoắn đỏ + sao xanh + bông tuyết trang trí bên phải cây (hạ thấp để không đè vào câu truyền cảm hứng) */}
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
              {/* Hoa tuyết xanh rêu */}
              {[
                [118, 118, 15],
                [122, 224, 17],
              ].map(([x, y, s], i) => (
                <g key={i} transform={`translate(${x}, ${y})`} stroke="#1E4D34" strokeWidth="2.2" strokeLinecap="round">
                  <line x1={-s} y1="0" x2={s} y2="0" />
                  <line x1="0" y1={-s} x2="0" y2={s} />
                  <line x1={-s * 0.7} y1={-s * 0.7} x2={s * 0.7} y2={s * 0.7} />
                  <line x1={-s * 0.7} y1={s * 0.7} x2={s * 0.7} y2={-s * 0.7} />
                </g>
              ))}
            </svg>
          </div>

          {/* CÂY THÔNG NOEL VẼ TAY GỐC (christmas-tree.png) — Đặt lớn & lệch nhẹ sang trái đúng như ảnh mẫu, lâu lâu rung rinh! */}
          <div className="pointer-events-none relative -mt-1 flex w-full justify-center lg:-mt-4 lg:-ml-24">
            <button
              type="button"
              onClick={onOpenShrine}
              title="Bấm mở Cây Noel của Ông Già Nô Ân & xem các điều ước!"
              className="animate-tree-wobble pointer-events-auto block w-[320px] cursor-pointer select-none focus:outline-none sm:w-[390px] lg:w-[460px] xl:w-[495px]"
            >
              <img
                src="/images/noel/christmas-tree.png?v=3"
                alt="Cây thông Noel"
                draggable={false}
                className="h-auto w-full object-contain"
              />
            </button>
          </div>
        </div>

        {/* CỘT PHẢI: Vật lý 1 • Hóa đại cương • Miếu Ông Già Nô Ân */}
        <div className="order-3 relative z-20 space-y-5 lg:pl-2">
          {rightSubjects.map(({ subj, leftDecor, rightOrnament }) => (
            <NoelSubjectCard
              key={subj.id}
              subj={subj}
              style={subjectStyles[subj.accent] || subjectStyles.blue}
              exams={exams}
              examStats={examStats}
              progress={progress}
              isAdmin={isAdmin}
              chemistryAccess={chemistryAccess}
              onOpenSubject={onOpenSubject}
              onPrefetchSubject={onPrefetchSubject}
              leftDecor={leftDecor}
              rightOrnament={rightOrnament}
            />
          ))}

          {/* Ngôi miếu gỗ đỏ vẽ tay gốc + Bé Mèo bám vách */}
          <NoelShrineCabin onSubmitQuickWish={onSubmitQuickWish} onOpenShrine={onOpenShrine} />
        </div>
      </div>
    </main>
  );
}

export default memo(NoelHomeStage);
