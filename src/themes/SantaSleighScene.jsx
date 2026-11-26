import { memo, useState } from 'react';

/**
 * Một chú tuần lộc vẽ vector sắc nét với hệ xương khớp 2 đốt thật:
 * - Chân trước xa / gần (Vai -> Khuỷu -> Móng)
 * - Chân sau xa / gần (Đùi -> Cổ chân -> Móng)
 * - Thân nhấp nhô phi nước đại + Đầu/gạc gật nhịp + Đuôi vẫy
 */
function GallopingReindeer({ x, y, scale = 1, strideDelay = '0s', isRudolph = false }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`}>
      <g className="reindeer-body-gallop" style={{ animationDelay: strideDelay }}>
        {/* ===== CHÂN LỚP XA (màu nâu sẫm tạo chiều sâu 3D) ===== */}
        {/* Chân sau xa */}
        <g transform="translate(-22, 6)">
          <g className="reindeer-hind-upper" style={{ animationDelay: `calc(${strideDelay} - 0.09s)` }}>
            <path
              d="M -4,-2 C -5,6 -3,13 -1,18 L 4,18 C 5,12 5,4 3,-2 Z"
              fill="#6E3D1B"
              stroke="#1D1611"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <g transform="translate(1, 17)">
              <g className="reindeer-hind-lower" style={{ animationDelay: `calc(${strideDelay} - 0.09s)` }}>
                <path
                  d="M -2.2,0 L -1.5,15 L 2,15 L 2.2,0 Z"
                  fill="#6E3D1B"
                  stroke="#1D1611"
                  strokeWidth="1.5"
                />
                <path d="M -2,14 L 3.5,15.5 L 2.5,18.5 L -2.5,17.5 Z" fill="#2B1A10" />
              </g>
            </g>
          </g>
        </g>

        {/* Chân trước xa */}
        <g transform="translate(20, 7)">
          <g className="reindeer-front-upper" style={{ animationDelay: `calc(${strideDelay} - 0.09s)` }}>
            <path
              d="M -3,-2 L -2,16 L 2.8,16 L 3.2,-2 Z"
              fill="#6E3D1B"
              stroke="#1D1611"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <g transform="translate(0.5, 15)">
              <g className="reindeer-front-lower" style={{ animationDelay: `calc(${strideDelay} - 0.09s)` }}>
                <path
                  d="M -2,0 L -1.4,15 L 2,15 L 2,0 Z"
                  fill="#6E3D1B"
                  stroke="#1D1611"
                  strokeWidth="1.5"
                />
                <path d="M -1.8,14 L 3.6,15.5 L 2.6,18.5 L -2.2,17.5 Z" fill="#2B1A10" />
              </g>
            </g>
          </g>
        </g>

        {/* ===== ĐUÔI TUẦN LỘC ===== */}
        <g transform="translate(-31, -6)">
          <g className="reindeer-tail-flick" style={{ animationDelay: strideDelay }}>
            <path
              d="M 2,2 C -6,-3 -11,-1 -13,4 C -8,6 -3,6 2,4 Z"
              fill="#EFE2C6"
              stroke="#1D1611"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path d="M 2,1 C -4,-3 -9,-2 -11,1" fill="none" stroke="#9C5D2D" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        </g>

        {/* ===== THÂN TUẦN LỘC ===== */}
        <path
          d="M -30,-3 C -31,-12 -18,-15 -2,-13 C 12,-12 24,-13 29,-5 C 32,2 28,11 19,12 C 6,13 -12,12 -24,10 C -30,8 -31,2 -30,-3 Z"
          fill="#A96836"
          stroke="#1D1611"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Mảng lông bụng kem sáng */}
        <path
          d="M -21,8 C -9,11 8,11 21,9 C 17,12 -6,12.5 -21,8 Z"
          fill="#EAD3AE"
        />
        {/* Đai yên đỏ Giáng Sinh trên lưng */}
        <path
          d="M -4,-13 L 5,-13 L 4,11 L -5,11 Z"
          fill="#B91C1C"
          stroke="#1D1611"
          strokeWidth="1.5"
        />
        <line x1="0.5" y1="-13" x2="0.5" y2="11" stroke="#F4C430" strokeWidth="1.4" strokeDasharray="2.5 2" />

        {/* ===== CỔ, ĐẦU & GẠC TUẦN LỘC ===== */}
        <g transform="translate(24, -6)">
          <g className="reindeer-head-bob" style={{ animationDelay: strideDelay }}>
            {/* Cổ vươn lên */}
            <path
              d="M -6,6 C -2,-4 3,-15 8,-22 L 17,-17 C 14,-8 10,3 5,11 Z"
              fill="#A96836"
              stroke="#1D1611"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Lông ngực trắng kem */}
            <path
              d="M 5,10 C 10,3 14,-6 16,-14 C 18,-6 14,5 8,11 Z"
              fill="#EFE2C6"
            />

            {/* Vòng cổ đỏ + chuông vàng */}
            <path
              d="M -1,-4 L 13,2 L 11,6 L -3,0 Z"
              fill="#C92525"
              stroke="#1D1611"
              strokeWidth="1.5"
            />
            <circle cx="12" cy="6" r="3.2" fill="#F6CE46" stroke="#1D1611" strokeWidth="1.4" />
            <circle cx="5" cy="3.5" r="2.5" fill="#F6CE46" stroke="#1D1611" strokeWidth="1.2" />

            {/* Gạc tuần lộc nhiều nhánh thanh thoát */}
            <g stroke="#4A2C16" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" fill="none">
              {/* Nhánh gạc sau */}
              <path d="M 8,-24 C 3,-32 -3,-37 -10,-39 M 1,-34 L 2,-41 M -4,-37 L -6,-43" />
              {/* Nhánh gạc chính */}
              <path d="M 12,-24 C 10,-34 6,-42 -1,-47 M 9,-34 L 15,-39 M 6,-40 L 11,-46 M 3,-44 L 3,-50" />
            </g>

            {/* Tai */}
            <path
              d="M 7,-22 C 1,-25 -3,-23 -2,-19 C 1,-18 5,-19 8,-20 Z"
              fill="#9B5B2B"
              stroke="#1D1611"
              strokeWidth="1.6"
            />

            {/* Đầu & Mõm */}
            <path
              d="M 6,-22 C 10,-27 18,-26 24,-22 C 29,-19 32,-17 31,-13 C 29,-10 22,-10 16,-12 C 11,-13 7,-17 6,-22 Z"
              fill="#B3703C"
              stroke="#1D1611"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Mắt sáng có hồn */}
            <circle cx="18.5" cy="-19.5" r="2" fill="#1D1611" />
            <circle cx="19.2" cy="-20.2" r="0.7" fill="#FFFFFF" />

            {/* Mũi (Rudolph mũi đỏ phát sáng ấm áp, các chú khác mũi nâu đen) */}
            {isRudolph ? (
              <g>
                <circle cx="31.5" cy="-15.5" r="5.5" fill="#FF3B3B" opacity="0.35" />
                <circle cx="31" cy="-15.5" r="3.1" fill="#E61919" stroke="#1D1611" strokeWidth="1.3" />
                <circle cx="30.2" cy="-16.5" r="0.9" fill="#FFD6D6" />
              </g>
            ) : (
              <ellipse cx="30.5" cy="-15.5" rx="2.4" ry="2" fill="#2A1810" />
            )}
          </g>
        </g>

        {/* ===== CHÂN LỚP GẦN (nổi rõ phía trước) ===== */}
        {/* Chân sau gần */}
        <g transform="translate(-25, 5)">
          <g className="reindeer-hind-upper" style={{ animationDelay: strideDelay }}>
            <path
              d="M -5,-3 C -6,6 -4,13 -1,18 L 4.5,18 C 6,12 6,4 4,-3 Z"
              fill="#B3703C"
              stroke="#1D1611"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <g transform="translate(1.2, 17)">
              <g className="reindeer-hind-lower" style={{ animationDelay: strideDelay }}>
                <path
                  d="M -2.4,0 L -1.6,15.5 L 2.2,15.5 L 2.4,0 Z"
                  fill="#9E5E2E"
                  stroke="#1D1611"
                  strokeWidth="1.7"
                />
                <path d="M -2,14.5 L 4,16 L 3,19 L -2.5,18 Z" fill="#23140B" />
              </g>
            </g>
          </g>
        </g>

        {/* Chân trước gần */}
        <g transform="translate(23, 6)">
          <g className="reindeer-front-upper" style={{ animationDelay: strideDelay }}>
            <path
              d="M -3.5,-2 L -2.2,16 L 2.8,16 L 3.5,-2 Z"
              fill="#B3703C"
              stroke="#1D1611"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <g transform="translate(0.4, 15)">
              <g className="reindeer-front-lower" style={{ animationDelay: strideDelay }}>
                <path
                  d="M -2.1,0 L -1.5,15.5 L 2.1,15.5 L 2.2,0 Z"
                  fill="#9E5E2E"
                  stroke="#1D1611"
                  strokeWidth="1.7"
                />
                <path d="M -1.8,14.5 L 3.8,16 L 2.8,19 L -2.3,18 Z" fill="#23140B" />
              </g>
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}

/**
 * Cảnh Ông Già Noel cưỡi cỗ xe cổ điển cùng 3 chú tuần lộc phi nước đại tự nhiên ngang bầu trời
 */
function SantaSleighScene() {
  const [cheerBubble, setCheerBubble] = useState(false);

  const handleClick = () => {
    setCheerBubble(true);
    setTimeout(() => setCheerBubble(false), 2600);
  };

  return (
    <div
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') handleClick();
      }}
      title="Bấm chào Ông Già Noel nha!"
      className="animate-santa-sky-flight absolute -bottom-[2px] left-0 z-10 w-[370px] cursor-pointer select-none sm:w-[465px] lg:w-[535px]"
    >
      {cheerBubble && (
        <div className="animate-modal-pop pointer-events-none absolute -top-6 left-[26%] z-30 whitespace-nowrap rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] px-3 py-1 text-xs font-extrabold text-[#A61C1C] shadow-[2px_2px_0px_#1E3528]">
          🎅 Ho Ho Ho! Chúc con thi đâu thắng đó nha! ✨
        </div>
      )}

      <svg
        viewBox="0 0 680 175"
        width="680"
        height="175"
        className="block h-auto w-full overflow-visible"
        aria-label="Ông Già Noel cưỡi tuần lộc"
      >
        {/* ===== VỆT SAO VÀNG LẤP LÁNH PHÍA SAU CỖ XE ===== */}
        <g className="pointer-events-none">
          <path
            d="M 8,136 C 48,144 86,120 132,124 C 158,126 176,132 198,128"
            fill="none"
            stroke="#F6CE46"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="2 9"
            opacity="0.75"
          />
          <path
            d="M 24,148 C 66,154 108,134 166,138"
            fill="none"
            stroke="#FDE68A"
            strokeWidth="2"
            strokeLinecap="round"
            strokeDasharray="1 11"
            opacity="0.6"
          />
          {[
            { cx: 22, cy: 132, s: 1.0, d: '0s' },
            { cx: 54, cy: 145, s: 0.75, d: '-0.4s' },
            { cx: 84, cy: 124, s: 0.95, d: '-0.9s' },
            { cx: 114, cy: 140, s: 0.7, d: '-0.2s' },
            { cx: 142, cy: 120, s: 0.85, d: '-1.1s' },
            { cx: 168, cy: 136, s: 0.65, d: '-0.6s' },
          ].map((st, idx) => (
            <g key={idx} transform={`translate(${st.cx}, ${st.cy}) scale(${st.s})`}>
              <g className="animate-star-twinkle" style={{ animationDelay: st.d }}>
                <path
                  d="M 0,-8 L 2.2,-2.2 L 8,0 L 2.2,2.2 L 0,8 L -2.2,2.2 L -8,0 L -2.2,-2.2 Z"
                  fill="#F6CE46"
                  stroke="#1D1611"
                  strokeWidth="1.1"
                  strokeLinejoin="round"
                />
              </g>
            </g>
          ))}
        </g>

        {/* ===== CỖ XE GỖ ĐỎ CỔ ĐIỂN & ÔNG GIÀ NOEL ===== */}
        <g className="sleigh-cab-bob">
          {/* Dây cương da đôi nối từ tay Ông Già Noel sang 3 chú tuần lộc */}
          <path
            d="M 284,86 C 325,98 362,92 404,78 C 446,92 478,86 514,72 C 554,86 588,80 622,66"
            fill="none"
            stroke="#E5B95C"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M 284,91 C 326,105 364,99 404,83 C 446,98 478,92 514,77 C 554,91 588,85 622,71"
            fill="none"
            stroke="#9E6B2B"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          {/* Bao quà nhung & Hộp quà đầy ắp phía sau xe */}
          <g>
            {/* Bao tải lớn */}
            <path
              d="M 176,96 C 166,74 176,50 198,48 C 216,46 230,60 230,84 L 182,98 Z"
              fill="#9C5A25"
              stroke="#1D1611"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Hộp quà xanh lá nơ vàng */}
            <g transform="translate(206, 46) rotate(10)">
              <rect x="0" y="0" width="22" height="20" rx="2.5" fill="#2E6F40" stroke="#1D1611" strokeWidth="1.8" />
              <line x1="11" y1="0" x2="11" y2="20" stroke="#F6CE46" strokeWidth="3" />
              <line x1="0" y1="10" x2="22" y2="10" stroke="#F6CE46" strokeWidth="3" />
            </g>
            {/* Hộp quà kem nơ đỏ */}
            <g transform="translate(184, 42) rotate(-12)">
              <rect x="0" y="0" width="19" height="18" rx="2.5" fill="#FAF0CA" stroke="#1D1611" strokeWidth="1.8" />
              <line x1="9.5" y1="0" x2="9.5" y2="18" stroke="#C92525" strokeWidth="2.8" />
            </g>
          </g>

          {/* ===== ÔNG GIÀ NOEL ẤM ÁP RÕ NÉT ===== */}
          <g transform="translate(238, 62)">
            {/* Tay trái giơ lên vẫy chào */}
            <g transform="translate(-8, 12)">
              <g className="animate-santa-wave">
                <path
                  d="M -2,4 C -10,-6 -14,-16 -10,-24 L -1,-21 C -3,-13 0,-5 6,2 Z"
                  fill="#C92525"
                  stroke="#1D1611"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                {/* Viền lông trắng cổ tay */}
                <rect x="-12" y="-26" width="12" height="5.5" rx="2.7" transform="rotate(16 -6 -23)" fill="#FFFFFF" stroke="#1D1611" strokeWidth="1.6" />
                {/* Găng tay xanh rêu/đỏ */}
                <circle cx="-6" cy="-29" r="5" fill="#234F37" stroke="#1D1611" strokeWidth="1.7" />
              </g>
            </g>

            {/* Thân áo choàng đỏ Ông Già Noel */}
            <path
              d="M -18,34 C -20,14 -12,2 4,2 C 19,2 28,14 30,34 Z"
              fill="#C92525"
              stroke="#1D1611"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            {/* Viền lông trắng dọc ngực áo & Thắt lưng đen khóa vàng */}
            <path d="M 8,3 L 15,3 L 18,32 L 10,32 Z" fill="#FFFFFF" stroke="#1D1611" strokeWidth="1.5" />
            <path d="M -17,24 L 29,24 L 30,30 L -18,30 Z" fill="#1F2421" stroke="#1D1611" strokeWidth="1.5" />
            <rect x="11" y="22.5" width="9" height="8.5" rx="1.5" fill="none" stroke="#F6CE46" strokeWidth="2.4" />

            {/* Khuôn mặt phúc hậu, má hồng, mắt cười */}
            <circle cx="8" cy="-10" r="12.5" fill="#FAD2B4" stroke="#1D1611" strokeWidth="2" />
            <circle cx="14" cy="-8" r="2.6" fill="#F28B82" opacity="0.65" />
            {/* Mắt cười */}
            <path d="M 10,-13 Q 12.5,-15.5 15,-13" fill="none" stroke="#1D1611" strokeWidth="1.9" strokeLinecap="round" />
            {/* Lông mày trắng */}
            <path d="M 9,-16.5 Q 12.5,-18.5 16,-16" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />

            {/* Bộ râu trắng bồng bềnh & Ria mép + Mũi đỏ tròn */}
            <path
              d="M -2,-8 C -5,2 0,14 12,16 C 23,17 28,7 24,-3 C 21,-7 16,-8 12,-7 C 7,-7 2,-8 -2,-8 Z"
              fill="#FFFFFF"
              stroke="#1D1611"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M 5,-6 C 9,-3 14,-3 18,-6 C 21,-5 22,-2 19,0 C 15,1 12,-1 11,-2 C 10,-1 6,1 3,-1 C 1,-3 2,-6 5,-6 Z"
              fill="#FAF7F0"
              stroke="#1D1611"
              strokeWidth="1.5"
            />
            <circle cx="15.5" cy="-8.5" r="3.1" fill="#E04F4F" stroke="#1D1611" strokeWidth="1.5" />

            {/* Mũ Noel bay trong gió + chóp bông trắng */}
            <path
              d="M -4,-16 C -2,-30 12,-34 21,-21 C 10,-24 -8,-25 -22,-16 C -15,-12 -8,-14 -4,-16 Z"
              fill="#C92525"
              stroke="#1D1611"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path
              d="M -6,-15 C 2,-20 14,-20 22,-15 C 23,-11 20,-9 16,-10 C 9,-12 1,-12 -5,-10 C -8,-11 -8,-14 -6,-15 Z"
              fill="#FFFFFF"
              stroke="#1D1611"
              strokeWidth="1.9"
            />
            <circle cx="-24" cy="-15" r="5" fill="#FFFFFF" stroke="#1D1611" strokeWidth="1.8" />

            {/* Cánh tay phải cầm dây cương */}
            <path
              d="M 10,12 C 20,16 30,20 40,21 L 40,28 C 28,28 17,24 7,19 Z"
              fill="#C92525"
              stroke="#1D1611"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            <rect x="36" y="19.5" width="5.5" height="9.5" rx="2.5" fill="#FFFFFF" stroke="#1D1611" strokeWidth="1.5" />
            <circle cx="45" cy="24.5" r="4.5" fill="#234F37" stroke="#1D1611" strokeWidth="1.6" />
          </g>

          {/* ===== THÂN CỖ XE TRƯỢT TUYẾT CỔ ĐIỂN ===== */}
          {/* Thành trong cỗ xe */}
          <path
            d="M 168,78 L 288,88 L 282,118 L 176,118 Z"
            fill="#6E1111"
            stroke="#1D1611"
            strokeWidth="2"
          />
          {/* Bàn trượt vàng uốn cong cổ thiên nga (Runners) */}
          <g stroke="#1D1611" strokeWidth="2" strokeLinejoin="round">
            {/* Chân chống bàn trượt */}
            <path d="M 194,118 L 188,136 L 195,136 L 201,118 Z" fill="#D99B16" />
            <path d="M 264,118 L 270,136 L 277,136 L 271,118 Z" fill="#D99B16" />
            {/* Thanh trượt chính uốn cong phía mũi */}
            <path
              d="M 156,128 C 160,136 172,139 190,139 L 288,139 C 312,139 328,125 330,106 C 331,96 324,90 317,93 C 312,95 312,102 317,104 C 321,105 322,101 322,106 C 321,120 307,133 287,133 L 188,133 C 174,133 165,130 161,124 Z"
              fill="#F4C430"
            />
          </g>

          {/* Thân cỗ xe sơn đỏ rượu vang viền vàng uốn lượn giống mẫu cổ điển */}
          <path
            d="M 160,72 C 176,70 194,82 216,88 C 242,95 266,94 288,80 C 299,73 312,78 310,92 C 308,108 295,121 276,122 L 186,122 C 170,122 158,108 156,88 C 155,79 156,73 160,72 Z"
            fill="#A61C1C"
            stroke="#1D1611"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Đường viền vàng trang trí chạy dọc mép cỗ xe */}
          <path
            d="M 162,75 C 178,74 196,86 218,92 C 243,98 267,97 289,83 C 297,78 306,81 305,90"
            fill="none"
            stroke="#F4C430"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          {/* Họa tiết uốn hoa văn vàng bên hông xe */}
          <path
            d="M 188,106 C 204,100 222,114 242,108 C 254,104 264,106 270,111"
            fill="none"
            stroke="#F4C430"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>

        {/* ===== ĐỘI 3 CHÚ TUẦN LỘC PHI NƯỚC ĐẠI LỆCH NHỊP CHÂN TỰ NHIÊN ===== */}
        {/* Chú tuần lộc số 1 (gần cỗ xe nhất) */}
        <GallopingReindeer x={392} y={88} scale={0.94} strideDelay="-0.36s" />

        {/* Chú tuần lộc số 2 (giữa đội hình, nhỉnh cao hơn nhẹ theo đà bay lên) */}
        <GallopingReindeer x={502} y={80} scale={0.97} strideDelay="-0.18s" />

        {/* Chú tuần lộc dẫn đầu Rudolph (mũi đỏ lấp lánh dẫn đường) */}
        <GallopingReindeer x={614} y={72} scale={1.0} strideDelay="0s" isRudolph />
      </svg>
    </div>
  );
}

export default memo(SantaSleighScene);
