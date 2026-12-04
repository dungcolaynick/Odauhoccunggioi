import { signInWithPopup, signInAnonymously, signOut, onAuthStateChanged } from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  increment,
} from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../lib/firebase';

const LOCAL_USER_KEY = 'odauhoccunggioi_user_v1';
const LOCAL_LEADERBOARD_KEY = 'odauhoccunggioi_leaderboard_v1';
const SESSION_VISIT_KEY = 'odauhoccunggioi_visit_counted_v1';
const CHANNEL_NAME = 'odauhoccunggioi_sync_v1';

// Danh sách Gmail được cấp quyền Admin tối cao
export const ADMIN_EMAILS = ['duncar1804@gmail.com'];

export function isAdminUser(user) {
  if (!user) return false;
  const email = String(user.email || '').trim().toLowerCase();
  return Boolean(user.isGoogle && email && ADMIN_EMAILS.includes(email));
}

// Hệ thống điểm gộp chung (Học bài + Thi thử + PK đối kháng)
export const POINTS = {
  PRACTICE_CORRECT: 2,
  EXAM_CORRECT: 5,
  PK_WIN_BONUS: 40,
  PK_DRAW_BONUS: 15,
  PK_LOSE_PENALTY: -20,
  PK_CORRECT_PER_Q: 3,
};

// Phân cấp xếp hạng theo điểm
export function getRankTier(score = 0) {
  if (score >= 1500) return { label: 'Thủ khoa', emoji: '👑', color: 'text-[#FAF7F0] bg-[#A61C1C] border-[#7F1515]' };
  if (score >= 700) return { label: 'Học bá', emoji: '🏆', color: 'text-[#FAF7F0] bg-[#1E3528] border-[#14241B]' };
  if (score >= 300) return { label: 'Cao thủ', emoji: '⚡', color: 'text-[#FAF7F0] bg-[#4A5D23] border-[#364518]' };
  if (score >= 100) return { label: 'Cày cuốc', emoji: '📘', color: 'text-[#1E3528] bg-[#D9BE87] border-[#BFA065]' };
  return { label: 'Tân binh', emoji: '🌱', color: 'text-[#3E4537] bg-[#EAE1CE] border-[#D5C7A9]' };
}

// Phân cấp Rank Hợp Tác riêng (Hợp sức nhóm tối đa 5 người)
export function getCoopRankTier(coopScore = 0) {
  const s = Number(coopScore) || 0;
  if (s >= 1500) return { label: 'Huyền Thoại Đồng Đội', emoji: '👑', color: 'text-[#F6CE46] bg-[#A61C1C] border-[#1E3528]' };
  if (s >= 800) return { label: 'Biệt Đội Điểm A+', emoji: '🌟', color: 'text-[#FAF7F0] bg-[#1E3528] border-[#14241B]' };
  if (s >= 350) return { label: 'Chiến Hữu Bách Khoa', emoji: '🤝', color: 'text-[#FAF7F0] bg-[#2E5A36] border-[#1E3528]' };
  if (s >= 120) return { label: 'Cạ Cứng Cày Đề', emoji: '🔥', color: 'text-[#1E3528] bg-[#D9BE87] border-[#9C824C]' };
  return { label: 'Tân Binh Hợp Sức', emoji: '🧩', color: 'text-[#3E4537] bg-[#EAE1CE] border-[#D5C7A9]' };
}

// Hệ thống 10 cấp độ học tập theo thời gian tích lũy (càng học lâu càng lên cấp cao!)
export const STUDY_LEVELS = [
  { level: 1, minSeconds: 0, title: 'Mầm Non Đại Cương', badge: '🌱', color: 'bg-[#EAE1CE] text-[#3E4537] border-[#C8B99B]' },
  { level: 2, minSeconds: 15 * 60, title: 'Tập Sự Ghi Chép', badge: '✏️', color: 'bg-[#E5ECD8] text-[#2F3E12] border-[#B8C79C]' },
  { level: 3, minSeconds: 45 * 60, title: 'Sĩ Tử Chăm Chỉ', badge: '📘', color: 'bg-[#DCEBF2] text-[#1D4E66] border-[#9EC3D6]' },
  { level: 4, minSeconds: 2 * 3600, title: 'Chiến Binh Cày Đêm', badge: '🔥', color: 'bg-[#F8E2E2] text-[#A61C1C] border-[#D9A3A3]' },
  { level: 5, minSeconds: 5 * 3600, title: 'Cao Thủ Giải Đề', badge: '⚡', color: 'bg-[#F6E7C1] text-[#6B4E0A] border-[#D4B46A]' },
  { level: 6, minSeconds: 10 * 3600, title: 'Thợ Săn Điểm A', badge: '🎯', color: 'bg-[#4A5D23] text-[#FAF7F0] border-[#364518]' },
  { level: 7, minSeconds: 20 * 3600, title: 'Học Bá Bách Khoa', badge: '🏅', color: 'bg-[#1E3528] text-[#FAF7F0] border-[#14241B]' },
  { level: 8, minSeconds: 35 * 3600, title: 'Đại Sư Đại Cương', badge: '🎓', color: 'bg-[#8C2323] text-[#FAF7F0] border-[#5E1414]' },
  { level: 9, minSeconds: 60 * 3600, title: 'Huyền Thoại Giảng Đường', badge: '💎', color: 'bg-[#254E58] text-[#FAF7F0] border-[#16333A]' },
  { level: 10, minSeconds: 100 * 3600, title: 'Thủ Khoa Bất Bại', badge: '👑', color: 'bg-[#A61C1C] text-[#F6CE46] border-[#1E3528]' },
];

export function getStudyLevel(studySeconds = 0) {
  const sec = Math.max(0, Number(studySeconds) || 0);
  let current = STUDY_LEVELS[0];
  let next = STUDY_LEVELS[1] || null;
  for (let i = 0; i < STUDY_LEVELS.length; i += 1) {
    if (sec >= STUDY_LEVELS[i].minSeconds) {
      current = STUDY_LEVELS[i];
      next = STUDY_LEVELS[i + 1] || null;
    }
  }
  const progressPercent = next
    ? Math.min(100, Math.round(((sec - current.minSeconds) / Math.max(1, next.minSeconds - current.minSeconds)) * 100))
    : 100;
  const remainingSeconds = next ? Math.max(0, next.minSeconds - sec) : 0;
  return { ...current, next, progressPercent, remainingSeconds };
}

// Bộ Avatar có sẵn (bao gồm nhân vật Noel + học tập)
export const PRESET_AVATARS = [
  { id: 'cat_noel', type: 'image', value: '/images/noel/cat-mascot.png', label: 'Mèo Cây Thông' },
  { id: 'tree_noel', type: 'image', value: '/images/noel/christmas-tree.png?v=3', label: 'Cây Thông Noel' },
  { id: 'santa', type: 'emoji', value: '🎅', bg: '#A61C1C', label: 'Ông Già Nô Ân' },
  { id: 'owl', type: 'emoji', value: '🦉', bg: '#1E3528', label: 'Cú Đêm Cày Đề' },
  { id: 'fox', type: 'emoji', value: '🦊', bg: '#B85D19', label: 'Cáo Tinh Anh' },
  { id: 'capybara', type: 'emoji', value: '🐻', bg: '#6E5137', label: 'Gấu Nâu Chill' },
  { id: 'cat', type: 'emoji', value: '🐱', bg: '#4A5D23', label: 'Mèo Bách Khoa' },
  { id: 'dog', type: 'emoji', value: '🐶', bg: '#8C6239', label: 'Corgi Chăm Học' },
  { id: 'rocket', type: 'emoji', value: '🚀', bg: '#254E58', label: 'Tên Lửa GPA' },
  { id: 'atom', type: 'emoji', value: '⚛️', bg: '#8C2323', label: 'Vật Lý Gia' },
  { id: 'integral', type: 'emoji', value: '∫', bg: '#1E3528', label: 'Trùm Giải Tích' },
  { id: 'crown', type: 'emoji', value: '👑', bg: '#A61C1C', label: 'Vương Miện' },
];

