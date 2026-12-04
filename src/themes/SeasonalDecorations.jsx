import { memo, useState, useEffect } from 'react';
import { isEventActive } from './seasonalConfig';
import SantaSleighScene from './SantaSleighScene';

const SNOWFLAKES = [
  { id: 1, left: '5%', size: 12, delay: '0s', dur: '14s', opacity: 0.38 },
  { id: 2, left: '16%', size: 9, delay: '3.2s', dur: '16s', opacity: 0.28 },
  { id: 3, left: '28%', size: 13, delay: '1.5s', dur: '13s', opacity: 0.34 },
  { id: 4, left: '42%', size: 9, delay: '5.5s', dur: '17s', opacity: 0.26 },
  { id: 5, left: '58%', size: 12, delay: '2.4s', dur: '15s', opacity: 0.34 },
  { id: 6, left: '72%', size: 10, delay: '6.2s', dur: '17.5s', opacity: 0.28 },
  { id: 7, left: '85%', size: 13, delay: '1.1s', dur: '14s', opacity: 0.36 },
  { id: 8, left: '94%', size: 10, delay: '4.3s', dur: '16s', opacity: 0.3 },
];

const CAT_QUOTES = [
  'Meow~ Chúc bạn qua môn A+ nha! 🎄',
  'Gửi điều ước cho Ông Già Nô Ân đi nè! ⭐',
  'Bấm máy chuẩn xác, không sai dấu nha! 🐾',
  'Noel ấm áp, thi đâu trúng đó! 🎁',
];

/**
 * Bé Mèo Xiêm Cây Thông dùng ĐÚNG 100% nét vẽ gốc (cat-mascot.png + cat-mascot-blink.png)
 * Có hiệu ứng: tự động chớp mắt tự nhiên, nhún nhảy lạch bạch, và bấm vào nảy lên hiện bong bóng Meow!
 */
export const CatTreeMascot = memo(function CatTreeMascot({
  className = 'w-28 sm:w-36',
  interactive = true,
  onClick,
}) {
  const [blinking, setBlinking] = useState(false);
  const [jumping, setJumping] = useState(false);
  const [bubbleText, setBubbleText] = useState('');

  // Chu kỳ chớp mắt tự nhiên cho bé mèo vẽ tay
  useEffect(() => {
    let blinkTimeout;
    const interval = setInterval(() => {
      setBlinking(true);
      blinkTimeout = setTimeout(() => setBlinking(false), 170);
    }, 3600);
    return () => {
      clearInterval(interval);
      clearTimeout(blinkTimeout);
    };
  }, []);

  const handleCatClick = (e) => {
    e.stopPropagation();
    setJumping(true);
    setBubbleText(CAT_QUOTES[Math.floor(Math.random() * CAT_QUOTES.length)]);
    setTimeout(() => setJumping(false), 680);
    setTimeout(() => setBubbleText(''), 2600);
    if (onClick) onClick(e);
  };

  return (
    <div
      onClick={interactive ? handleCatClick : undefined}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') handleCatClick(e);
            }
          : undefined
      }
      title={interactive ? 'Chạm vào bé Mèo Cây Thông nè!' : undefined}
      className={`relative inline-block select-none ${interactive ? 'cursor-pointer' : ''} ${
        jumping ? 'animate-cat-jump' : 'animate-cat-waddle'
      }`}
    >
      {bubbleText && (
        <div className="animate-modal-pop pointer-events-none absolute -top-8 left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] px-2.5 py-1 text-[11px] font-extrabold text-[#1E3528] shadow-[2px_2px_0px_#1E3528]">
          {bubbleText}
        </div>
      )}

      <img
        src={blinking ? '/images/noel/cat-mascot-blink.png' : '/images/noel/cat-mascot.png'}
        alt="Mèo Cây Thông Noel"
        draggable={false}
        className={`h-auto object-contain ${className}`}
      />
    </div>
  );
});

/**
 * Dải Banner Noel trên cùng đồng bộ 100% một màu nền xanh rêu đậm toàn màn hình máy tính:
 * - Dây lụa đỏ, tất Noel, kẹo gậy, quả châu lặp nối liền mạch 100% chiều ngang (không bị lệch màu 2 đầu)
 * - Ông Già Noel cưỡi đàn 5 chú tuần lộc bay ngang từ trái sang phải ngay trong khuôn viền banner
 * - Bé Mèo Cây Thông bên trái chớp mắt & lạch bạch
 */
export const SeasonalHeaderBanner = memo(function SeasonalHeaderBanner({ onOpenCatAi }) {
  if (!isEventActive('noel')) return null;

  return (
    <div
      className="relative h-[126px] w-full overflow-hidden border-b-2 border-[#14251B] bg-[#0F3F2E] select-none sm:h-[156px] lg:h-[184px]"
      aria-label="Banner Giáng Sinh"
    >
      {/* Dải dây lụa & quả châu nền trong suốt nối liền mạch từ mép trái sang mép phải trên mọi độ phân giải */}
      <div
        className="pointer-events-none absolute inset-0 h-full w-full"
        style={{
          backgroundImage: "url('/images/noel/header-banner-bg.png')",
          backgroundRepeat: 'repeat-x',
          backgroundSize: 'auto 100%',
          backgroundPosition: 'top center',
        }}
      />

      {/* Ông Già Noel cưỡi đàn 5 chú tuần lộc bay từ trái sang phải trong khuôn viền banner */}
      <SantaSleighScene />

      {/* Bé Mèo Cây Thông chớp mắt & nhún nhảy ở góc trái dưới — Click để mở Gia Sư Mèo Nô Ân AI */}
      <div className="group absolute -bottom-[6px] left-[4%] z-20 w-[108px] sm:left-[7%] sm:w-[146px] lg:left-[10%] lg:w-[178px]">
        <CatTreeMascot className="w-full" onClick={onOpenCatAi} />
        {onOpenCatAi && (
          <button
            type="button"
            onClick={onOpenCatAi}
            className="absolute bottom-2.5 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-lg border-2 border-[#1E3528] bg-[#FAF7F0] px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-[#A61C1C] shadow-[2px_2px_0px_#1E3528] transition hover:bg-[#F6CE46] hover:text-[#1E3528]"
            title="Bấm vào Mèo Noel để mở Gia sư AI giải thích bài tập"
          >
            Hỏi bài AI 🐾
          </button>
        )}
      </div>
    </div>
  );
});

/**
 * Tuyết rơi nhẹ nhàng trên nền kem
 */
export const SeasonalBackground = memo(function SeasonalBackground() {
  if (!isEventActive('noel')) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {SNOWFLAKES.map((flake) => (
        <span
          key={flake.id}
          className="animate-snow-fall absolute -top-6 text-[#355E43] select-none"
          style={{
            left: flake.left,
            fontSize: `${flake.size}px`,
            opacity: flake.opacity,
            animationDelay: flake.delay,
            animationDuration: flake.dur,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  );
});
