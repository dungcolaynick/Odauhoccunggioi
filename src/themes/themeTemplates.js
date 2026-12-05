/**
 * Hệ thống Template Giao Diện & Thành Phần Theo Sự Kiện (Theme Slot Architecture)
 *
 * Mỗi template tách biệt rõ từng thành phần của trang web:
 * - colors: Bảng màu nền trang, khung thẻ, banner, chữ nhấn
 * - background: Ảnh nền toàn trang (tùy chọn), kiểu lặp/phủ, độ mờ, hiệu ứng hạt rơi
 * - headerBanner: Banner phía trên navbar (màu nền, dải ảnh họa tiết, nhân vật bay ngang)
 * - mascot: Bé mèo góc trái banner (ảnh chính, ảnh chớp mắt, câu thoại, chữ nút AI)
 * - heroCenter: Tiêu đề trung tâm 3 cột + vật phẩm trung tâm (Cây thông / Cây mai / ...)
 * - shrine: Ngôi miếu / Khung gửi điều ước góc phải dưới
 * - cards: Kiểu trang trí bám mép thẻ môn học (tất Noel, lì xì Tết, tim Valentine, tối giản)
 *
 * Để thêm sự kiện mới từ code hoặc từ Admin Studio, chỉ cần tạo 1 object theo đúng cấu trúc này.
 */