// Khung viền trang trí Avatar (phẳng chuẩn Cộng)
export const AVATAR_FRAMES = [
  { id: 'classic', label: 'Xanh Rêu Cổ Điển', ringClass: 'border-2 border-[#1E3528]', minLevel: 1 },
  { id: 'cong_red', label: 'Đỏ Gạch Cộng', ringClass: 'border-[3px] border-[#A61C1C] ring-2 ring-[#FAF7F0]', minLevel: 1 },
  { id: 'noel_gold', label: 'Vàng Noel Ấm', ringClass: 'border-[3px] border-[#D49B27] ring-2 ring-[#A61C1C]', minLevel: 1 },
  { id: 'olive_badge', label: 'Ô-liu Học Bá', ringClass: 'border-[3px] border-[#4A5D23] ring-2 ring-[#D9BE87]', minLevel: 2 },
  { id: 'master_double', label: 'Viền Đôi Cao Thủ', ringClass: 'border-[3px] border-[#1E3528] ring-2 ring-[#F6CE46] ring-offset-1', minLevel: 4 },
  { id: 'flame_streak', label: 'Lửa Chuỗi Ngày', ringClass: 'border-[3px] border-[#D9531E] ring-2 ring-[#F6CE46] ring-offset-1', minLevel: 1, shopItemId: 'frame_flame_streak' },
  { id: 'night_bk', label: 'Đêm Bách Khoa', ringClass: 'border-[3px] border-[#1D3557] ring-2 ring-[#E8C252]', minLevel: 1, shopItemId: 'frame_night_bk' },
  { id: 'platinum_top', label: 'Bạch Kim Thủ Khoa', ringClass: 'border-[3px] border-[#254E58] ring-2 ring-[#BCE2EB] ring-offset-1', minLevel: 1, shopItemId: 'frame_platinum_top' },
  { id: 'pk_god', label: 'Chiến Thần PK', ringClass: 'border-[3px] border-[#A61C1C] ring-2 ring-[#F6CE46] ring-offset-1', minLevel: 1, shopItemId: 'frame_pk_god' },
  { id: 'admin_royal', label: 'Khung Admin', ringClass: 'border-[3px] border-[#F6CE46] ring-2 ring-[#A61C1C] ring-offset-1', minLevel: 1, adminOnly: true },
];

// Chủ đề màu thẻ Hồ sơ cá nhân (tuyệt đối không gradient)
export const PROFILE_CARD_THEMES = [
  { id: 'cream', label: 'Kem Giấy Cổ Điển', bg: 'bg-[#F4EFE2]', border: 'border-[#1E3528]', text: 'text-[#1E3528]', sub: 'text-[#5C6352]' },
  { id: 'moss', label: 'Xanh Rêu Bách Khoa', bg: 'bg-[#1E3528]', border: 'border-[#14251B]', text: 'text-[#FAF7F0]', sub: 'text-[#D5C7A9]' },
  { id: 'brick', label: 'Đỏ Gạch Mùa Thi', bg: 'bg-[#8C1D1D]', border: 'border-[#1E3528]', text: 'text-[#FAF7F0]', sub: 'text-[#F4EFE2]' },
  { id: 'olive', label: 'Ô-liu Vintage', bg: 'bg-[#E5ECD8]', border: 'border-[#4A5D23]', text: 'text-[#1E3528]', sub: 'text-[#3E4537]' },
  { id: 'noel', label: 'Giáng Sinh Nô Ân', bg: 'bg-[#173B2A]', border: 'border-[#A61C1C]', text: 'text-[#FAF7F0]', sub: 'text-[#F6CE46]' },
];

// Danh hiệu tùy chọn (bao gồm danh hiệu mở khóa từ Cửa hàng Điểm)
export const CUSTOM_TITLES = [
  { id: '', label: 'Theo cấp độ học tập', minLevel: 1 },
  { id: 'Con cưng Ông Già Nô Ân 🎅', label: 'Con cưng Ông Già Nô Ân 🎅', minLevel: 1 },
  { id: 'Cày đêm không ngủ 🌙', label: 'Cày đêm không ngủ 🌙', minLevel: 1 },
  { id: 'Thợ săn điểm A+ 🎯', label: 'Thợ săn điểm A+ 🎯', minLevel: 2 },
  { id: 'Trùm Giải Tích ∫', label: 'Trùm Giải Tích ∫', minLevel: 3 },
  { id: 'Bất tử phòng thi ⚡', label: 'Bất tử phòng thi ⚡', minLevel: 4 },
  { id: 'Vua qua môn 👑', label: 'Vua qua môn 👑', minLevel: 1, shopItemId: 'title_pass_king' },
  { id: 'Chiến thần Giải tích ⚡', label: 'Chiến thần Giải tích ⚡', minLevel: 1, shopItemId: 'title_gt1_god' },
  { id: 'Bá chủ Vật lý ⚛️', label: 'Bá chủ Vật lý ⚛️', minLevel: 1, shopItemId: 'title_vl1_lord' },
  { id: 'Thánh Đạo Hàm ∫', label: 'Thánh Đạo Hàm ∫', minLevel: 1, shopItemId: 'title_deriv_saint' },
  { id: 'Không Rớt Môn Nào 🛡️', label: 'Không Rớt Môn Nào 🛡️', minLevel: 1, shopItemId: 'title_no_fail' },
  { id: 'Đại gia Qua Môn 💸', label: 'Đại gia Qua Môn 💸', minLevel: 1, shopItemId: 'title_rich_pass' },
  { id: 'Quản Trị Viên Tối Cao 👑', label: 'Quản Trị Viên Tối Cao 👑', minLevel: 1, adminOnly: true },
];

// Danh sách Ảnh đại diện & Sticker Mèo Meme trong Shop (mỗi ảnh 50đ) + Sticker thưởng Thành tựu
export const CAT_STICKERS = [
  {
    id: 'mel_alien',
    name: 'mel alien',
    description: 'zip zip zap zop zop',
    image: '/images/stickers/mel_alien.jpg',
    cost: 50,
    source: 'shop',
    quote: 'zip zip zap zop zop',
  },
  {
    id: 'mel_no',
    name: 'mel nổ',
    description: 'Kabooom!',
    image: '/images/stickers/mel_no.jpg',
    cost: 50,
    source: 'shop',
    quote: 'Kabooom!',
  },
  {
    id: 'mel_bel_mcd',
    name: 'mel bel thik macdonald',
    description: 'mel bel kh thích ăn rau..',
    image: '/images/stickers/mel_bel_mcd.jpg',
    cost: 50,
    source: 'shop',
    quote: 'mel bel kh thích ăn rau..',
  },
  {
    id: 'mel_nger_doi',
    name: 'mel nger đôi',
    description: 'huh?',
    image: '/images/stickers/mel_nger_doi.jpg',
    cost: 50,
    source: 'shop',
    quote: 'huh?',
  },
  {
    id: 'mel_phong_van',
    name: 'mel ngơ khi phỏng vấn',
    description: 'blem mlem hem huh?',
    image: '/images/stickers/mel_phong_van.jpg',
    cost: 50,
    source: 'shop',
    quote: 'blem mlem hem huh?',
  },
  {
    id: 'mel_time',
    name: 'mel thời gian',
    description: 'my mel has come.',
    image: '/images/stickers/mel_time.jpg',
    cost: 50,
    source: 'shop',
    quote: 'my mel has come.',
  },
  {
    id: 'chef_meo',
    name: 'chef mèo',
    description: 'Les rêves des amoureux sont comme le bon vin... và 367 lời nhạc trong chuột đầu bếp.',
    image: '/images/stickers/chef_meo.jpg',
    cost: 50,
    source: 'shop',
    quote: 'Les rêves des amoureux sont comme le bon vin...',
  },
  // 6 Sticker động GIF Mèo Cây Thông Noel (100 xu/cái, Admin tự sở hữu sẵn)
  {
    id: 'noel_cat_yarn',
    name: 'Mèo Chơi Cuộn Len',
    description: 'Sticker động GIF: Bé mèo cây thông nằm ngửa đạp chân vờn cuộn len đỏ trắng.',
    image: '/images/stickers/noel_cat_yarn.gif',
    cost: 100,
    source: 'shop',
    animated: true,
    quote: 'Gỡ rối công thức như gỡ cuộn len~',
  },
  {
    id: 'noel_cat_bauble',
    name: 'Mèo Khều Quả Châu',
    description: 'Sticker động GIF: Bé mèo bật nhảy khều quả châu đỏ lắc lư cực cưng.',
    image: '/images/stickers/noel_cat_bauble.gif',
    cost: 100,
    source: 'shop',
    animated: true,
    quote: 'Nhảy cao chạm đỉnh A+ nào!',
  },
  {
    id: 'noel_cat_sleep',
    name: 'Mèo Ngủ Ngáy Khò Khò',
    description: 'Sticker động GIF: Bé mèo cuộn tròn trên gối đỏ thở run nhẹ ngáy z Z Z.',
    image: '/images/stickers/noel_cat_sleep.gif',
    cost: 100,
    source: 'shop',
    animated: true,
    quote: 'z Z Z... Đề khó quá ngủ 5 phút đã...',
  },
  {
    id: 'noel_cat_box',
    name: 'Mèo Ú Òa Hộp Quà',
    description: 'Sticker động GIF: Bé mèo thập thò bật đầu Ú òa cười tít mắt trong hộp quà.',
    image: '/images/stickers/noel_cat_box.gif',
    cost: 100,
    source: 'shop',
    animated: true,
    quote: 'Ú òa! Tặng bạn 10 điểm nè!',
  },
  {
    id: 'noel_cat_sock',
    name: 'Mèo Ngậm Vớ Chạy Lon Ton',
    description: 'Sticker động GIF: Bé mèo ngậm chiếc vớ Noel đỏ chạy lon ton vẫy đuôi.',
    image: '/images/stickers/noel_cat_sock.gif',
    cost: 100,
    source: 'shop',
    animated: true,
    quote: 'Chạy deadline nhanh như mèo tha vớ!',
  },
  {
    id: 'noel_cat_unwrap',
    name: 'Mèo Xé Hộp Quà',
    description: 'Sticker động GIF: Bé mèo háo hức giật nơ xé giấy bọc bung nắp hộp quà tỏa sáng.',
    image: '/images/stickers/noel_cat_unwrap.gif',
    cost: 100,
    source: 'shop',
    animated: true,
    quote: 'Bóc secret trúng tủ nguyên đề!',
  },
  // 3 Sticker thưởng độc quyền từ Thành tựu
  {
    id: 'cat_sleepy',
    name: 'Mèo Ngáp Ngủ',
    description: 'Quà độc quyền khi đạt thành tựu Cú đêm Bách Khoa (00:00 – 04:00).',
    image: '/images/stickers/cat_sleepy.png',
    cost: 0,
    source: 'achievement',
    quote: 'Ngủ đi sen ơi, mai cày tiếp...',
  },
  {
    id: 'cat_crown',
    name: 'Mèo Vương Miện',
    description: 'Quà độc quyền khi đạt thành tựu Chạm đỉnh A+ (≥ 9.0đ Thi thử).',
    image: '/images/stickers/cat_crown.png',
    cost: 0,
    source: 'achievement',
    quote: 'Thủ khoa tương lai đây rồi 👑',
  },
  {
    id: 'cat_secret',
    name: 'Mèo Bí Mật Sen Boss',
    description: 'Quà bí mật khi mở khóa thành tựu Tín đồ Sen Mèo (Mở Shop).',
    image: '/images/stickers/cat_secret.png',
    cost: 0,
    source: 'achievement',
    quote: 'Sen chính hiệu 10/10 điểm!',
  },
];

