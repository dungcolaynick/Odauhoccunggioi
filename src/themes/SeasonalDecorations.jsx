import { memo, useState, useEffect } from 'react';
import { PRESET_THEMES } from './themeTemplates';
import SantaSleighScene from './SantaSleighScene';

const PARTICLES_LAYOUT = [
  { id: 1, left: '5%', size: 12, delay: '0s', dur: '14s', opacity: 0.38 },
  { id: 2, left: '16%', size: 9, delay: '3.2s', dur: '16s', opacity: 0.28 },
  { id: 3, left: '28%', size: 13, delay: '1.5s', dur: '13s', opacity: 0.34 },
  { id: 4, left: '42%', size: 9, delay: '5.5s', dur: '17s', opacity: 0.26 },
  { id: 5, left: '58%', size: 12, delay: '2.4s', dur: '15s', opacity: 0.34 },
  { id: 6, left: '72%', size: 10, delay: '6.2s', dur: '17.5s', opacity: 0.28 },
  { id: 7, left: '85%', size: 13, delay: '1.1s', dur: '14s', opacity: 0.36 },
  { id: 8, left: '94%', size: 10, delay: '4.3s', dur: '16s', opacity: 0.3 },
];

const PARTICLE_SYMBOL_MAP = {
  snow: '❄',
  blossom: '🌸',
  heart: '💗',
  sparkle: '✨',
};

const DEFAULT_NOEL = PRESET_THEMES.noel;

/**
 * Bé Mèo Mascot dùng chung cho mọi sự kiện:
 * - Giữ nguyên form đứng ở góc trái dưới Banner (dáng mèo cute mặc định)
 * - Chỉ cần đổi imageUrl / blinkImageUrl / quotes từ theme template hoặc Admin Studio
 */
export const CatTreeMascot = memo(function CatTreeMascot({
  className = 'w-28 sm:w-36',
  interactive = true,
  onClick,
  imageUrl = DEFAULT_NOEL.mascot.imageUrl,
  blinkImageUrl = DEFAULT_NOEL.mascot.blinkImageUrl,
  alt = DEFAULT_NOEL.mascot.alt,
  quotes = DEFAULT_NOEL.mascot.quotes,
}) {
  const [blinking, setBlinking] = useState(false);
  const [jumping, setJumping] = useState(false);
  const [bubbleText, setBubbleText] = useState('');

  const mainSrc = imageUrl || DEFAULT_NOEL.mascot.imageUrl;
  const blinkSrc = blinkImageUrl || mainSrc;
  const quoteList = Array.isArray(quotes) && quotes.length > 0 ? quotes : DEFAULT_NOEL.mascot.quotes;

  useEffect(() => {
    if (!blinkSrc || blinkSrc === mainSrc) return undefined;
    let blinkTimeout;
    const interval = setInterval(() => {
      setBlinking(true);
      blinkTimeout = setTimeout(() => setBlinking(false), 170);
    }, 3600);
    return () => {
      clearInterval(interval);
      clearTimeout(blinkTimeout);
    };
  }, [mainSrc, blinkSrc]);

  const handleCatClick = (e) => {
    e.stopPropagation();
    setJumping(true);
    setBubbleText(quoteList[Math.floor(Math.random() * quoteList.length)]);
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
      title={interactive ? `Chạm vào ${alt} nè!` : undefined}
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
        src={blinking ? blinkSrc : mainSrc}
        alt={alt}
        draggable={false}
        className={`h-auto object-contain ${className}`}
      />
    </div>
  );
});

/**
 * Header Banner phía trên thanh điều hướng — Đọc toàn bộ từ theme template:
 * - Màu nền banner, ảnh dải họa tiết (stripImageUrl)
 * - Cảnh bay ngang (Santa tuần lộc cho Noel hoặc ảnh tùy chỉnh / tắt)
 * - Linh vật góc phải (1 linh vật như Thần Tài Tết, hoặc cặp Thỏ Cupid Valentine)
 * - Bé Mèo Mascot góc trái dưới + nút Hỏi bài AI
 */