export const PRESET_THEMES = {
  noel: {
    id: 'noel',
    name: 'Giáng Sinh An Lành',
    badge: 'Mùa Giáng Sinh • Ông Già Nô Ân',
    layoutMode: 'seasonal_3col',
    colors: {
      pageBg: '#F4EFE2',
      surfaceBg: '#FAF7F0',
      sandBg: '#EAE1CE',
      heroTitle: '#173B2A',
      accent: '#A61C1C',
      olive: '#4A5D23',
    },
    background: {
      imageUrl: '',
      repeatMode: 'cover', // 'cover' | 'repeat' | 'contain'
      opacity: 0.22,
      particleType: 'snow', // 'snow' | 'blossom' | 'heart' | 'sparkle' | 'none'
      particleColor: '#355E43',
    },
    headerBanner: {
      enabled: true,
      bgColor: '#0F3F2E',
      borderColor: '#14251B',
      stripImageUrl: '/images/noel/header-banner-bg.png',
      flyingSceneType: 'santa', // 'santa' | 'custom_image' | 'none'
      flyingImageUrl: '',
    },
    mascot: {
      enabled: true,
      imageUrl: '/images/noel/cat-mascot.png',
      blinkImageUrl: '/images/noel/cat-mascot-blink.png',
      alt: 'Mèo Cây Thông Noel',
      aiButtonText: 'Hỏi bài AI 🐾',
      quotes: [
        'Meow~ Chúc bạn qua môn A+ nha! 🎄',
        'Gửi điều ước cho Ông Già Nô Ân đi nè! ⭐',
        'Bấm máy chuẩn xác, không sai dấu nha! 🐾',
        'Noel ấm áp, thi đâu trúng đó! 🎁',
      ],
    },
    heroCenter: {
      line1: 'Góc Học Tập',
      line2: 'Đại Cương',
      showCenterpiece: true,
      centerpieceImageUrl: '/images/noel/christmas-tree.png?v=3',
      centerpieceAlt: 'Cây thông Noel',
      centerpieceHint: 'Bấm mở Cây Noel của Ông Già Nô Ân & xem các điều ước!',
      showSideDoodles: true,
    },
    shrine: {
      enabled: true,
      imageUrl: '/images/noel/shrine-cabin.png',
      title: 'MIẾU ÔNG GIÀ NÔ ÂN',
      subtitle: 'Viết điều ước của con năm nay gửi đến\nÔng Già Nô Ân...',
      inputPlaceholder: 'Viết điều ước của con tại đây...',
      buttonText: 'Gửi Điều Ước',
      buttonLeftEmoji: '🎄',
      buttonRightEmoji: '🌟',
      cardBgColor: '#B92020',
      titleHoverColor: '#F6CE46',
      buttonBgColor: '#D91E1E',
    },
    cards: {
      decorStyle: 'noel', // 'noel' | 'tet' | 'valentine' | 'minimal' | 'none'
    },
  },

  tet: {
    id: 'tet',
    name: 'Tết Nguyên Đán — Khai Xuân',
    badge: 'Tết Sum Vầy • Ông Thần Tài',
    layoutMode: 'seasonal_3col',
    colors: {
      pageBg: '#F4EFE2',
      surfaceBg: '#FAF7F0',
      sandBg: '#EAE1CE',
      heroTitle: '#1E3528',
      accent: '#A61C1C',
      olive: '#4A5D23',
    },
    background: {
      imageUrl: '',
      repeatMode: 'cover',
      opacity: 0.22,
      particleType: 'blossom',
      particleColor: '#E5A823',
    },
    headerBanner: {
      enabled: true,
      bgColor: '#FCE9CE',
      borderColor: '#C8B99B',
      stripImageUrl: '/images/tet/tet-banner-bg.png',
      bgMode: 'cover', // 'cover' | 'repeat-x'
      flyingSceneType: 'none',
      flyingImageUrl: '',
      rightMascotImageUrl: '/images/tet/than-tai-mascot.png',
      rightMascotAlt: 'Ông Thần Tài Chúc Tết',
    },
    mascot: {
      enabled: true,
      imageUrl: '/images/tet/cat-tet.png',
      blinkImageUrl: '/images/tet/cat-tet-blink.png',
      alt: 'Bé Mèo Cây Mai Vàng',
      aiButtonText: 'Hỏi bài AI 🐾',
      quotes: [
        'Meow~ Chúc mừng năm mới, điểm A+ đầy túi! 🧧',
        'Khai bút đầu xuân, thi đâu đỗ đó! 🌼',
        'Xin vía Ông Thần Tài qua môn mượt mà nha! 🪙',
        'Chúc bạn học kỳ mới vạn sự hanh thông! 🏮',
      ],
    },
    heroCenter: {
      line1: 'Góc Học Tập',
      line2: 'Đại Cương',
      showCenterpiece: true,
      centerpieceImageUrl: '/images/tet/apricot-tree.png',
      centerpieceAlt: 'Cây Mai Vàng Treo Lì Xì',
      centerpieceHint: 'Bấm mở Cây Mai Lộc Xuân & xem điều ước gửi Ông Thần Tài!',
      showSideDoodles: false,
    },
    shrine: {
      enabled: true,
      imageUrl: '',
      roofImageUrl: '/images/tet/tet-shrine-roof.png',
      title: 'MIẾU ÔNG THẦN TÀI',
      subtitle: 'Viết điều ước của con năm nay gửi đến\nÔng Thần Tài...',
      inputPlaceholder: 'Viết điều ước của con tại đây...',
      buttonText: 'Gửi Điều Ước',
      buttonLeftEmoji: '🧧',
      buttonRightEmoji: '✨',
      cardBgColor: '#BA3F30',
      titleHoverColor: '#F6CE46',
      buttonBgColor: '#9E2A1E',
    },
    cards: {
      decorStyle: 'tet',
    },
  },

  valentine: {
    id: 'valentine',
    name: 'Mùa Valentine Ngọt Ngào',
    badge: 'Valentine • Thần Tình Ân',
    layoutMode: 'seasonal_3col',
    colors: {
      pageBg: '#FDECF0',
      surfaceBg: '#FFF8F9',
      sandBg: '#F8D7E0',
      heroTitle: '#6B162C',
      accent: '#B91C4A',
      olive: '#881337',
    },
    background: {
      imageUrl: '',
      repeatMode: 'cover',
      opacity: 0.24,
      particleType: 'heart',
      particleColor: '#E11D48',
    },
    headerBanner: {
      enabled: true,
      bgColor: '#FADCE4',
      borderColor: '#5C1D2E',
      stripImageUrl: '/images/valentine/valentine-banner-bg.png?v=2',
      bgMode: 'cover',
      flyingSceneType: 'none',
      flyingImageUrl: '',
      rightMascotImageUrl: '/images/valentine/cupid-archer.png?v=2',
      rightMascotAlt: 'Thỏ Cupid Bắn Cung',
      rightMascotSecondImageUrl: '/images/valentine/cupid-target.png?v=2',
      rightMascotSecondAlt: 'Thỏ Thiên Thần Trúng Tim',
    },
    mascot: {
      enabled: true,
      imageUrl: '/images/valentine/cat-valentine.png?v=2',
      blinkImageUrl: '/images/valentine/cat-valentine.png?v=2',
      alt: 'Mèo Hoa Hồng Valentine',
      aiButtonText: 'Hỏi bài AI ❤️',
      quotes: [
        'Meow~ Học giỏi rồi crush sẽ tự đổ thôi! 💗',
        'Đừng để môn học làm trái tim tan vỡ nha! 💌',
        'Cùng nhau cày đề, cùng nhau qua môn A+! 🎀',
        'Valentine ngọt ngào, thi đâu trúng đó! 🌹',
      ],
    },
    heroCenter: {
      line1: 'Góc Học Tập',
      line2: 'Đại Cương',
      showCenterpiece: true,
      centerpieceImageUrl: '/images/valentine/valentine-tree.png?v=2',
      centerpieceAlt: 'Cây Tình Yêu Valentine',
      centerpieceHint: 'Bấm mở Cây Tình Yêu & đọc những lời nhắn ngọt ngào mùa Valentine!',
      showSideDoodles: true,
    },
    shrine: {
      enabled: true,
      imageUrl: '',
      title: 'MIẾU THẦN TÌNH ÂN',
      subtitle: 'Nơi ghi dấu những lời tỏ tình, bức thư\nhẹn ước Valentine ngọt ngào nhất.',
      inputPlaceholder: 'Hãy viết lời nhắn gửi, thư tình yêu của bạn tại đây... 💌',
      buttonText: 'Gửi Yêu Thương',
      buttonLeftEmoji: '❤️',
      buttonRightEmoji: '💌',
      cardBgColor: '#D45572',
      titleHoverColor: '#FDE047',
      buttonBgColor: '#9F1239',
    },
    cards: {
      decorStyle: 'valentine',
    },
  },

  default: {
    id: 'default',
    name: 'Mặc định (Cộng Cà Phê)',
    badge: null,
    layoutMode: 'clean_grid',
    colors: {
      pageBg: '#F4EFE2',
      surfaceBg: '#FAF7F0',
      sandBg: '#EAE1CE',
      heroTitle: '#1E3528',
      accent: '#A61C1C',
      olive: '#4A5D23',
    },
    background: {
      imageUrl: '',
      repeatMode: 'cover',
      opacity: 0.2,
      particleType: 'none',
      particleColor: '#4A5D23',
    },
    headerBanner: {
      enabled: false,
      bgColor: '#1E3528',
      borderColor: '#14241B',
      stripImageUrl: '',
      flyingSceneType: 'none',
      flyingImageUrl: '',
    },
    mascot: {
      enabled: false,
      imageUrl: '/images/noel/cat-mascot.png',
      blinkImageUrl: '/images/noel/cat-mascot-blink.png',
      alt: 'Mèo Học Tập',
      aiButtonText: 'Hỏi bài AI 🐾',
      quotes: ['Meow~ Chúc bạn học tốt nha! 🐾'],
    },
    heroCenter: {
      line1: 'Góc Học Tập Đại Cương',
      line2: '',
      showCenterpiece: false,
      centerpieceImageUrl: '',
      centerpieceAlt: '',
      centerpieceHint: '',
      showSideDoodles: false,
    },
    shrine: {
      enabled: false,
      imageUrl: '',
      title: 'MIẾU ÔNG ÂN',
      subtitle: 'Góc tâm linh mùa thi',
      inputPlaceholder: 'Viết điều ước của con tại đây...',
      buttonText: 'Gửi Điều Ước',
      buttonLeftEmoji: '⛩️',
      buttonRightEmoji: '🔥',
      cardBgColor: '#1E3528',
      titleHoverColor: '#F6CE46',
      buttonBgColor: '#A61C1C',
    },
    cards: {
      decorStyle: 'none',
    },
  },
};