// Nhiệm vụ hằng ngày (Daily Quests) gắn liền Chuỗi ngày học (Daily Streak)
export const DAILY_STREAK_TARGET = 5;

export const DAILY_QUESTS = [
  {
    id: 'daily_5',
    title: 'Khởi động giữ chuỗi',
    description: 'Làm ít nhất 5 câu hỏi hôm nay để thắp lửa Daily Streak',
    target: 5,
    rewardPoints: 15,
    rewardShields: 0,
    icon: '🔥',
  },
  {
    id: 'daily_10',
    title: 'Chiến binh bền bỉ',
    description: 'Làm ít nhất 10 câu hỏi trong ngày hôm nay',
    target: 10,
    rewardPoints: 30,
    rewardShields: 1,
    icon: '🛡️',
  },
  {
    id: 'daily_20',
    title: 'Cày đề vượt giới hạn',
    description: 'Hoàn thành 20 câu hỏi trong cùng một ngày',
    target: 20,
    rewardPoints: 60,
    rewardShields: 0,
    icon: '⚡',
  },
];

// Cửa hàng đổi thưởng (Point Shop) — không làm giảm điểm Xếp hạng
export const SHOP_ITEMS = [
  // Cửa hàng Sticker Mèo (Cat Sticker Shop)
  ...CAT_STICKERS.filter((s) => s.source === 'shop').map((s) => ({
    id: `sticker_${s.id}`,
    category: 'sticker',
    name: s.name,
    description: s.description,
    cost: s.cost,
    icon: '🐱',
    image: s.image,
    animated: Boolean(s.animated),
    stickerId: s.id,
  })),
  // Khung Avatar đặc biệt
  {
    id: 'frame_flame_streak',
    category: 'frame',
    name: 'Khung Lửa Chuỗi Ngày',
    description: 'Viền cam đỏ rực lửa kèm vòng vàng nổi bật.',
    cost: 60,
    icon: '🔥',
    frameId: 'flame_streak',
  },
  {
    id: 'frame_night_bk',
    category: 'frame',
    name: 'Khung Đêm Bách Khoa',
    description: 'Tông xanh đêm kết hợp viền vàng dành cho dân cày khuya.',
    cost: 80,
    icon: '🌙',
    frameId: 'night_bk',
  },
  {
    id: 'frame_platinum_top',
    category: 'frame',
    name: 'Khung Bạch Kim Thủ Khoa',
    description: 'Viền xanh bạch kim tinh tế chuẩn top bảng xếp hạng.',
    cost: 120,
    icon: '💎',
    frameId: 'platinum_top',
  },
  {
    id: 'frame_pk_god',
    category: 'frame',
    name: 'Khung Chiến Thần PK',
    description: 'Viền đỏ gạch Cộng kép vàng rực khí chất đấu trường.',
    cost: 150,
    icon: '⚔️',
    frameId: 'pk_god',
  },
  // Danh hiệu hiển thị trên Bảng Xếp Hạng
  {
    id: 'title_pass_king',
    category: 'title',
    name: 'Danh hiệu: Vua qua môn 👑',
    description: 'Hiển thị danh hiệu "Vua qua môn 👑" ngay trên Bảng Xếp Hạng.',
    cost: 50,
    icon: '👑',
    titleValue: 'Vua qua môn 👑',
  },
  {
    id: 'title_gt1_god',
    category: 'title',
    name: 'Danh hiệu: Chiến thần Giải tích ⚡',
    description: 'Khẳng định đẳng cấp Giải tích 1 trên Bảng Xếp Hạng.',
    cost: 90,
    icon: '⚡',
    titleValue: 'Chiến thần Giải tích ⚡',
  },
  {
    id: 'title_vl1_lord',
    category: 'title',
    name: 'Danh hiệu: Bá chủ Vật lý ⚛️',
    description: 'Dành riêng cho những bộ óc làm chủ Cơ - Nhiệt - Điện - Quang.',
    cost: 90,
    icon: '⚛️',
    titleValue: 'Bá chủ Vật lý ⚛️',
  },
  {
    id: 'title_deriv_saint',
    category: 'title',
    name: 'Danh hiệu: Thánh Đạo Hàm ∫',
    description: 'Biểu tượng bất bại trước mọi bài tích phân & đạo hàm.',
    cost: 110,
    icon: '∫',
    titleValue: 'Thánh Đạo Hàm ∫',
  },
  {
    id: 'title_no_fail',
    category: 'title',
    name: 'Danh hiệu: Không Rớt Môn Nào 🛡️',
    description: 'Bùa hộ mệnh học kỳ hiển thị nổi bật trên Bảng Xếp Hạng.',
    cost: 130,
    icon: '🛡️',
    titleValue: 'Không Rớt Môn Nào 🛡️',
  },
  // Vật phẩm & Bộ đề VIP
  {
    id: 'item_streak_shield',
    category: 'item',
    name: 'Khiên Bảo Vệ Chuỗi (+1)',
    description: 'Tự động cứu Daily Streak nếu bạn lỡ bận quên làm bài 1 ngày (mua nhiều lần được).',
    cost: 40,
    icon: '🛡️',
    repeatable: true,
  },
  {
    id: 'vip_exam_pack',
    category: 'vip',
    name: 'Bộ Đề Tổng Hợp VIP (Liên Môn)',
    description: 'Mở khóa chế độ Đề Tổng Hợp VIP 25 câu trộn ngẫu nhiên từ tất cả các môn đại cương.',
    cost: 100,
    icon: '🌟',
  },
];