export const SeasonalHeaderBanner = memo(function SeasonalHeaderBanner({
  theme = DEFAULT_NOEL,
  onOpenCatAi,
}) {
  const banner = theme?.headerBanner || DEFAULT_NOEL.headerBanner;
  const mascot = theme?.mascot || DEFAULT_NOEL.mascot;
  const isValentine = theme?.id === 'valentine' || theme?.cards?.decorStyle === 'valentine';

  if (!banner?.enabled) return null;

  return (
    <div
      className="relative h-[126px] w-full overflow-hidden border-b-2 select-none sm:h-[156px] lg:h-[184px]"
      style={{
        backgroundColor: banner.bgColor || '#0F3F2E',
        borderColor: banner.borderColor || '#14251B',
      }}
      aria-label={`Banner ${theme?.name || 'Sự kiện'}`}
    >
      {/* Dải ảnh họa tiết nối liền mạch trên banner */}
      {banner.stripImageUrl && (
        <div
          className="pointer-events-none absolute inset-0 h-full w-full"
          style={{
            backgroundImage: `url('${banner.stripImageUrl}')`,
            backgroundRepeat: banner.bgMode === 'cover' ? 'no-repeat' : 'repeat-x',
            backgroundSize: banner.bgMode === 'cover' ? 'cover' : 'auto 100%',
            backgroundPosition: 'center center',
          }}
        />
      )}

      {/* Nhãn sự kiện nhỏ góc phải banner (với các sự kiện chưa có dải họa tiết riêng) */}
      {!banner.stripImageUrl && theme?.badge && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center px-6">
          <span className="rounded-xl border-2 border-[#FAF7F0]/30 bg-black/20 px-4 py-1.5 font-display text-sm font-bold uppercase tracking-[0.18em] text-[#FAF7F0] sm:text-lg">
            {theme.badge}
          </span>
        </div>
      )}

      {/* Hoạt ảnh bay ngang: Ông Già Noel tuần lộc hoặc ảnh tùy chỉnh */}
      {banner.flyingSceneType === 'santa' && <SantaSleighScene />}
      {banner.flyingSceneType === 'custom_image' && banner.flyingImageUrl && (
        <div className="animate-santa-banner-flight pointer-events-none absolute bottom-[8px] left-0 z-10 select-none">
          <img
            src={banner.flyingImageUrl}
            alt="Nhân vật sự kiện"
            draggable={false}
            className="h-[96px] w-auto object-contain sm:h-[124px] lg:h-[146px]"
          />
        </div>
      )}

      {/* Linh vật góc phải banner: Hỗ trợ cặp Thỏ Cupid Valentine hoặc 1 linh vật (Ông Thần Tài) */}
      {banner.rightMascotImageUrl && banner.rightMascotSecondImageUrl ? (
        <div className="pointer-events-none absolute right-[2%] bottom-1 z-15 flex items-end gap-1 select-none sm:right-[5%] sm:gap-2 lg:right-[8%]">
          <img
            src={banner.rightMascotImageUrl}
            alt={banner.rightMascotAlt || 'Thỏ Cupid Bắn Cung'}
            draggable={false}
            className="animate-cupid-float h-auto w-[84px] object-contain drop-shadow-[0_4px_6px_rgba(92,29,46,0.16)] sm:w-[114px] lg:w-[138px]"
          />
          <img
            src={banner.rightMascotSecondImageUrl}
            alt={banner.rightMascotSecondAlt || 'Thỏ Thiên Thần'}
            draggable={false}
            className="animate-cupid-float-delay h-auto w-[72px] object-contain drop-shadow-[0_4px_6px_rgba(92,29,46,0.16)] sm:w-[96px] lg:w-[116px]"
          />
        </div>
      ) : banner.rightMascotImageUrl ? (
        <div className="animate-cat-waddle pointer-events-none absolute bottom-0 right-[8%] z-15 w-[98px] select-none sm:right-[11%] sm:w-[132px] lg:right-[15%] lg:w-[160px]">
          <img
            src={banner.rightMascotImageUrl}
            alt={banner.rightMascotAlt || 'Nhân vật sự kiện'}
            draggable={false}
            className="h-auto w-full object-contain drop-shadow-[0_4px_8px_rgba(80,35,10,0.18)]"
          />
        </div>
      ) : null}

      {/* Bé Mèo Mascot góc trái dưới — Click để mở Gia sư AI */}
      {mascot?.enabled !== false && (
        <div className="group absolute -bottom-[4px] left-[4%] z-20 w-[108px] sm:left-[7%] sm:w-[144px] lg:left-[10%] lg:w-[172px]">
          <CatTreeMascot
            className="w-full"
            imageUrl={mascot?.imageUrl}
            blinkImageUrl={mascot?.blinkImageUrl}
            alt={mascot?.alt}
            quotes={mascot?.quotes}
            onClick={onOpenCatAi}
          />
          {onOpenCatAi && (
            <button
              type="button"
              onClick={onOpenCatAi}
              className={`absolute bottom-2 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap border-2 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide transition ${
                isValentine
                  ? 'rounded-full border-[#5C1D2E] bg-[#FFF8F9] text-[#B91C4A] shadow-[2px_2px_0px_#5C1D2E] hover:bg-[#FADCE4] hover:text-[#6B162C]'
                  : 'rounded-lg border-[#1E3528] bg-[#FAF7F0] text-[#A61C1C] shadow-[2px_2px_0px_#1E3528] hover:bg-[#F6CE46] hover:text-[#1E3528]'
              }`}
              title="Bấm vào bé Mèo để mở Gia sư AI giải thích bài tập"
            >
              {mascot?.aiButtonText || 'Hỏi bài AI 🐾'}
            </button>
          )}
        </div>
      )}
    </div>
  );
});

/**
 * Nền toàn trang + Hiệu ứng hạt rơi (Tuyết / Hoa mai-đào / Trái tim / Sao lấp lánh / Ảnh nền tùy chọn)
 */
export const SeasonalBackground = memo(function SeasonalBackground({ theme = DEFAULT_NOEL }) {
  const bg = theme?.background || DEFAULT_NOEL.background;
  const particleSymbol = PARTICLE_SYMBOL_MAP[bg?.particleType] || '';
  const hasImage = Boolean(bg?.imageUrl);

  if (!hasImage && !particleSymbol) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {hasImage && (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url('${bg.imageUrl}')`,
            backgroundRepeat: bg.repeatMode === 'repeat' ? 'repeat' : 'no-repeat',
            backgroundSize:
              bg.repeatMode === 'repeat'
                ? 'auto'
                : bg.repeatMode === 'contain'
                  ? 'contain'
                  : 'cover',
            backgroundPosition: 'center center',
            opacity: typeof bg.opacity === 'number' ? Math.min(1, Math.max(0.05, bg.opacity)) : 0.25,
          }}
        />
      )}

      {particleSymbol &&
        PARTICLES_LAYOUT.map((item) => (
          <span
            key={item.id}
            className="animate-snow-fall absolute -top-6 select-none"
            style={{
              left: item.left,
              color: bg.particleColor || '#355E43',
              fontSize: `${item.size}px`,
              opacity: item.opacity,
              animationDelay: item.delay,
              animationDuration: item.dur,
            }}
          >
            {particleSymbol}
          </span>
        ))}
    </div>
  );
});