export const PARTICLE_OPTIONS = [
  { id: 'snow', label: 'Tuyết rơi (❄)', symbol: '❄' },
  { id: 'blossom', label: 'Hoa mai / Hoa đào (🌸)', symbol: '🌸' },
  { id: 'heart', label: 'Trái tim (💗)', symbol: '💗' },
  { id: 'sparkle', label: 'Ngôi sao lấp lánh (✨)', symbol: '✨' },
  { id: 'none', label: 'Tắt hiệu ứng rơi', symbol: '' },
];

export const CARD_DECOR_OPTIONS = [
  { id: 'noel', label: 'Noel (Tuyết đọng, Tất & Châu)' },
  { id: 'tet', label: 'Tết (Bao lì xì & Cành mai)' },
  { id: 'valentine', label: 'Valentine (Trái tim & Nơ)' },
  { id: 'minimal', label: 'Tối giản (Viền sao nhẹ)' },
  { id: 'none', label: 'Không trang trí mép thẻ' },
];

/**
 * Hợp nhất 1 theme tùy chỉnh với template gốc tương ứng để đảm bảo mọi field luôn đầy đủ.
 */
export function mergeThemeWithBase(baseTheme, override = {}) {
  const base = baseTheme || PRESET_THEMES.noel;
  if (!override || typeof override !== 'object') return base;
  return {
    ...base,
    ...override,
    colors: { ...base.colors, ...(override.colors || {}) },
    background: { ...base.background, ...(override.background || {}) },
    headerBanner: { ...base.headerBanner, ...(override.headerBanner || {}) },
    mascot: {
      ...base.mascot,
      ...(override.mascot || {}),
      quotes:
        Array.isArray(override.mascot?.quotes) && override.mascot.quotes.length > 0
          ? override.mascot.quotes
          : base.mascot.quotes,
    },
    heroCenter: { ...base.heroCenter, ...(override.heroCenter || {}) },
    shrine: { ...base.shrine, ...(override.shrine || {}) },
    cards: { ...base.cards, ...(override.cards || {}) },
  };
}