// Hệ thống Danh hiệu & Huy hiệu (Badges) tự động mở khóa khi đạt cột mốc
export const BADGE_DEFINITIONS = [
  {
    id: 'pk_streak_10',
    name: 'Chuỗi 10 thắng PK',
    description: 'Thắng liên tiếp 10 trận đấu PK 1v1',
    icon: '⚔️',
    color: 'bg-[#A61C1C] text-[#FAF7F0] border-[#1E3528]',
  },
  {
    id: 'vl1_master',
    name: '100% Ngân hàng Vật lý 1',
    description: 'Hoàn thành 100% số câu hỏi trong ngân hàng đề Vật lý 1',
    icon: '⚛️',
    color: 'bg-[#1E3528] text-[#F6CE46] border-[#14251B]',
  },
  {
    id: 'gt1_master',
    name: '100% Ngân hàng Giải tích 1',
    description: 'Hoàn thành 100% số câu hỏi trong ngân hàng đề Giải tích 1',
    icon: '∫',
    color: 'bg-[#4A5D23] text-[#FAF7F0] border-[#1E3528]',
  },
  {
    id: 'night_owl',
    name: 'Cú đêm chăm chỉ',
    description: 'Cày đề xuyên đêm (làm bài sau 00:00 đến 05:00 sáng)',
    icon: '🦉',
    color: 'bg-[#1D3557] text-[#F6CE46] border-[#102138]',
  },
  {
    id: 'streak_7',
    name: 'Bền bỉ 7 ngày',
    description: 'Duy trì chuỗi học liên tiếp đạt 7 ngày trở lên',
    icon: '🔥',
    color: 'bg-[#D9531E] text-[#FAF7F0] border-[#8A300C]',
  },
  {
    id: 'quiz_100',
    name: 'Trăm câu không ngán',
    description: 'Đã luyện tập tích lũy từ 100 câu hỏi trở lên',
    icon: '💯',
    color: 'bg-[#2E5A36] text-[#FAF7F0] border-[#1E3528]',
  },
  {
    id: 'study_5h',
    name: 'Cày đề 5 giờ',
    description: 'Tổng thời gian ôn tập & thi thử đạt ít nhất 5 giờ',
    icon: '⏱️',
    color: 'bg-[#D9BE87] text-[#1E3528] border-[#9C824C]',
  },
  {
    id: 'first_shop',
    name: 'Tín đồ Cửa hàng',
    description: 'Đổi thưởng thành công ít nhất 1 vật phẩm trong Point Shop',
    icon: '🛍️',
    color: 'bg-[#EAE1CE] text-[#A61C1C] border-[#1E3528]',
  },
  {
    id: 'cat_glasses',
    name: 'Mèo Đeo Kính',
    description: 'Hoàn thành 100% câu hỏi của 1 môn bất kỳ (Mọt sách Đại cương)',
    icon: '🤓',
    color: 'bg-[#1E3528] text-[#FAF7F0] border-[#14251B]',
  },
  {
    id: 'shop_opener',
    name: 'Mở Shop Sen Mèo',
    description: 'Sở hữu thành công 3 sticker mèo đầu tiên trong Cửa hàng',
    icon: '🐾',
    color: 'bg-[#F6CE46] text-[#1E3528] border-[#1E3528]',
  },
];

// 4 Nhóm Thành Tựu (Achievements) có thưởng điểm, sticker mèo, khung & danh hiệu
export const ACHIEVEMENT_GROUPS = [
  { id: 'practice', label: 'Luyện tập', icon: '📚' },
  { id: 'pk', label: 'Đấu trường PK', icon: '⚔️' },
  { id: 'exam', label: 'Thi thử', icon: '📝' },
  { id: 'shop', label: 'Shop & Tương tác', icon: '🐱' },
];

export const ACHIEVEMENTS = [
  // Nhóm 1: Luyện tập
  {
    id: 'warmup_10',
    group: 'practice',
    name: 'Khởi động nhẹ nhàng',
    condition: 'Hoàn thành 10 câu hỏi đầu tiên ở bất kỳ môn nào',
    rewardLabel: '+20đ',
    rewardPoints: 20,
    icon: '🌱',
  },
  {
    id: 'bookworm_100',
    group: 'practice',
    name: 'Mọt sách Đại cương',
    condition: 'Hoàn thành 100% câu hỏi của 1 môn (VD: Giải tích 1 hoặc Vật lý 1)',
    rewardLabel: '+150đ + Huy hiệu Mèo Đeo Kính',
    rewardPoints: 150,
    rewardBadgeId: 'cat_glasses',
    icon: '🤓',
  },
  {
    id: 'night_owl',
    group: 'practice',
    name: 'Cú đêm Bách Khoa',
    condition: 'Làm hoặc nộp bài luyện tập / thi thử trong khung giờ 00:00 – 04:00 sáng',
    rewardLabel: '+30đ + Sticker Mèo Ngáp Ngủ',
    rewardPoints: 30,
    rewardStickerId: 'cat_sleepy',
    icon: '🦉',
  },
  // Nhóm 2: Đấu trường PK
  {
    id: 'pk_streak_5',
    group: 'pk',
    name: 'Chiến thần 1v1',
    condition: 'Thắng 5 trận PK 1v1 liên tiếp',
    rewardLabel: '+100đ + Khung Avatar Lửa',
    rewardPoints: 100,
    rewardItemId: 'frame_flame_streak',
    icon: '🔥',
  },
  {
    id: 'pk_bot_hard',
    group: 'pk',
    name: 'Kẻ hủy diệt Bot',
    condition: 'Đánh bại "Bot Bách Khoa" ở chế độ khó',
    rewardLabel: '+50đ',
    rewardPoints: 50,
    icon: '🤖',
  },
  {
    id: 'pvp_top1',
    group: 'pk',
    name: 'Trùm Phòng Nhóm',
    condition: 'Đứng Top 1 trong phòng PvP nhóm từ 5 người trở lên',
    rewardLabel: '+60đ',
    rewardPoints: 60,
    icon: '🏆',
  },
  // Nhóm 3: Thi thử
  {
    id: 'exam_pass_5',
    group: 'exam',
    name: 'Qua môn an toàn',
    condition: 'Đạt từ 5.0 điểm trở lên trong chế độ Thi thử',
    rewardLabel: '+40đ',
    rewardPoints: 40,
    icon: '✅',
  },
  {
    id: 'exam_a_plus',
    group: 'exam',
    name: 'Chạm đỉnh A+',
    condition: 'Đạt từ 9.0 điểm trở lên trong chế độ Thi thử',
    rewardLabel: '+120đ + Sticker Mèo Vương Miện',
    rewardPoints: 120,
    rewardStickerId: 'cat_crown',
    icon: '👑',
  },
  // Nhóm 4: Shop & Tương tác
  {
    id: 'cat_lover_3',
    group: 'shop',
    name: 'Tín đồ Sen Mèo',
    condition: 'Mua thành công 3 sticker mèo đầu tiên trong Shop',
    rewardLabel: 'Mở khóa Mở Shop + Tặng Sticker Bí Mật',
    rewardPoints: 0,
    rewardStickerId: 'cat_secret',
    rewardBadgeId: 'shop_opener',
    icon: '🐾',
  },
  {
    id: 'rich_500',
    group: 'shop',
    name: 'Đại gia Điểm số',
    condition: 'Tích lũy đủ 500đ trong tài khoản',
    rewardLabel: 'Danh hiệu Đại gia Qua Môn 💸',
    rewardPoints: 0,
    rewardItemId: 'title_rich_pass',
    icon: '💸',
  },
];

export function evaluateAchievements(profile, extraFlags = {}) {
  const unlocked = new Set(Array.isArray(profile?.unlockedAchievements) ? profile.unlockedAchievements : []);
  const totalQ = Math.max(Number(profile?.totalQuestionsAnswered) || 0, Number(extraFlags.totalLocalAnswered) || 0);
  const ownedShopStickers = (Array.isArray(profile?.ownedItems) ? profile.ownedItems : []).filter((id) =>
    String(id).startsWith('sticker_')
  ).length;

  if (totalQ >= 10) unlocked.add('warmup_10');
  if (extraFlags.vl1Completed || extraFlags.gt1Completed || extraFlags.anySubjectCompleted) unlocked.add('bookworm_100');
  if (extraFlags.isNightOwl) unlocked.add('night_owl');
  if ((Number(profile?.bestPkWinStreak) || 0) >= 5 || (Number(profile?.pkWinStreak) || 0) >= 5) unlocked.add('pk_streak_5');
  if ((Number(profile?.pkBotHardWins) || 0) >= 1 || extraFlags.pkBotHardWin) unlocked.add('pk_bot_hard');
  if ((Number(profile?.pvpTop1Count) || 0) >= 1 || extraFlags.pvpTop1) unlocked.add('pvp_top1');
  if ((Number(profile?.bestExamScore10) || 0) >= 5 || (Number(extraFlags.examScore10) || 0) >= 5) unlocked.add('exam_pass_5');
  if ((Number(profile?.bestExamScore10) || 0) >= 9 || (Number(extraFlags.examScore10) || 0) >= 9) unlocked.add('exam_a_plus');
  if (ownedShopStickers >= 3) unlocked.add('cat_lover_3');
  if ((Number(profile?.score) || 0) >= 500) unlocked.add('rich_500');

  return Array.from(unlocked);
}

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysBetweenDateKeys(fromKey, toKey) {
  if (!fromKey || !toKey) return 999;
  const [y1, m1, d1] = fromKey.split('-').map(Number);
  const [y2, m2, d2] = toKey.split('-').map(Number);
  const t1 = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const t2 = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.round((t2 - t1) / 86400000);
}

