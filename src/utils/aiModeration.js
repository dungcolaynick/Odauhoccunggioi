// Bộ lọc AI phát hiện ngôn từ chửi thề, tục tĩu, quấy rối & gạ gẫm (tiếng Việt + tiếng Anh)
// Chuẩn hóa không dấu + leetspeak + tách ký tự lách luật (vd: "đ.m", "v l", "dmmmm")

function stripVietnameseTones(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function normalizeForScan(text) {
  const base = stripVietnameseTones(text)
    .replace(/[@4]/g, 'a')
    .replace(/[3]/g, 'e')
    .replace(/[1!|]/g, 'i')
    .replace(/[0]/g, 'o')
    .replace(/[$5]/g, 's')
    .replace(/[7]/g, 't')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Rút gọn ký tự lặp liên tiếp >= 3 lần (vd: "dmmmm" -> "dmm", "looon" -> "lon")
  const squashed = base.replace(/([a-z])\1{2,}/g, '$1$1');
  const singleSquashed = base.replace(/([a-z])\1+/g, '$1');
  // Phiên bản xóa hết khoảng trắng giữa các ký tự đơn lẻ (vd: "d u m a" -> "duma")
  const compact = singleSquashed.replace(/\s+/g, '');

  return { base, squashed, singleSquashed, compact };
}

// Danh sách từ/cụm từ tục tĩu & chửi thề (kiểm tra theo ranh giới từ để tránh báo nhầm từ bình thường)
const PROFANITY_WORD_PATTERNS = [
  /\b(dm|dmm|dmmm|dcm|dcmm|dkm|dkmm|duma|du ma|dit me|dit con me|dit cu|dit bo|dit|deo me|deo|vkl|vcl|vl|vlon|vai lon|cai lon|con cac|cu cac|cac|buoi|loz|l0z|lon|clmm|clm|cc|cdmm|djt|djtme|chich|xoac|ngu lon|mat day|cho de|oc cho|suc vat|thang cho|con cho|con di|thang di|cave|phò|pho)\b/i,
  /\b(fuck|fucking|fck|fuk|shit|bitch|asshole|dick|pussy|cock|whore|slut|motherfucker|mf|stfu|cunt|bastard|porn|hentai)\b/i,
];

// Biểu thức lách luật ghép chữ không dấu cách (chỉ dùng cho từ rõ ràng tránh false-positive)
const COMPACT_PROFANITY_PATTERNS = [
  /(ditme|ditconme|dumamay|conchode|vaicalon|cailon|concac|occho|sucvat|motherfucker|fuckyou)/i,
];

// Danh sách mẫu hành vi gạ gẫm / quấy rối tình dục
const HARASSMENT_PATTERNS = [
  /(gui anh nong|anh nong|anh 18\+|show hang|call sex|chat sex|ga gam|di khach san|di nha nghi|len giuong|lam tinh|ban dam|sugar baby|sugar daddy|fwb|ons|tim nguoi tinh|gui anh khoa than|khoa than|xem hang|chup nguc|chup mong)/i,
];

export function analyzeMessageSafety(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return { safe: true, severity: 'none', category: 'none', reason: '' };

  const { base, squashed, singleSquashed, compact } = normalizeForScan(text);

  // 1. Kiểm tra hành vi gạ gẫm / quấy rối (mức độ nghiêm trọng cao)
  for (const rx of HARASSMENT_PATTERNS) {
    if (rx.test(base) || rx.test(singleSquashed)) {
      return {
        safe: false,
        severity: 'severe',
        category: 'harassment',
        reason: 'AI phát hiện nội dung có dấu hiệu gạ gẫm / quấy rối không phù hợp môi trường học tập.',
      };
    }
  }

  // 2. Kiểm tra chửi thề / tục tĩu
  for (const rx of PROFANITY_WORD_PATTERNS) {
    if (rx.test(base) || rx.test(squashed) || rx.test(singleSquashed)) {
      return {
        safe: false,
        severity: 'profanity',
        category: 'profanity',
        reason: 'AI phát hiện ngôn từ chửi thề / tục tĩu. Tài khoản của bạn bị tạm cấm chat!',
      };
    }
  }

  for (const rx of COMPACT_PROFANITY_PATTERNS) {
    if (rx.test(compact)) {
      return {
        safe: false,
        severity: 'profanity',
        category: 'profanity',
        reason: 'AI phát hiện cố tình viết lách luật ngôn từ tục tĩu. Tài khoản bị tạm cấm chat!',
      };
    }
  }

  return { safe: true, severity: 'none', category: 'none', reason: '' };
}

/**
 * Tính thời lượng cấm chat tăng dần theo số lần vi phạm
 */
export function computeMuteDurationMs(nextViolationCount = 1, severity = 'profanity') {
  if (severity === 'severe') {
    return nextViolationCount >= 2 ? 7 * 24 * 3600 * 1000 : 24 * 3600 * 1000; // 24h -> 7 ngày
  }
  if (nextViolationCount <= 1) return 5 * 60 * 1000; // Lần 1: 5 phút
  if (nextViolationCount === 2) return 30 * 60 * 1000; // Lần 2: 30 phút
  return 24 * 3600 * 1000; // Lần 3+: 24 giờ
}

export function formatMuteRemaining(mutedUntil) {
  const rem = Math.max(0, Number(mutedUntil || 0) - Date.now());
  if (rem <= 0) return '';
  const totalSec = Math.ceil(rem / 1000);
  if (totalSec < 60) return `${totalSec} giây`;
  const mins = Math.ceil(totalSec / 60);
  if (mins < 60) return `${mins} phút`;
  const hrs = Math.ceil(mins / 60);
  if (hrs < 48) return `${hrs} giờ`;
  return `${Math.ceil(hrs / 24)} ngày`;
}
