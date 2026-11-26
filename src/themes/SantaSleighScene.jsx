import { memo } from 'react';

/**
 * Một chú tuần lộc sử dụng sprite sheet 4 pha chạy phi nước đại (chân duỗi, quét, co bụng, bật đà)
 * giữ nguyên nét vẽ mực + màu nước vintage giống 100% ảnh gốc.
 */
function GallopingReindeerSprite({
  left,
  top,
  width,
  delay = '0s',
  farLayer = false,
  isRudolph = false,
}) {
  return (
    <div
      style={{ left, top, width }}
      className={`pointer-events-none absolute ${farLayer ? 'z-10' : 'z-20'}`}
    >
      <div
        style={{ animationDelay: delay }}
        className={`reindeer-bounce relative aspect-[4/3] w-full ${
          farLayer ? 'brightness-90 opacity-95' : ''
        }`}
      >
        <div className="h-full w-full overflow-hidden">
          <img
            src="/images/noel/reindeer-gallop-strip.png?v=1"
            alt=""
            draggable={false}
            style={{ animationDelay: delay }}
            className="animate-reindeer-gallop block h-full w-[400%] max-w-none drop-shadow-[0_3px_4px_rgba(0,0,0,0.24)]"
          />
        </div>

        {/* Mũi đỏ phát sáng & vệt sáng màu nước cho Rudolph dẫn đầu */}
        {isRudolph && (
          <div className="rudolph-glow-pulse pointer-events-none absolute left-[78%] top-[12%] h-[28%] w-[20%]">
            <svg viewBox="0 0 40 48" width="40" height="48" className="block h-full w-full overflow-visible">
              <path
                d="M 10,36 C 14,26 24,20 20,10 C 17,4 22,1 26,4 C 31,9 29,21 21,31 C 17,36 13,39 10,36 Z"
                fill="#FF4B4B"
                opacity="0.42"
              />
              <circle cx="9.5" cy="36" r="7" fill="#FF3838" opacity="0.32" />
              <circle cx="9.5" cy="36" r="3.4" fill="#D91414" stroke="#1F1812" strokeWidth="1" />
              <circle cx="8.6" cy="34.9" r="1" fill="#FFE4E4" />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Ông Già Noel cưỡi cỗ xe trượt tuyết & đàn 5 chú tuần lộc phi nước đại 4 chân thật sự
 * bay ngang từ trái sang phải ngay bên trong khuôn viền Header Banner xanh rêu.
 */
function SantaSleighScene() {
  return (
    <div className="animate-santa-banner-flight pointer-events-none absolute bottom-[4px] left-0 z-10 select-none sm:bottom-[6px] lg:bottom-[8px]">
      <div className="relative h-[112px] w-[360px] sm:h-[140px] sm:w-[450px] lg:h-[164px] lg:w-[530px]">
        {/* Vệt bụi sao lấp lánh phía sau xe */}
        <div className="pointer-events-none absolute top-[54%] left-0 z-0 w-[12%]">
          <svg viewBox="0 0 64 48" width="64" height="48" className="block h-auto w-full overflow-visible">
            <path
              d="M 2,30 C 20,35 38,24 62,25"
              fill="none"
              stroke="#F6CE46"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray="2 8"
              opacity="0.72"
            />
            {[
              { cx: 14, cy: 30, s: 0.85, d: '0s' },
              { cx: 36, cy: 18, s: 0.7, d: '-0.5s' },
              { cx: 52, cy: 34, s: 0.65, d: '-0.9s' },
            ].map((st, idx) => (
              <g key={idx} transform={`translate(${st.cx}, ${st.cy}) scale(${st.s})`}>
                <g className="animate-star-twinkle" style={{ animationDelay: st.d }}>
                  <path
                    d="M 0,-7 L 1.8,-1.8 L 7,0 L 1.8,1.8 L 0,7 L -1.8,1.8 L -7,0 L -1.8,-1.8 Z"
                    fill="#F6CE46"
                    stroke="#1F1812"
                    strokeWidth="0.9"
                    strokeLinejoin="round"
                  />
                </g>
              </g>
            ))}
          </svg>
        </div>

        {/* Đàn tuần lộc lớp xa (2 chú) */}
        <GallopingReindeerSprite left="41%" top="19%" width="19.5%" delay="-0.28s" farLayer />
        <GallopingReindeerSprite left="58%" top="11%" width="19.5%" delay="-0.12s" farLayer />

        {/* Dây cương lụa đỏ nối từ găng tay Ông Già Noel đến từng hàng tuần lộc */}
        <div className="pointer-events-none absolute inset-0 z-[15] block">
          <svg
            viewBox="0 0 530 164"
            width="530"
            height="164"
            className="block h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <g fill="none" strokeLinecap="round">
              {/* Dây cương hàng xa */}
              <path
                d="M 160,96 C 206,88 242,84 282,78 C 324,78 352,70 374,64 C 414,66 444,58 468,52"
                stroke="#7E1616"
                strokeWidth="2.1"
                opacity="0.9"
              />
              {/* Dây cương hàng gần */}
              <path
                d="M 164,108 C 204,122 234,118 266,108 C 306,112 336,104 358,94 C 402,94 438,76 468,54"
                stroke="#A61C1C"
                strokeWidth="2.4"
              />
              <path
                d="M 164,108 C 204,122 234,118 266,108 C 306,112 336,104 358,94 C 402,94 438,76 468,54"
                stroke="#1F1812"
                strokeWidth="0.7"
                opacity="0.5"
              />
            </g>
          </svg>
        </div>

        {/* Cỗ xe trượt tuyết & Ông Già Noel */}
        <div className="santa-gallop-bob pointer-events-none absolute bottom-[2%] left-[4%] z-20 h-[84%]">
          <img
            src="/images/noel/santa-sleigh-only.png?v=1"
            alt="Ông Già Noel cưỡi tuần lộc"
            draggable={false}
            className="block h-full w-auto max-w-none object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.28)]"
          />
        </div>

        {/* Đàn tuần lộc lớp gần (2 chú + Rudolph mũi đỏ dẫn đầu) */}
        <GallopingReindeerSprite left="37%" top="33%" width="21.5%" delay="0s" />
        <GallopingReindeerSprite left="54%" top="25%" width="21.5%" delay="-0.35s" />
        <GallopingReindeerSprite left="74%" top="7%" width="23%" delay="-0.22s" isRudolph />
      </div>
    </div>
  );
}

export default memo(SantaSleighScene);