export function getAvailableShopPoints(user) {
  if (!user) return 0;
  return Math.max(0, (Number(user.score) || 0) - (Number(user.spentPoints) || 0));
}

export function getDailyProgressState(user) {
  const today = getLocalDateKey();
  const isToday = user?.dailyDate === today;
  const dailyQuestionsToday = isToday ? Number(user?.dailyQuestionsToday) || 0 : 0;
  const dailyClaimedQuests = isToday && Array.isArray(user?.dailyClaimedQuests) ? user.dailyClaimedQuests : [];
  const lastStreakDate = user?.lastStreakDate || '';
  const gap = lastStreakDate ? daysBetweenDateKeys(lastStreakDate, today) : 999;
  const currentStreak =
    gap <= 1 || (gap === 2 && (Number(user?.streakShields) || 0) > 0) ? Number(user?.currentStreak) || 0 : 0;
  const streakCompletedToday = lastStreakDate === today;
  return {
    today,
    dailyQuestionsToday,
    dailyClaimedQuests,
    currentStreak,
    bestStreak: Number(user?.bestStreak) || 0,
    streakShields: Number(user?.streakShields) || 0,
    streakCompletedToday,
  };
}

export function evaluateBadges(profile, extraFlags = {}) {
  const existing = new Set(Array.isArray(profile?.badges) ? profile.badges : []);
  if ((Number(profile?.bestPkWinStreak) || 0) >= 10 || (Number(profile?.pkWinStreak) || 0) >= 10) {
    existing.add('pk_streak_10');
  }
  if (extraFlags.vl1Completed) existing.add('vl1_master');
  if (extraFlags.gt1Completed) existing.add('gt1_master');
  if (extraFlags.isNightOwl) existing.add('night_owl');
  if ((Number(profile?.currentStreak) || 0) >= 7 || (Number(profile?.bestStreak) || 0) >= 7) {
    existing.add('streak_7');
  }
  if ((Number(profile?.totalQuestionsAnswered) || 0) >= 100 || (Number(extraFlags.totalLocalAnswered) || 0) >= 100) {
    existing.add('quiz_100');
  }
  if ((Number(profile?.studySeconds) || 0) >= 5 * 3600) {
    existing.add('study_5h');
  }
  if ((Array.isArray(profile?.ownedItems) && profile.ownedItems.length > 0) || (Number(profile?.spentPoints) || 0) > 0) {
    existing.add('first_shop');
  }
  return Array.from(existing);
}

export function formatStudyDuration(totalSeconds = 0) {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  if (hrs > 0) return `${hrs}g ${mins}p`;
  if (mins > 0) return `${mins}p ${rem}s`;
  return `${rem}s`;
}

function getLocalLeaderboardMap() {
  try {
    const raw = localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveLocalLeaderboardMap(map) {
  try {
    localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(map));
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(CHANNEL_NAME);
      ch.postMessage({ type: 'LEADERBOARD_UPDATED' });
      ch.close();
    }
  } catch {
    // Ignore
  }
}

