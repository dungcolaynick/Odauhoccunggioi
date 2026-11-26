import { memo, useState, useEffect } from 'react';
import { isEventActive } from './seasonalConfig';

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
 * Dải Banner Noel trên cùng dùng ĐÚNG 100% ảnh gốc (header-banner-bg.png + santa-sleigh.png + cat-mascot.png):
 * - Giữ nguyên 100% nét vẽ tay dây lụa đỏ, tất Noel, kẹo gậy, quả châu, hoa tuyết của ảnh gốc
 * - Bé Mèo Cây Thông gốc ở bên trái chớp mắt & lạch bạch
 * - Ông Già Noel cưỡi tuần lộc + bụi sao vàng gốc bay 1 vòng ngang bầu trời rồi đậu đúng vị trí chuẩn mẫu!
 */
export const SeasonalHeaderBanner = memo(function SeasonalHeaderBanner() {
  const [flyReplayKey, setFlyReplayKey] = useState(0);

  if (!isEventActive('noel')) return null;

  return (
    <div
      className="relative w-full overflow-hidden border-b-2 border-[#14251B] bg-[#133A29] select-none"
      aria-label="Banner Giáng Sinh"
    >
      {/* Giữ nguyên đúng tỉ lệ gốc 1024x192 để dây lụa đỏ, tất Noel, kẹo gậy không bao giờ bị cắt mất mép */}
      <div className="relative mx-auto aspect-[1024/192] max-h-[210px] min-h-[104px] w-full max-w-[1360px]">
        {/* Nền dây lụa, tất, kẹo gậy, quả châu từ đúng ảnh gốc */}
        <img
          src="/images/noel/header-banner-bg.png"
          alt=""
          draggable={false}
          className="pointer-events-none h-full w-full object-fill"
        />

        {/* Bé Mèo Cây Thông nét vẽ gốc chớp mắt & nhún nhảy ở góc trái dưới giống đúc bản mẫu */}
        <div className="absolute -bottom-[4%] left-[7.5%] z-20 w-[16.5%] min-w-[92px] max-w-[195px]">
          <CatTreeMascot className="w-full" />
        </div>

        {/* Ông Già Noel cưỡi tuần lộc + vệt sao vàng nét vẽ gốc */}
        <div
          key={flyReplayKey}
          onClick={() => setFlyReplayKey((k) => k + 1)}
          title="Bấm để Ông Già Noel cưỡi tuần lộc bay thêm vòng nữa!"
          className="animate-santa-cruise absolute bottom-[3%] left-0 z-10 w-[55%] min-w-[290px] max-w-[680px] cursor-pointer"
        >
          <img
            src="/images/noel/santa-sleigh.png"
            alt="Ông Già Noel cưỡi tuần lộc"
            draggable={false}
            className="h-auto w-full"
          />
        </div>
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