export function getLocalUser() {
  try {
    const raw = localStorage.getItem(LOCAL_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLocalUser(profile) {
  try {
    if (profile) {
      localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(profile));
      const map = getLocalLeaderboardMap();
      map[profile.uid] = profile;
      saveLocalLeaderboardMap(map);
    } else {
      localStorage.removeItem(LOCAL_USER_KEY);
    }
  } catch {
    // Ignore
  }
}

function createDefaultProfile({ uid, displayName, email = '', photoURL = '', isGoogle = false }) {
  const admin = Boolean(isGoogle && ADMIN_EMAILS.includes(String(email || '').toLowerCase()));
  return {
    uid,
    displayName: displayName || 'Sinh viên Bách Khoa',
    email,
    photoURL,
    customAvatar: '',
    avatarFrame: admin ? 'admin_royal' : 'classic',
    cardTheme: 'cream',
    bio: '',
    major: '',
    customTitle: admin ? 'Quản Trị Viên Tối Cao 👑' : '',
    role: admin ? 'admin' : 'member',
    isGoogle,
    hasCustomName: false,
    score: 0,
    coopScore: 0,
    coopGames: 0,
    coopWins: 0,
    spentPoints: 0,
    studySeconds: 0,
    pkWins: 0,
    pkLosses: 0,
    pkDraws: 0,
    pkWinStreak: 0,
    bestPkWinStreak: 0,
    currentStreak: 0,
    bestStreak: 0,
    streakShields: 0,
    lastStreakDate: '',
    dailyDate: '',
    dailyQuestionsToday: 0,
    dailyClaimedQuests: [],
    totalQuestionsAnswered: 0,
    ownedItems: [],
    ownedStickers: [],
    equippedSticker: '',
    badges: [],
    unlockedAchievements: [],
    claimedAchievements: [],
    bestExamScore10: 0,
    pkBotHardWins: 0,
    pvpTop1Count: 0,
    visitCount: 1,
    lastSeenAt: Date.now(),
    updatedAt: Date.now(),
  };
}

/**
 * Ghi nhận 1 lượt truy cập trong phiên trình duyệt (tăng visitCount + cập nhật lastSeenAt + email)
 */
async function trackUserVisit(profile) {
  if (!profile?.uid) return profile;
  const now = Date.now();
  let shouldInc = false;
  try {
    const prevKey = sessionStorage.getItem(SESSION_VISIT_KEY);
    if (prevKey !== profile.uid) {
      sessionStorage.setItem(SESSION_VISIT_KEY, profile.uid);
      shouldInc = true;
    }
  } catch {
    shouldInc = false;
  }

  const nextVisits = Math.max(1, (Number(profile.visitCount) || 0) + (shouldInc ? 1 : 0));
  const patched = {
    ...profile,
    role: isAdminUser(profile) ? 'admin' : profile.role || 'member',
    visitCount: nextVisits,
    lastSeenAt: now,
  };
  saveLocalUser(patched);

  if (isFirebaseConfigured && db && profile.isGoogle) {
    try {
      const ref = doc(db, 'users', profile.uid);
      await updateDoc(ref, {
        email: patched.email || '',
        role: patched.role,
        lastSeenAt: now,
        ...(shouldInc ? { visitCount: increment(1) } : {}),
      });
    } catch {
      // Ignore if Firestore rules not yet deployed for new fields
    }
  }
  return patched;
}

export async function signInWithGoogle() {
  if (!isFirebaseConfigured || !auth || !googleProvider) {
    throw new Error('FIREBASE_NOT_CONFIGURED');
  }
  const cred = await signInWithPopup(auth, googleProvider);
  const u = cred.user;
  const ref = doc(db, 'users', u.uid);
  const snap = await getDoc(ref);

  let profile;
  if (snap.exists()) {
    const data = snap.data();
    const email = u.email || data.email || '';
    const admin = ADMIN_EMAILS.includes(email.toLowerCase());
    profile = {
      ...createDefaultProfile({ uid: u.uid, displayName: u.displayName, email, photoURL: u.photoURL || '', isGoogle: true }),
      ...data,
      uid: u.uid,
      email,
      isGoogle: true,
      role: admin ? 'admin' : data.role || 'member',
    };
  } else {
    profile = createDefaultProfile({
      uid: u.uid,
      displayName: u.displayName || 'Học viên mới',
      email: u.email || '',
      photoURL: u.photoURL || '',
      isGoogle: true,
    });
    await setDoc(ref, { ...profile, updatedAt: serverTimestamp() });
  }
  profile = await trackUserVisit(profile);
  return profile;
}

export async function signInQuickLocal(displayName) {
  const clean = (displayName || '').trim() || 'Học viên';
  let uid = `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  let isAnonymousCloud = false;

  if (isFirebaseConfigured && auth) {
    try {
      if (!auth.currentUser) {
        const cred = await signInAnonymously(auth);
        if (cred?.user?.uid) {
          uid = cred.user.uid;
          isAnonymousCloud = true;
        }
      } else if (auth.currentUser.isAnonymous) {
        uid = auth.currentUser.uid;
        isAnonymousCloud = true;
      }
    } catch {
      // Anonymous Auth chưa bật -> dùng cục bộ
    }
  }

  const profile = {
    ...createDefaultProfile({ uid, displayName: clean, isGoogle: false }),
    hasCustomName: true,
    isAnonymousCloud,
  };
  saveLocalUser(profile);
  return profile;
}

export async function signOutProfile() {
  if (isFirebaseConfigured && auth) {
    try {
      await signOut(auth);
    } catch {
      // Ignore
    }
  }
  try {
    sessionStorage.removeItem(SESSION_VISIT_KEY);
  } catch {
    // Ignore
  }
  saveLocalUser(null);
}

export function subscribeCurrentUser(callback) {
  if (isFirebaseConfigured && auth && db) {
    let unsubDoc = null;
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      if (unsubDoc) {
        unsubDoc();
        unsubDoc = null;
      }
      if (!u) {
        const local = getLocalUser();
        callback(local && !local.isGoogle ? local : null);
        return;
      }
      if (u.isAnonymous) {
        const local = getLocalUser();
        if (local && !local.isGoogle) {
          const synced = { ...local, uid: u.uid, isAnonymousCloud: true };
          saveLocalUser(synced);
          callback(synced);
        } else {
          callback(null);
        }
        return;
      }
      const ref = doc(db, 'users', u.uid);
      let visitTracked = false;
      unsubDoc = onSnapshot(ref, (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const email = u.email || data.email || '';
          const admin = ADMIN_EMAILS.includes(email.toLowerCase());
          const p = {
            ...data,
            uid: u.uid,
            email,
            isGoogle: true,
            role: admin ? 'admin' : data.role || 'member',
          };
          saveLocalUser(p);
          callback(p);
          if (!visitTracked) {
            visitTracked = true;
            trackUserVisit(p);
          }
        }
      });
    });
    return () => {
      unsubAuth();
      if (unsubDoc) unsubDoc();
    };
  }

  callback(getLocalUser());
  const handleSync = () => callback(getLocalUser());
  window.addEventListener('storage', handleSync);
  let ch = null;
  if (typeof BroadcastChannel !== 'undefined') {
    ch = new BroadcastChannel(CHANNEL_NAME);
    ch.onmessage = handleSync;
  }
  return () => {
    window.removeEventListener('storage', handleSync);
    if (ch) ch.close();
  };
}

export async function updateProfileDisplayName(profile, newName) {
  return updateUserProfileSettings(profile, { displayName: newName });
}

/**
 * Cập nhật toàn diện hồ sơ cá nhân: tên, avatar, khung viền, màu thẻ, tiểu sử, khoa, danh hiệu
 */
export async function updateUserProfileSettings(profile, patch = {}) {
  if (!profile) return profile;

  const nextName =
    patch.displayName !== undefined ? String(patch.displayName).trim().slice(0, 32) || profile.displayName : profile.displayName;
  const admin = isAdminUser(profile);

  const updated = {
    ...profile,
    displayName: nextName,
    hasCustomName: patch.displayName !== undefined ? true : Boolean(profile.hasCustomName),
    customAvatar: patch.customAvatar !== undefined ? String(patch.customAvatar || '') : profile.customAvatar || '',
    avatarFrame: patch.avatarFrame !== undefined ? String(patch.avatarFrame || 'classic') : profile.avatarFrame || 'classic',
    cardTheme: patch.cardTheme !== undefined ? String(patch.cardTheme || 'cream') : profile.cardTheme || 'cream',
    bio: patch.bio !== undefined ? String(patch.bio || '').trim().slice(0, 100) : profile.bio || '',
    major: patch.major !== undefined ? String(patch.major || '').trim().slice(0, 40) : profile.major || '',
    customTitle: patch.customTitle !== undefined ? String(patch.customTitle || '').slice(0, 40) : profile.customTitle || '',
    role: admin ? 'admin' : profile.role || 'member',
    lastSeenAt: Date.now(),
    updatedAt: Date.now(),
  };

  saveLocalUser(updated);

  if (isFirebaseConfigured && db && profile.isGoogle) {
    try {
      const ref = doc(db, 'users', profile.uid);
      await updateDoc(ref, {
        displayName: updated.displayName,
        hasCustomName: updated.hasCustomName,
        customAvatar: updated.customAvatar,
        avatarFrame: updated.avatarFrame,
        cardTheme: updated.cardTheme,
        bio: updated.bio,
        major: updated.major,
        customTitle: updated.customTitle,
        email: updated.email || '',
        role: updated.role,
        lastSeenAt: updated.lastSeenAt,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Đã lưu cục bộ, fallback an toàn nếu rules chưa cập nhật
    }
  }
  return updated;
}

/**
 * Cập nhật điểm xếp hạng (học bài + thi thử + PK) và thời gian học (giây)
 */
export async function recordUserStats(profile, { deltaScore = 0, deltaStudySeconds = 0, pkOutcome = null, extraBadgeFlags = {} }) {
  if (!profile) return null;

  const nextScore = Math.max(0, (Number(profile.score) || 0) + deltaScore);
  const nextStudySeconds = Math.max(0, (Number(profile.studySeconds) || 0) + deltaStudySeconds);
  const pkWins = (Number(profile.pkWins) || 0) + (pkOutcome === 'win' ? 1 : 0);
  const pkLosses = (Number(profile.pkLosses) || 0) + (pkOutcome === 'lose' ? 1 : 0);
  const pkDraws = (Number(profile.pkDraws) || 0) + (pkOutcome === 'draw' ? 1 : 0);

  let pkWinStreak = Number(profile.pkWinStreak) || 0;
  if (pkOutcome === 'win') pkWinStreak += 1;
  else if (pkOutcome === 'lose') pkWinStreak = 0;
  const bestPkWinStreak = Math.max(Number(profile.bestPkWinStreak) || 0, pkWinStreak);

  const hour = new Date().getHours();
  const isNightOwl = (deltaScore > 0 || deltaStudySeconds > 0 || pkOutcome) && hour >= 0 && hour < 5;

  const bestExamScore10 = Math.max(Number(profile.bestExamScore10) || 0, Number(extraBadgeFlags.examScore10) || 0);
  const pkBotHardWins = (Number(profile.pkBotHardWins) || 0) + (extraBadgeFlags.pkBotHardWin ? 1 : 0);
  const pvpTop1Count = (Number(profile.pvpTop1Count) || 0) + (extraBadgeFlags.pvpTop1 ? 1 : 0);

  const draft = {
    ...profile,
    score: nextScore,
    studySeconds: nextStudySeconds,
    pkWins,
    pkLosses,
    pkDraws,
    pkWinStreak,
    bestPkWinStreak,
    bestExamScore10,
    pkBotHardWins,
    pvpTop1Count,
    lastSeenAt: Date.now(),
    updatedAt: Date.now(),
  };

  const badges = evaluateBadges(draft, { ...extraBadgeFlags, isNightOwl });
  const unlockedAchievements = evaluateAchievements(draft, { ...extraBadgeFlags, isNightOwl });
  const updated = { ...draft, badges, unlockedAchievements };

  saveLocalUser(updated);

  if (isFirebaseConfigured && db && profile.isGoogle) {
    try {
      const ref = doc(db, 'users', profile.uid);
      await setDoc(
        ref,
        {
          displayName: updated.displayName,
          email: updated.email || '',
          photoURL: updated.photoURL || '',
          customAvatar: updated.customAvatar || '',
          avatarFrame: updated.avatarFrame || 'classic',
          customTitle: updated.customTitle || '',
          score: nextScore,
          studySeconds: nextStudySeconds,
          pkWins,
          pkLosses,
          pkDraws,
          pkWinStreak,
          bestPkWinStreak,
          bestExamScore10,
          pkBotHardWins,
          pvpTop1Count,
          badges,
          unlockedAchievements,
          hasCustomName: Boolean(updated.hasCustomName),
          lastSeenAt: updated.lastSeenAt,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch {
      // Fallback already persisted locally
    }
  }

  return updated;
}

/**
 * Ghi nhận số câu hỏi đã làm trong ngày -> cập nhật Daily Streak, Khiên bảo vệ chuỗi và Huy hiệu
 */
export async function recordDailyQuestionActivity(profile, count = 1, extraBadgeFlags = {}) {
  if (!profile || count <= 0) return profile;

  const today = getLocalDateKey();
  const prevDailyDate = profile.dailyDate || '';
  const isSameDay = prevDailyDate === today;

  const dailyQuestionsToday = (isSameDay ? Number(profile.dailyQuestionsToday) || 0 : 0) + count;
  const dailyClaimedQuests = isSameDay && Array.isArray(profile.dailyClaimedQuests) ? [...profile.dailyClaimedQuests] : [];
  const totalQuestionsAnswered = (Number(profile.totalQuestionsAnswered) || 0) + count;

  let currentStreak = Number(profile.currentStreak) || 0;
  let bestStreak = Number(profile.bestStreak) || 0;
  let streakShields = Number(profile.streakShields) || 0;
  let lastStreakDate = profile.lastStreakDate || '';

  // Khi đạt mốc tối thiểu 5 câu/ngày -> thắp sáng chuỗi ngày học hôm nay
  if (dailyQuestionsToday >= DAILY_STREAK_TARGET && lastStreakDate !== today) {
    const gap = lastStreakDate ? daysBetweenDateKeys(lastStreakDate, today) : 999;
    if (gap === 1) {
      currentStreak = Math.max(1, currentStreak + 1);
    } else if (gap === 2 && streakShields > 0) {
      // Tự động dùng 1 Khiên bảo vệ chuỗi nếu bỏ lỡ 1 ngày
      streakShields -= 1;
      currentStreak = Math.max(1, currentStreak + 1);
    } else {
      currentStreak = 1;
    }
    lastStreakDate = today;
    bestStreak = Math.max(bestStreak, currentStreak);
  }

  const hour = new Date().getHours();
  const isNightOwl = hour >= 0 && hour < 5;

  const draft = {
    ...profile,
    dailyDate: today,
    dailyQuestionsToday,
    dailyClaimedQuests,
    totalQuestionsAnswered,
    currentStreak,
    bestStreak,
    streakShields,
    lastStreakDate,
    lastSeenAt: Date.now(),
    updatedAt: Date.now(),
  };

  const badges = evaluateBadges(draft, { ...extraBadgeFlags, isNightOwl });
  const unlockedAchievements = evaluateAchievements(draft, { ...extraBadgeFlags, isNightOwl });
  const updated = { ...draft, badges, unlockedAchievements };
  saveLocalUser(updated);

  if (isFirebaseConfigured && db && profile.isGoogle) {
    try {
      const ref = doc(db, 'users', profile.uid);
      await updateDoc(ref, {
        dailyDate: today,
        dailyQuestionsToday,
        dailyClaimedQuests,
        totalQuestionsAnswered,
        currentStreak,
        bestStreak,
        streakShields,
        lastStreakDate,
        badges,
        unlockedAchievements,
        lastSeenAt: updated.lastSeenAt,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Đã lưu cục bộ
    }
  }
  return updated;
}

/**
 * Nhận thưởng Nhiệm vụ ngày (cộng điểm & Khiên bảo vệ chuỗi)
 */
export async function claimDailyQuest(profile, questId) {
  if (!profile) return { ok: false, error: 'Vui lòng đăng nhập để nhận thưởng.' };
  const quest = DAILY_QUESTS.find((q) => q.id === questId);
  if (!quest) return { ok: false, error: 'Nhiệm vụ không tồn tại.' };

  const state = getDailyProgressState(profile);
  if (state.dailyQuestionsToday < quest.target) {
    return { ok: false, error: `Cần làm ít nhất ${quest.target} câu hôm nay.` };
  }
  if (state.dailyClaimedQuests.includes(questId)) {
    return { ok: false, error: 'Bạn đã nhận thưởng nhiệm vụ này hôm nay rồi.' };
  }

  const nextClaimed = [...state.dailyClaimedQuests, questId];
  const nextScore = (Number(profile.score) || 0) + (quest.rewardPoints || 0);
  const nextShields = (Number(profile.streakShields) || 0) + (quest.rewardShields || 0);

  const updated = {
    ...profile,
    score: nextScore,
    streakShields: nextShields,
    dailyDate: state.today,
    dailyQuestionsToday: state.dailyQuestionsToday,
    dailyClaimedQuests: nextClaimed,
    lastSeenAt: Date.now(),
    updatedAt: Date.now(),
  };
  saveLocalUser(updated);

  if (isFirebaseConfigured && db && profile.isGoogle) {
    try {
      const ref = doc(db, 'users', profile.uid);
      await updateDoc(ref, {
        score: nextScore,
        streakShields: nextShields,
        dailyDate: state.today,
        dailyClaimedQuests: nextClaimed,
        lastSeenAt: updated.lastSeenAt,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Fallback local
    }
  }

  return { ok: true, profile: updated, quest };
}

/**
 * Mua vật phẩm trong Cửa hàng đổi thưởng (Point Shop)
 */
export async function purchaseShopItem(profile, itemId, customItemObj = null) {
  if (!profile) return { ok: false, error: 'Vui lòng đăng nhập để đổi thưởng.' };
  const item = SHOP_ITEMS.find((x) => x.id === itemId) || (customItemObj && customItemObj.id === itemId ? customItemObj : null);
  if (!item) return { ok: false, error: 'Vật phẩm không tồn tại.' };

  const owned = Array.isArray(profile.ownedItems) ? profile.ownedItems : [];
  if (!item.repeatable && owned.includes(item.id)) {
    return { ok: false, error: 'Bạn đã sở hữu vật phẩm này rồi.' };
  }

  const available = getAvailableShopPoints(profile);
  if (available < item.cost) {
    return { ok: false, error: `Chưa đủ điểm (cần ${item.cost}đ, hiện có ${available}đ).` };
  }

  const nextSpent = (Number(profile.spentPoints) || 0) + item.cost;
  const nextOwned = item.repeatable ? owned : Array.from(new Set([...owned, item.id]));
  const prevStickers = Array.isArray(profile.ownedStickers) ? profile.ownedStickers : [];
  const nextStickers = item.stickerId ? Array.from(new Set([...prevStickers, item.stickerId])) : prevStickers;
  const nextEquippedSticker = item.stickerId ? item.stickerId : profile.equippedSticker || '';
  const nextShields = (Number(profile.streakShields) || 0) + (item.id === 'item_streak_shield' ? 1 : 0);

  const draft = {
    ...profile,
    spentPoints: isAdminUser(profile) ? Number(profile.spentPoints) || 0 : nextSpent,
    ownedItems: nextOwned,
    ownedStickers: nextStickers,
    equippedSticker: nextEquippedSticker,
    customAvatar: item.image ? item.image : profile.customAvatar || '',
    streakShields: nextShields,
    // Tự động trang bị luôn nếu mua khung hoặc danh hiệu
    avatarFrame: item.frameId ? item.frameId : profile.avatarFrame || 'classic',
    customTitle: item.titleValue ? item.titleValue : profile.customTitle || '',
    lastSeenAt: Date.now(),
    updatedAt: Date.now(),
  };

  const badges = evaluateBadges(draft);
  const unlockedAchievements = evaluateAchievements(draft);
  const updated = { ...draft, badges, unlockedAchievements };
  saveLocalUser(updated);

  if (isFirebaseConfigured && db && profile.isGoogle) {
    try {
      const ref = doc(db, 'users', profile.uid);
      await updateDoc(ref, {
        spentPoints: updated.spentPoints,
        ownedItems: nextOwned,
        ownedStickers: nextStickers,
        equippedSticker: nextEquippedSticker,
        customAvatar: updated.customAvatar,
        streakShields: nextShields,
        avatarFrame: updated.avatarFrame,
        customTitle: updated.customTitle,
        badges,
        unlockedAchievements,
        lastSeenAt: updated.lastSeenAt,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Fallback local
    }
  }

  return { ok: true, profile: updated, item };
}

/**
 * Nhận thưởng Thành tựu (cộng điểm, tặng sticker mèo, mở khóa khung / danh hiệu / huy hiệu)
 */
export async function claimAchievementReward(profile, achievementId) {
  if (!profile) return { ok: false, error: 'Vui lòng đăng nhập để nhận thưởng.' };
  const ach = ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!ach) return { ok: false, error: 'Thành tựu không tồn tại.' };

  const unlocked = evaluateAchievements(profile);
  if (!unlocked.includes(achievementId)) {
    return { ok: false, error: 'Bạn chưa hoàn thành điều kiện mở khóa thành tựu này.' };
  }
  const claimed = Array.isArray(profile.claimedAchievements) ? profile.claimedAchievements : [];
  if (claimed.includes(achievementId)) {
    return { ok: false, error: 'Bạn đã nhận thưởng thành tựu này rồi.' };
  }

  const nextClaimed = [...claimed, achievementId];
  const nextScore = (Number(profile.score) || 0) + (ach.rewardPoints || 0);
  const prevStickers = Array.isArray(profile.ownedStickers) ? profile.ownedStickers : [];
  const nextStickers = ach.rewardStickerId
    ? Array.from(new Set([...prevStickers, ach.rewardStickerId]))
    : prevStickers;
  const prevOwned = Array.isArray(profile.ownedItems) ? profile.ownedItems : [];
  const nextOwned = ach.rewardItemId ? Array.from(new Set([...prevOwned, ach.rewardItemId])) : prevOwned;
  const prevBadges = Array.isArray(profile.badges) ? profile.badges : [];
  const nextBadges = ach.rewardBadgeId ? Array.from(new Set([...prevBadges, ach.rewardBadgeId])) : prevBadges;

  const draft = {
    ...profile,
    score: nextScore,
    ownedStickers: nextStickers,
    ownedItems: nextOwned,
    badges: nextBadges,
    unlockedAchievements: unlocked,
    claimedAchievements: nextClaimed,
    lastSeenAt: Date.now(),
    updatedAt: Date.now(),
  };

  const finalUnlocked = evaluateAchievements(draft);
  const finalBadges = evaluateBadges(draft);
  const updated = { ...draft, unlockedAchievements: finalUnlocked, badges: finalBadges };
  saveLocalUser(updated);

  if (isFirebaseConfigured && db && profile.isGoogle) {
    try {
      const ref = doc(db, 'users', profile.uid);
      await updateDoc(ref, {
        score: nextScore,
        ownedStickers: nextStickers,
        ownedItems: nextOwned,
        badges: finalBadges,
        unlockedAchievements: finalUnlocked,
        claimedAchievements: nextClaimed,
        lastSeenAt: updated.lastSeenAt,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Fallback local
    }
  }

  return { ok: true, profile: updated, achievement: ach };
}

/**
 * Trang bị hoặc gỡ Sticker Mèo hiển thị ở góc khung làm bài
 */
export async function equipCatSticker(profile, stickerId = '', customStickerObj = null) {
  if (!profile) return { ok: false, error: 'Vui lòng đăng nhập.' };
  const admin = isAdminUser(profile);
  const ownedStickers = Array.isArray(profile.ownedStickers) ? profile.ownedStickers : [];
  if (stickerId && !admin && !ownedStickers.includes(stickerId)) {
    return { ok: false, error: 'Bạn chưa sở hữu ảnh mèo này.' };
  }

  const stickerObj =
    CAT_STICKERS.find((s) => s.id === stickerId) ||
    (customStickerObj && customStickerObj.id === stickerId ? customStickerObj : null);
  const updated = {
    ...profile,
    equippedSticker: stickerId || '',
    ...(stickerObj?.image ? { customAvatar: stickerObj.image } : {}),
    lastSeenAt: Date.now(),
    updatedAt: Date.now(),
  };
  saveLocalUser(updated);

  if (isFirebaseConfigured && db && profile.isGoogle) {
    try {
      const ref = doc(db, 'users', profile.uid);
      await updateDoc(ref, {
        equippedSticker: updated.equippedSticker,
        ...(stickerObj?.image ? { customAvatar: stickerObj.image } : {}),
        lastSeenAt: updated.lastSeenAt,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Fallback local
    }
  }
  return { ok: true, profile: updated };
}

/**
 * Quyền Admin tối cao: Ban / Gỡ Ban & Reset điểm những tài khoản hack điểm xếp hạng
 */
export async function setUserBanStatusAsAdmin(targetUid, { banned = true, resetScore = false } = {}) {
  if (!targetUid) return { ok: false };
  const patch = {
    banned: Boolean(banned),
    bannedAt: banned ? Date.now() : null,
    ...(resetScore
      ? {
          score: 0,
          coopScore: 0,
          pkWins: 0,
          pkWinStreak: 0,
          bestPkWinStreak: 0,
        }
      : {}),
  };

  // Cập nhật bản cục bộ nếu có
  const map = getLocalLeaderboardMap();
  if (map[targetUid]) {
    map[targetUid] = { ...map[targetUid], ...patch };
    saveLocalLeaderboardMap(map);
  }
  const localMe = getLocalUser();
  if (localMe?.uid === targetUid) {
    saveLocalUser({ ...localMe, ...patch });
  }

  if (isFirebaseConfigured && db) {
    try {
      await updateDoc(doc(db, 'users', targetUid), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Fallback local
    }
  }
  return { ok: true };
}

/**
 * Ghi nhận kết quả Hợp sức nhóm (tối đa 5 người) -> cộng Điểm Rank Hợp Tác riêng (coopScore)
 */
export async function recordCoopResult(profile, { deltaCoopScore = 0, teamPassed = false }) {
  if (!profile) return null;
  const nextCoopScore = Math.max(0, (Number(profile.coopScore) || 0) + Math.max(0, Number(deltaCoopScore) || 0));
  const nextCoopGames = (Number(profile.coopGames) || 0) + 1;
  const nextCoopWins = (Number(profile.coopWins) || 0) + (teamPassed ? 1 : 0);

  const updated = {
    ...profile,
    coopScore: nextCoopScore,
    coopGames: nextCoopGames,
    coopWins: nextCoopWins,
    lastSeenAt: Date.now(),
    updatedAt: Date.now(),
  };
  saveLocalUser(updated);

  if (isFirebaseConfigured && db && profile.isGoogle) {
    try {
      const ref = doc(db, 'users', profile.uid);
      await setDoc(
        ref,
        {
          displayName: updated.displayName,
          email: updated.email || '',
          photoURL: updated.photoURL || '',
          customAvatar: updated.customAvatar || '',
          avatarFrame: updated.avatarFrame || 'classic',
          customTitle: updated.customTitle || '',
          coopScore: nextCoopScore,
          coopGames: nextCoopGames,
          coopWins: nextCoopWins,
          lastSeenAt: updated.lastSeenAt,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch {
      // Fallback local
    }
  }
  return updated;
}

export function subscribeLeaderboard(sortByField, callback) {
  const field =
    sortByField === 'studySeconds'
      ? 'studySeconds'
      : sortByField === 'coopScore'
        ? 'coopScore'
        : 'score';

  const mergeWithLocal = (cloudList) => {
    const byUid = new Map();
    for (const item of cloudList) {
      byUid.set(item.uid, item);
    }
    const localUser = getLocalUser();
    if (localUser?.uid) {
      const existing = byUid.get(localUser.uid);
      if (!existing) {
        byUid.set(localUser.uid, localUser);
      } else {
        // Ưu tiên điểm mới nhất nếu vừa chơi xong chưa kịp sync cloud
        byUid.set(localUser.uid, {
          ...existing,
          coopScore: Math.max(Number(existing.coopScore) || 0, Number(localUser.coopScore) || 0),
          coopGames: Math.max(Number(existing.coopGames) || 0, Number(localUser.coopGames) || 0),
          score: Math.max(Number(existing.score) || 0, Number(localUser.score) || 0),
        });
      }
    }
    return Array.from(byUid.values())
      .filter((u) => !u.banned)
      .sort((a, b) => (Number(b[field]) || 0) - (Number(a[field]) || 0));
  };

  if (isFirebaseConfigured && db) {
    // Với coopScore, lấy tối đa 100 users rồi sắp xếp client-side để không bỏ sót tài khoản chưa có trường coopScore
    const q =
      field === 'coopScore'
        ? query(collection(db, 'users'), limit(100))
        : query(collection(db, 'users'), orderBy(field, 'desc'), limit(50));
    return onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
      callback(mergeWithLocal(list).slice(0, 50));
    });
  }

  const emitLocal = () => {
    const map = getLocalLeaderboardMap();
    const list = Object.values(map)
      .filter((u) => !u.banned)
      .sort((a, b) => (b[field] || 0) - (a[field] || 0));
    callback(list);
  };

  emitLocal();
  window.addEventListener('storage', emitLocal);
  let ch = null;
  if (typeof BroadcastChannel !== 'undefined') {
    ch = new BroadcastChannel(CHANNEL_NAME);
    ch.onmessage = emitLocal;
  }
  return () => {
    window.removeEventListener('storage', emitLocal);
    if (ch) ch.close();
  };
}

/**
 * Dành riêng cho Admin: theo dõi toàn bộ danh sách người dùng, Gmail, số lượt truy cập và thời gian online
 */
export function subscribeAllUsersForAdmin(callback) {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, 'users'), orderBy('lastSeenAt', 'desc'), limit(200));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
        callback(list);
      },
      () => {
        // Fallback orderBy updatedAt nếu một số doc cũ chưa có lastSeenAt
        const fallbackQ = query(collection(db, 'users'), limit(200));
        onSnapshot(fallbackQ, (snap2) => {
          const list = snap2.docs
            .map((d) => ({ uid: d.id, ...d.data() }))
            .sort((a, b) => (Number(b.lastSeenAt) || 0) - (Number(a.lastSeenAt) || 0));
          callback(list);
        });
      }
    );
  }

  const map = getLocalLeaderboardMap();
  callback(Object.values(map).sort((a, b) => (Number(b.lastSeenAt) || 0) - (Number(a.lastSeenAt) || 0)));
  return () => {};
}
