import { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  LogOut,
  UserCheck,
  Info,
  ShieldCheck,
  Sparkles,
  Upload,
  Trash2,
  Users,
  Eye,
  Clock,
  Search,
  Lock,
  Check,
  Palette,
  UserCircle2,
  Ban,
  RotateCcw,
} from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';
import {
  signInWithGoogle,
  signInQuickLocal,
  updateUserProfileSettings,
  signOutProfile,
  getRankTier,
  getStudyLevel,
  STUDY_LEVELS,
  PRESET_AVATARS,
  AVATAR_FRAMES,
  PROFILE_CARD_THEMES,
  CUSTOM_TITLES,
  BADGE_DEFINITIONS,
  getDailyProgressState,
  formatStudyDuration,
  isAdminUser,
  subscribeAllUsersForAdmin,
  setUserBanStatusAsAdmin,
} from '../utils/rankSystem';
import { subscribeNoelWishes, deleteNoelWishAsAdmin } from '../utils/noelWishService';
import { subscribeGuestVisitorsForAdmin } from '../utils/visitorService';
import {
  subscribeQuestionReportsForAdmin,
  updateQuestionReportStatusAsAdmin,
  deleteQuestionReportAsAdmin,
} from '../utils/questionReportService';
import {
  subscribeChatReportsForAdmin,
  updateChatReportStatusAsAdmin,
  deleteChatReportAsAdmin,
  applyChatMute,
  getUserMuteStatus,
} from '../utils/socialService';
import UserAvatar from './UserAvatar';

// Nén ảnh avatar tải lên về 128x128 JPEG nhẹ (<15KB) để đồng bộ nhanh lên Firestore
function compressAvatarFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function formatLastSeen(ts) {
  if (!ts) return 'Chưa rõ';
  const diffSec = Math.max(0, Math.floor((Date.now() - Number(ts)) / 1000));
  if (diffSec < 600) return 'Đang online';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} phút trước`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} giờ trước`;
  return `${Math.floor(diffSec / 86400)} ngày trước`;
}

export default function AuthNameModal({ user, pendingActionLabel = '', initialTab = 'profile', onClose, onUserChange }) {
  const isAdmin = isAdminUser(user);
  const [activeTab, setActiveTab] = useState(
    initialTab === 'admin' && isAdmin ? 'admin' : 'profile'
  ); // 'profile' | 'customize' | 'admin'

  const [nameInput, setNameInput] = useState(user?.displayName || '');
  const [bioInput, setBioInput] = useState(user?.bio || '');
  const [majorInput, setMajorInput] = useState(user?.major || '');
  const [customAvatar, setCustomAvatar] = useState(user?.customAvatar || '');
  const [avatarFrame, setAvatarFrame] = useState(user?.avatarFrame || (isAdmin ? 'admin_royal' : 'classic'));
  const [cardTheme, setCardTheme] = useState(user?.cardTheme || 'cream');
  const [customTitle, setCustomTitle] = useState(user?.customTitle || '');

  const [loading, setLoading] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);
  const [adminGuests, setAdminGuests] = useState([]);
  const [adminReports, setAdminReports] = useState([]);
  const [adminChatReports, setAdminChatReports] = useState([]);

  // Dữ liệu quản trị riêng cho Admin
  const [adminUsers, setAdminUsers] = useState([]);
  const [adminWishes, setAdminWishes] = useState([]);
  const [adminSearch, setAdminSearch] = useState('');
  const [adminSubTab, setAdminSubTab] = useState('users'); // 'users' | 'wishes'

  useEffect(() => {
    if (!isAdmin || activeTab !== 'admin') return;
    const unsubUsers = subscribeAllUsersForAdmin(setAdminUsers);
    const unsubGuests = subscribeGuestVisitorsForAdmin(setAdminGuests);
    const unsubWishes = subscribeNoelWishes(setAdminWishes);
    const unsubReports = subscribeQuestionReportsForAdmin(setAdminReports);
    const unsubChatReports = subscribeChatReportsForAdmin(setAdminChatReports);
    return () => {
      if (unsubUsers) unsubUsers();
      if (unsubGuests) unsubGuests();
      if (unsubWishes) unsubWishes();
      if (unsubReports) unsubReports();
      if (unsubChatReports) unsubChatReports();
    };
  }, [isAdmin, activeTab]);

  const studyLevel = getStudyLevel(user?.studySeconds || 0);
  const tier = user ? getRankTier(user.score) : null;

  const previewUser = useMemo(
    () => ({
      ...(user || {}),
      displayName: nameInput.trim() || user?.displayName || 'Học viên mới',
      bio: bioInput,
      major: majorInput,
      customAvatar,
      avatarFrame,
      cardTheme,
      customTitle,
    }),
    [user, nameInput, bioInput, majorInput, customAvatar, avatarFrame, cardTheme, customTitle]
  );

  const activeCardStyle =
    PROFILE_CARD_THEMES.find((t) => t.id === cardTheme) || PROFILE_CARD_THEMES[0];

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const profile = await signInWithGoogle();
      setNameInput(profile.displayName || '');
      onUserChange(profile);
      if (profile.hasCustomName || pendingActionLabel) onClose(profile);
    } catch (err) {
      if (err?.message === 'FIREBASE_NOT_CONFIGURED') {
        setError('Chưa cấu hình Firebase. Bạn có thể đặt tên nhanh bên dưới để bắt đầu ngay!');
      } else if (err?.code === 'auth/unauthorized-domain' && window.location.hostname === '127.0.0.1') {
        setError(
          'Firebase chỉ cho phép đăng nhập Google trên tên miền "localhost" (không nhận 127.0.0.1). Hãy mở http://localhost:' +
            (window.location.port || '5173') +
            ' để đăng nhập Google nhé!'
        );
      } else if (err?.code === 'auth/popup-blocked') {
        setError('Trình duyệt đã chặn cửa sổ bật lên (Popup). Hãy cho phép Popup trên trang này rồi bấm lại nhé!');
      } else {
        setError('Không thể đăng nhập Google lúc này. Nếu muốn đấu với Bot trên máy này, bạn có thể đặt tên nhanh bên dưới.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUploadAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Vui lòng chọn tệp ảnh hợp lệ (JPG, PNG, WebP).');
      return;
    }
    setError('');
    try {
      const dataUrl = await compressAvatarFile(file);
      setCustomAvatar(dataUrl);
    } catch {
      setError('Không đọc được ảnh này. Hãy thử ảnh khác nhẹ hơn nhé.');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const clean = nameInput.trim();
    if (!clean) {
      setError('Vui lòng nhập tên hiển thị của bạn.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      let updated;
      if (user) {
        updated = await updateUserProfileSettings(user, {
          displayName: clean,
          bio: bioInput,
          major: majorInput,
          customAvatar,
          avatarFrame,
          cardTheme,
          customTitle,
        });
        onUserChange(updated);
        setSavedNotice(true);
        setTimeout(() => setSavedNotice(false), 2200);
      } else {
        updated = await signInQuickLocal(clean);
        onUserChange(updated);
        onClose(updated);
      }
    } catch {
      setError('Có lỗi khi lưu hồ sơ. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOutProfile();
    onUserChange(null);
    onClose(null);
  };

  // Thống kê cho Admin (gồm cả Tài khoản Google lẫn Khách truy cập ẩn danh)
  const adminStats = useMemo(() => {
    const now = Date.now();
    const totalUsers = adminUsers.length;
    const totalGuests = adminGuests.length;
    const userVisits = adminUsers.reduce((sum, u) => sum + Math.max(1, Number(u.visitCount) || 1), 0);
    const guestVisits = adminGuests.reduce((sum, g) => sum + Math.max(1, Number(g.visitCount) || 1), 0);
    const onlineUsers = adminUsers.filter((u) => u.lastSeenAt && now - Number(u.lastSeenAt) < 600000).length;
    const onlineGuests = adminGuests.filter((g) => g.lastSeenAt && now - Number(g.lastSeenAt) < 600000).length;
    const totalStudySec = adminUsers.reduce((sum, u) => sum + (Number(u.studySeconds) || 0), 0);
    return {
      totalUsers,
      totalGuests,
      userVisits,
      guestVisits,
      totalVisits: userVisits + guestVisits,
      onlineUsers,
      onlineGuests,
      onlineCount: onlineUsers + onlineGuests,
      totalStudySec,
    };
  }, [adminUsers, adminGuests]);

  const filteredAdminUsers = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    if (!q) return adminUsers;
    return adminUsers.filter(
      (u) =>
        String(u.displayName || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q)
    );
  }, [adminUsers, adminSearch]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#142018]/70 p-2.5 sm:p-4"
      onClick={() => onClose(null)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`animate-modal-pop relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] shadow-[6px_6px_0px_#1E3528] ${
          user ? 'max-w-2xl' : 'max-w-md'
        }`}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b-2 border-[#1E3528] bg-[#1E3528] px-5 py-4 text-[#FAF7F0]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-block rounded bg-[#A61C1C] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#FAF7F0]">
                {pendingActionLabel ? `Đăng nhập để vào ${pendingActionLabel}` : 'Hồ sơ học viên'}
              </span>
              {isAdmin && (
                <span className="inline-flex items-center gap-1 rounded border border-[#F6CE46] bg-[#F6CE46] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#1E3528]">
                  👑 ADMIN
                </span>
              )}
            </div>
            <h2 className="font-display mt-1.5 text-xl font-bold uppercase tracking-wider sm:text-2xl">
              {user ? 'Thông tin & Tùy chỉnh cá nhân' : 'Đăng nhập & Đặt tên'}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onClose(null)}
            className="rounded-lg border border-[#4A5D23] bg-[#294636] p-1.5 text-[#FAF7F0] transition hover:bg-[#A61C1C]"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Thanh chuyển tab khi đã đăng nhập */}
        {user && (
          <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-b border-[#D5C7A9] bg-[#EAE1CE] px-5 py-2.5">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                activeTab === 'profile'
                  ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                  : 'border-[#C8B99B] bg-[#FAF7F0] text-[#1E3528] hover:border-[#1E3528]'
              }`}
            >
              <UserCircle2 className="h-3.5 w-3.5" />
              Hồ sơ &amp; Avatar
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('customize')}
              className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                activeTab === 'customize'
                  ? 'border-[#1E3528] bg-[#4A5D23] text-[#FAF7F0]'
                  : 'border-[#C8B99B] bg-[#FAF7F0] text-[#1E3528] hover:border-[#4A5D23]'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              Trang trí &amp; Cấp độ
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                  activeTab === 'admin'
                    ? 'border-[#1E3528] bg-[#A61C1C] text-[#FAF7F0]'
                    : 'border-[#A61C1C] bg-[#F8E2E2] text-[#A61C1C] hover:bg-[#A61C1C] hover:text-[#FAF7F0]'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Quản trị Admin
              </button>
            )}
          </div>
        )}

        {/* Body cuộn mượt */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* CHƯA ĐĂNG NHẬP */}
          {!user && (
            <>
              <p className="mb-4 text-xs leading-relaxed text-[#5C6352]">
                {pendingActionLabel
                  ? `Bạn cần đăng nhập Google (đấu online khác máy) hoặc đặt tên nhanh trước khi mở ${pendingActionLabel}.`
                  : 'Lưu điểm ôn luyện, leo cấp độ theo thời gian học, đổi avatar & tham gia đấu PK / PvP cùng bạn bè.'}
              </p>

              <div className="mb-4">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleLogin}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl border-2 border-[#1E3528] bg-white px-4 py-2.5 text-sm font-bold text-[#1E3528] transition hover:bg-[#F4EFE2] disabled:opacity-60"
                >
                  <svg className="h-5 w-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                    <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
                    <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z" />
                    <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                  </svg>
                  Đăng nhập bằng Google (Đấu Online &amp; Đồng bộ)
                </button>

                {!isFirebaseConfigured && (
                  <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-[#D5C7A9] bg-[#EAE1CE] p-2.5 text-[11px] leading-relaxed text-[#3E4537]">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#A61C1C]" />
                    <span>Chưa cấu hình Firebase — hãy nhập tên nhanh bên dưới để bắt đầu.</span>
                  </div>
                )}

                <div className="my-4 flex items-center gap-3 text-xs text-[#7A806E]">
                  <div className="h-px flex-1 bg-[#D5C7A9]" />
                  <span>hoặc đặt tên nhanh (trên máy này)</span>
                  <div className="h-px flex-1 bg-[#D5C7A9]" />
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#1E3528]">
                    Tên hiển thị của bạn
                  </label>
                  <input
                    type="text"
                    maxLength={32}
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Ví dụ: beau, bí đè, Minh Bách Khoa..."
                    className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-3.5 py-2.5 text-sm text-[#1F241D] outline-none transition focus:border-[#1E3528]"
                  />
                </div>
                {error && <p className="text-xs font-bold text-[#A61C1C]">{error}</p>}
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1E3528] px-4 py-2.5 text-sm font-bold text-[#FAF7F0] transition hover:bg-[#15261C] disabled:opacity-60"
                >
                  <UserCheck className="h-4 w-4" />
                  Vào học ngay
                </button>
              </form>
            </>
          )}

          {/* ĐÃ ĐĂNG NHẬP — TAB 1 & TAB 2: HỒ SƠ & TRANG TRÍ */}
          {user && (activeTab === 'profile' || activeTab === 'customize') && (
            <form onSubmit={handleSaveProfile} className="space-y-5">
              {/* LIVE PREVIEW THẺ HỌC VIÊN */}
              <div
                className={`rounded-2xl border-2 p-4 shadow-[4px_4px_0px_#1E3528] transition-colors ${activeCardStyle.bg} ${activeCardStyle.border}`}
              >
                <div className="flex flex-wrap items-center gap-3.5">
                  <UserAvatar user={previewUser} size="xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`truncate text-lg font-extrabold ${activeCardStyle.text}`}>
                        {previewUser.displayName}
                      </span>
                      {isAdmin && (
                        <span className="rounded border border-[#1E3528] bg-[#F6CE46] px-2 py-0.5 text-[10px] font-black uppercase text-[#1E3528]">
                          👑 ADMIN
                        </span>
                      )}
                      <span className={`rounded border px-2 py-0.5 text-[10px] font-bold ${studyLevel.color}`}>
                        Lv.{studyLevel.level} • {studyLevel.badge} {studyLevel.title}
                      </span>
                      {tier && (
                        <span className={`rounded border px-2 py-0.5 text-[10px] font-bold ${tier.color}`}>
                          {tier.emoji} {tier.label}
                        </span>
                      )}
                    </div>

                    {(customTitle || majorInput) && (
                      <div className={`mt-1 flex flex-wrap items-center gap-2 text-xs font-bold ${activeCardStyle.sub}`}>
                        {customTitle && <span>✦ {customTitle}</span>}
                        {majorInput && <span className="opacity-85">• {majorInput}</span>}
                      </div>
                    )}

                    {bioInput && (
                      <p className={`mt-1 text-xs italic opacity-90 ${activeCardStyle.sub}`}>“{bioInput}”</p>
                    )}

                    <div className={`mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold ${activeCardStyle.sub}`}>
                      <span>Điểm: <strong>{user.score || 0}</strong></span>
                      <span>Thời gian học: <strong>{formatStudyDuration(user.studySeconds)}</strong></span>
                      <span>PK: <strong>{user.pkWins || 0}T – {user.pkLosses || 0}B</strong></span>
                      <span>Chuỗi: <strong>🔥 {getDailyProgressState(user).currentStreak} ngày</strong></span>
                      {user.email && <span className="opacity-80">({user.email})</span>}
                    </div>

                    {Array.isArray(user.badges) && user.badges.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {user.badges.map((bId) => {
                          const def = BADGE_DEFINITIONS.find((b) => b.id === bId);
                          if (!def) return null;
                          return (
                            <span
                              key={bId}
                              title={def.description}
                              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-extrabold ${def.color}`}
                            >
                              <span>{def.icon}</span>
                              <span>{def.name}</span>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Thanh tiến độ lên cấp theo thời gian học */}
                <div className="mt-3.5 border-t border-current/15 pt-3">
                  <div className={`mb-1 flex items-center justify-between text-[11px] font-bold ${activeCardStyle.sub}`}>
                    <span>
                      Tiến độ cấp độ: Lv.{studyLevel.level} {studyLevel.next ? `→ Lv.${studyLevel.next.level} (${studyLevel.next.title})` : '• Cấp tối đa 👑'}
                    </span>
                    <span>
                      {studyLevel.next
                        ? `Còn ${formatStudyDuration(studyLevel.remainingSeconds)} (${studyLevel.progressPercent}%)`
                        : '100%'}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#1E3528] bg-[#FAF7F0]">
                    <div
                      className="h-full bg-[#A61C1C] transition-all duration-300"
                      style={{ width: `${studyLevel.progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* NỘI DUNG TAB 1: HỒ SƠ & ĐỔI AVATAR */}
              {activeTab === 'profile' && (
                <div className="space-y-4">
                  {/* Chọn Avatar */}
                  <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#F4EFE2] p-4">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <label className="text-xs font-extrabold uppercase tracking-wide text-[#1E3528]">
                        Đổi ảnh đại diện (Avatar)
                      </label>
                      <div className="flex items-center gap-1.5">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleUploadAvatar}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1E3528] bg-white px-2.5 py-1 text-[11px] font-bold text-[#1E3528] transition hover:bg-[#EAE1CE]"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          Tải ảnh từ máy
                        </button>
                        {customAvatar && (
                          <button
                            type="button"
                            onClick={() => setCustomAvatar('')}
                            className="rounded-lg border border-[#C8B99B] bg-white px-2 py-1 text-[11px] font-bold text-[#5C6352] hover:border-[#A61C1C] hover:text-[#A61C1C]"
                          >
                            Dùng ảnh mặc định
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-6 gap-2 sm:grid-cols-6">
                      {PRESET_AVATARS.map((av) => {
                        const key = `preset:${av.id}`;
                        const active = customAvatar === key;
                        return (
                          <button
                            key={av.id}
                            type="button"
                            onClick={() => setCustomAvatar(key)}
                            title={av.label}
                            className={`flex h-12 flex-col items-center justify-center rounded-xl border-2 transition ${
                              active
                                ? 'border-[#A61C1C] bg-[#FAF7F0] scale-105 shadow-[2px_2px_0px_#A61C1C]'
                                : 'border-[#D5C7A9] bg-white hover:border-[#1E3528]'
                            }`}
                          >
                            {av.type === 'image' ? (
                              <img src={av.value} alt={av.label} className="h-9 w-9 object-contain" />
                            ) : (
                              <span
                                style={{ backgroundColor: av.bg }}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-base text-[#FAF7F0]"
                              >
                                {av.value}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Tên hiển thị, Khoa/Ngành, Tiểu sử */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#1E3528]">
                        Tên hiển thị / Biệt danh
                      </label>
                      <input
                        type="text"
                        maxLength={32}
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        placeholder="Nhập biệt danh..."
                        className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-3.5 py-2 text-sm text-[#1F241D] outline-none focus:border-[#1E3528]"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#1E3528]">
                        Khoa / Ngành (tùy chọn)
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={majorInput}
                        onChange={(e) => setMajorInput(e.target.value)}
                        placeholder="VD: KHMT, Cơ khí, Điện-ĐT..."
                        className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-3.5 py-2 text-sm text-[#1F241D] outline-none focus:border-[#1E3528]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#1E3528]">
                      Khẩu hiệu / Tiểu sử ngắn
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      value={bioInput}
                      onChange={(e) => setBioInput(e.target.value)}
                      placeholder="VD: Mục tiêu qua hết đại cương điểm A+, không gặp lại kỳ sau!"
                      className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-3.5 py-2 text-sm text-[#1F241D] outline-none focus:border-[#1E3528]"
                    />
                  </div>
                </div>
              )}

              {/* NỘI DUNG TAB 2: TRANG TRÍ THẺ, KHUNG AVATAR, DANH HIỆU & LỘ TRÌNH 10 CẤP */}
              {activeTab === 'customize' && (
                <div className="space-y-4">
                  {/* Khung viền Avatar */}
                  <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#F4EFE2] p-4">
                    <h4 className="mb-2.5 text-xs font-extrabold uppercase tracking-wide text-[#1E3528]">
                      Khung viền Avatar
                    </h4>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {AVATAR_FRAMES.map((frame) => {
                        const ownedShop = !frame.shopItemId || (Array.isArray(user?.ownedItems) && user.ownedItems.includes(frame.shopItemId));
                        const locked =
                          (frame.adminOnly && !isAdmin) ||
                          (!isAdmin && !ownedShop) ||
                          (!isAdmin && studyLevel.level < frame.minLevel);
                        const active = avatarFrame === frame.id;
                        return (
                          <button
                            key={frame.id}
                            type="button"
                            disabled={locked}
                            onClick={() => setAvatarFrame(frame.id)}
                            className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition ${
                              active
                                ? 'border-[#1E3528] bg-[#EAE1CE] text-[#1E3528]'
                                : locked
                                  ? 'cursor-not-allowed border-[#E2D8C3] bg-[#FAF7F0]/60 text-[#8A8F80]'
                                  : 'border-[#D5C7A9] bg-white text-[#1F241D] hover:border-[#4A5D23]'
                            }`}
                          >
                            <span className="truncate">{frame.label}</span>
                            {locked ? (
                              <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px]">
                                <Lock className="h-3 w-3" />
                                {frame.adminOnly ? 'Admin' : !ownedShop ? 'Shop' : `Lv.${frame.minLevel}`}
                              </span>
                            ) : active ? (
                              <Check className="h-3.5 w-3.5 shrink-0 text-[#2E5A36]" />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Màu nền thẻ hồ sơ */}
                  <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#F4EFE2] p-4">
                    <h4 className="mb-2.5 text-xs font-extrabold uppercase tracking-wide text-[#1E3528]">
                      Màu trang trí thẻ hồ sơ
                    </h4>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {PROFILE_CARD_THEMES.map((t) => {
                        const active = cardTheme === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setCardTheme(t.id)}
                            className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2 text-xs font-bold transition ${
                              active
                                ? 'border-[#A61C1C] bg-white text-[#1E3528] shadow-[2px_2px_0px_#A61C1C]'
                                : 'border-[#D5C7A9] bg-white text-[#3E4537] hover:border-[#1E3528]'
                            }`}
                          >
                            <span className={`h-4 w-4 shrink-0 rounded-md border border-[#1E3528] ${t.bg}`} />
                            <span className="truncate">{t.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Danh hiệu hiển thị */}
                  <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#F4EFE2] p-4">
                    <h4 className="mb-2.5 text-xs font-extrabold uppercase tracking-wide text-[#1E3528]">
                      Danh hiệu cá nhân (Mở khóa theo cấp độ)
                    </h4>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {CUSTOM_TITLES.map((ct) => {
                        const ownedShop = !ct.shopItemId || (Array.isArray(user?.ownedItems) && user.ownedItems.includes(ct.shopItemId));
                        const locked =
                          (ct.adminOnly && !isAdmin) ||
                          (!isAdmin && !ownedShop) ||
                          (!isAdmin && studyLevel.level < ct.minLevel);
                        const active = customTitle === ct.id;
                        return (
                          <button
                            key={ct.id || 'default'}
                            type="button"
                            disabled={locked}
                            onClick={() => setCustomTitle(ct.id)}
                            className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-left text-xs font-bold transition ${
                              active
                                ? 'border-[#1E3528] bg-[#EAE1CE] text-[#1E3528]'
                                : locked
                                  ? 'cursor-not-allowed border-[#E2D8C3] bg-[#FAF7F0]/60 text-[#8A8F80]'
                                  : 'border-[#D5C7A9] bg-white text-[#1F241D] hover:border-[#4A5D23]'
                            }`}
                          >
                            <span className="truncate">{ct.label}</span>
                            {locked ? (
                              <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px]">
                                <Lock className="h-3 w-3" />
                                {ct.adminOnly ? 'Admin' : !ownedShop ? 'Shop' : `Lv.${ct.minLevel}`}
                              </span>
                            ) : active ? (
                              <Check className="h-3.5 w-3.5 shrink-0 text-[#2E5A36]" />
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Lộ trình 10 cấp độ học tập */}
                  <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-4">
                    <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#1E3528]">
                      <Sparkles className="h-3.5 w-3.5 text-[#A61C1C]" />
                      Hệ thống 10 Cấp Độ Học Tập (Càng học lâu cấp càng cao)
                    </h4>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-2">
                      {STUDY_LEVELS.map((lv) => {
                        const reached = studyLevel.level >= lv.level;
                        return (
                          <div
                            key={lv.level}
                            className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-[11px] font-bold ${
                              reached
                                ? 'border-[#1E3528] bg-[#EAE1CE] text-[#1E3528]'
                                : 'border-[#E2D8C3] bg-white text-[#7A806E]'
                            }`}
                          >
                            <span className="truncate">
                              {lv.badge} Lv.{lv.level} • {lv.title}
                            </span>
                            <span className="shrink-0 font-mono text-[10px]">
                              {lv.minSeconds === 0 ? '0p' : formatStudyDuration(lv.minSeconds)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {error && <p className="text-xs font-bold text-[#A61C1C]">{error}</p>}

              {/* Thanh nút lưu & đăng xuất */}
              <div className="flex flex-wrap items-center gap-2 border-t border-[#D5C7A9] pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1E3528] px-4 py-2.5 text-sm font-bold text-[#FAF7F0] transition hover:bg-[#15261C] disabled:opacity-60"
                >
                  <UserCheck className="h-4 w-4" />
                  {savedNotice ? 'Đã lưu thay đổi! ✓' : 'Lưu hồ sơ & trang trí'}
                </button>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#A61C1C] bg-[#FAF7F0] px-3.5 py-2.5 text-xs font-bold text-[#A61C1C] transition hover:bg-[#A61C1C] hover:text-[#FAF7F0]"
                >
                  <LogOut className="h-4 w-4" />
                  Đăng xuất
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: BẢNG ĐIỀU KHIỂN ADMIN (CHỈ HIỆN VỚI duncar1804@gmail.com) */}
          {user && isAdmin && activeTab === 'admin' && (
            <div className="space-y-4">
              {/* Thống kê nhanh */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border-2 border-[#1E3528] bg-[#EAE1CE] p-3">
                  <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-[#4A5D23]">
                    <Users className="h-3.5 w-3.5" /> Tài khoản
                  </div>
                  <div className="font-display mt-1 text-2xl font-bold text-[#1E3528]">{adminStats.totalUsers}</div>
                  <div className="text-[10px] font-semibold text-[#5C6352]">{adminStats.userVisits} lượt vào</div>
                </div>
                <div className="rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] p-3">
                  <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-[#5C6352]">
                    <UserCircle2 className="h-3.5 w-3.5" /> Khách ẩn danh
                  </div>
                  <div className="font-display mt-1 text-2xl font-bold text-[#1E3528]">{adminStats.totalGuests}</div>
                  <div className="text-[10px] font-semibold text-[#5C6352]">{adminStats.guestVisits} lượt ghé</div>
                </div>
                <div className="rounded-xl border-2 border-[#1E3528] bg-[#F8E2E2] p-3">
                  <div className="flex items-center gap-1 text-[10px] font-extrabold uppercase text-[#A61C1C]">
                    <Eye className="h-3.5 w-3.5" /> Tổng lượt vào
                  </div>
                  <div className="font-display mt-1 text-2xl font-bold text-[#A61C1C]">{adminStats.totalVisits}</div>
                  <div className="text-[10px] font-semibold text-[#5C6352]">
                    {formatStudyDuration(adminStats.totalStudySec)} học
                  </div>
                </div>
                <div className="rounded-xl border-2 border-[#1E3528] bg-[#E2EFE4] p-3">
                  <div className="text-[10px] font-extrabold uppercase text-[#1E4620]">● Đang online</div>
                  <div className="font-display mt-1 text-2xl font-bold text-[#1E4620]">{adminStats.onlineCount}</div>
                  <div className="text-[10px] font-semibold text-[#1E4620]">
                    {adminStats.onlineUsers} TV • {adminStats.onlineGuests} khách
                  </div>
                </div>
              </div>

              {/* Chuyển mục Admin: Người dùng / Khách ẩn danh / Kiểm duyệt Lời chúc */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex flex-wrap rounded-xl border-2 border-[#1E3528] bg-[#EAE1CE] p-1">
                  <button
                    type="button"
                    onClick={() => setAdminSubTab('users')}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      adminSubTab === 'users' ? 'bg-[#1E3528] text-[#FAF7F0]' : 'text-[#1E3528]'
                    }`}
                  >
                    Gmail ({adminUsers.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminSubTab('guests')}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      adminSubTab === 'guests' ? 'bg-[#4A5D23] text-[#FAF7F0]' : 'text-[#1E3528]'
                    }`}
                  >
                    Khách ẩn danh ({adminGuests.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminSubTab('wishes')}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      adminSubTab === 'wishes' ? 'bg-[#A61C1C] text-[#FAF7F0]' : 'text-[#1E3528]'
                    }`}
                  >
                    Lời chúc ({adminWishes.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminSubTab('reports')}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      adminSubTab === 'reports' ? 'bg-[#D9821E] text-[#FAF7F0]' : 'text-[#1E3528]'
                    }`}
                  >
                    Báo lỗi đề ({adminReports.filter((r) => r.status !== 'resolved').length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminSubTab('chat_reports')}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                      adminSubTab === 'chat_reports' ? 'bg-[#8C1D1D] text-[#FAF7F0]' : 'text-[#1E3528]'
                    }`}
                  >
                    Chat / Gạ gẫm ({adminChatReports.filter((r) => r.status !== 'resolved').length})
                  </button>
                </div>

                {adminSubTab === 'users' && (
                  <div className="relative flex-1 sm:max-w-[230px]">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#5C6352]" />
                    <input
                      type="text"
                      value={adminSearch}
                      onChange={(e) => setAdminSearch(e.target.value)}
                      placeholder="Tìm tên hoặc Gmail..."
                      className="w-full rounded-lg border-2 border-[#C8B99B] bg-white py-1.5 pr-3 pl-8 text-xs text-[#1F241D] outline-none focus:border-[#1E3528]"
                    />
                  </div>
                )}
              </div>

              {/* Danh sách người dùng + Gmail + Lượt truy cập */}
              {adminSubTab === 'users' && (
                <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
                  {filteredAdminUsers.length === 0 ? (
                    <div className="rounded-xl border-2 border-dashed border-[#C8B99B] bg-[#F4EFE2] py-8 text-center text-xs text-[#5C6352]">
                      Không tìm thấy học viên nào phù hợp.
                    </div>
                  ) : (
                    filteredAdminUsers.map((u) => {
                      const uLevel = getStudyLevel(u.studySeconds || 0);
                      const lastSeenText = formatLastSeen(u.lastSeenAt);
                      const isOnline = lastSeenText === 'Đang online';
                      return (
                        <div
                          key={u.uid}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#D5C7A9] bg-white px-3.5 py-2.5"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <UserAvatar user={u} size="sm" />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="truncate text-xs font-extrabold text-[#1E3528]">
                                  {u.displayName || 'Học viên'}
                                </span>
                                {isAdminUser(u) && (
                                  <span className="rounded bg-[#F6CE46] px-1.5 py-0.5 text-[9px] font-black text-[#1E3528]">
                                    ADMIN
                                  </span>
                                )}
                                {u.banned && (
                                  <span className="rounded bg-[#A61C1C] px-1.5 py-0.5 text-[9px] font-black text-[#FAF7F0]">
                                    🚫 ĐÃ BAN BXH
                                  </span>
                                )}
                                {getUserMuteStatus(u).isMuted && (
                                  <span className="rounded bg-[#1E3528] px-1.5 py-0.5 text-[9px] font-black text-[#F6CE46]">
                                    🔇 CẤM CHAT
                                  </span>
                                )}
                                <span className={`rounded border px-1.5 py-0.5 text-[9.5px] font-bold ${uLevel.color}`}>
                                  Lv.{uLevel.level}
                                </span>
                              </div>
                              <div className="truncate text-[11px] font-medium text-[#5C6352]">
                                {u.email || 'Chưa lưu Gmail (tài khoản cũ / cục bộ)'}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 text-right text-[11px]">
                            <div>
                              <div className="font-extrabold text-[#A61C1C]">
                                {Math.max(1, Number(u.visitCount) || 1)} lượt vào
                              </div>
                              <div className={isOnline ? 'font-bold text-[#2E5A36]' : 'text-[#5C6352]'}>
                                {isOnline ? '● Đang online' : lastSeenText}
                              </div>
                            </div>
                            <div className="border-l border-[#D5C7A9] pl-2.5">
                              <div className="font-bold text-[#1E3528]">{u.score || 0}đ</div>
                              <div className="text-[#5C6352]">{formatStudyDuration(u.studySeconds)}</div>
                            </div>
                            {!isAdminUser(u) && (
                              <div className="flex items-center gap-1 border-l border-[#D5C7A9] pl-2.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setUserBanStatusAsAdmin(u.uid, { banned: !u.banned, resetScore: false })
                                  }
                                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-extrabold transition ${
                                    u.banned
                                      ? 'border-[#2E5A36] bg-[#E5ECD8] text-[#2E5A36] hover:bg-[#2E5A36] hover:text-[#FAF7F0]'
                                      : 'border-[#A61C1C] bg-[#F8E2E2] text-[#A61C1C] hover:bg-[#A61C1C] hover:text-[#FAF7F0]'
                                  }`}
                                  title={u.banned ? 'Gỡ Ban khỏi Bảng Xếp Hạng' : 'Ban tài khoản khỏi Bảng Xếp Hạng'}
                                >
                                  <Ban className="h-3 w-3" />
                                  <span>{u.banned ? 'Gỡ Ban' : 'Ban'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const muted = getUserMuteStatus(u).isMuted;
                                    applyChatMute(u.uid, {
                                      unmute: muted,
                                      durationMs: 24 * 3600 * 1000,
                                      reason: muted ? '' : 'Bị Admin cấm chat 24h',
                                    });
                                  }}
                                  className="rounded-md border border-[#1E3528] bg-[#FAF7F0] px-2 py-1 text-[10px] font-extrabold text-[#1E3528] hover:bg-[#1E3528] hover:text-[#F6CE46]"
                                  title="Cấm hoặc gỡ cấm chat người dùng này"
                                >
                                  {getUserMuteStatus(u).isMuted ? 'Gỡ cấm chat' : 'Cấm chat'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (window.confirm(`Reset toàn bộ điểm của "${u.displayName}" về 0đ và Ban khỏi BXH?`)) {
                                      setUserBanStatusAsAdmin(u.uid, { banned: true, resetScore: true });
                                    }
                                  }}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#1E3528] bg-[#EAE1CE] px-2 py-1 text-[10px] font-extrabold text-[#1E3528] transition hover:bg-[#1E3528] hover:text-[#FAF7F0]"
                                  title="Reset điểm hack về 0đ + Ban khỏi BXH"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  <span>0đ</span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* Danh sách khách truy cập ẩn danh (chưa đăng nhập Google) */}
              {adminSubTab === 'guests' && (
                <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
                  {adminGuests.length === 0 ? (
                    <div className="rounded-xl border-2 border-dashed border-[#C8B99B] bg-[#F4EFE2] py-8 text-center text-xs text-[#5C6352]">
                      Chưa ghi nhận lượt khách ẩn danh nào (nhớ Publish firestore.rules mới để đồng bộ Online).
                    </div>
                  ) : (
                    adminGuests.map((g, idx) => {
                      const lastSeenText = formatLastSeen(g.lastSeenAt);
                      const isOnline = lastSeenText === 'Đang online';
                      const shortTag = String(g.guestId || '').slice(-5).toUpperCase();
                      return (
                        <div
                          key={g.guestId || idx}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#D5C7A9] bg-white px-3.5 py-2.5"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#1E3528] bg-[#EAE1CE] text-sm">
                              👤
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-extrabold text-[#1E3528]">
                                  Khách ẩn danh #{shortTag}
                                </span>
                                <span className="rounded bg-[#E5ECD8] px-1.5 py-0.5 text-[9.5px] font-bold text-[#2E5A36]">
                                  {g.device || 'Trình duyệt'}
                                </span>
                              </div>
                              <div className="text-[10.5px] text-[#5C6352]">Chưa đăng nhập Google</div>
                            </div>
                          </div>

                          <div className="text-right text-[11px]">
                            <div className="font-extrabold text-[#A61C1C]">
                              {Math.max(1, Number(g.visitCount) || 1)} lượt ghé
                            </div>
                            <div className={isOnline ? 'font-bold text-[#2E5A36]' : 'text-[#5C6352]'}>
                              {isOnline ? '● Đang online' : lastSeenText}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* Danh sách Báo cáo Chat / Gạ gẫm & AI tự chặn */}
              {adminSubTab === 'chat_reports' && (
                <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
                  {adminChatReports.length === 0 ? (
                    <div className="rounded-xl border-2 border-dashed border-[#C8B99B] bg-[#F4EFE2] py-8 text-center text-xs text-[#5C6352]">
                      Chưa có báo cáo vi phạm chat / gạ gẫm nào.
                    </div>
                  ) : (
                    adminChatReports.map((rep) => {
                      const isResolved = rep.status === 'resolved';
                      return (
                        <div
                          key={rep.id}
                          className={`rounded-xl border-2 p-3 ${
                            isResolved ? 'border-[#B8C79C] bg-[#F4F8EC] opacity-80' : 'border-[#A61C1C]/60 bg-white'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="rounded bg-[#A61C1C] px-1.5 py-0.5 text-[10px] font-extrabold text-[#FAF7F0]">
                                  {rep.reason}
                                </span>
                                <span className="rounded bg-[#EAE1CE] px-1.5 py-0.5 text-[10px] font-bold text-[#1E3528]">
                                  {rep.source}
                                </span>
                                {isResolved && (
                                  <span className="rounded bg-[#E5ECD8] px-1.5 py-0.5 text-[10px] font-extrabold text-[#2E5A36]">
                                    ✓ Đã xử lý
                                  </span>
                                )}
                              </div>
                              <div className="mt-1 text-xs font-extrabold text-[#1E3528]">
                                Đối tượng: <span className="text-[#A61C1C]">{rep.accusedName}</span>
                              </div>
                              {rep.messageText && (
                                <div className="mt-1 rounded-lg border border-[#D5C7A9] bg-[#F4EFE2] px-2.5 py-1.5 text-xs italic text-[#1F241D]">
                                  “{rep.messageText}”
                                </div>
                              )}
                              {rep.detail && (
                                <p className="mt-1 text-[11px] font-semibold text-[#5C6352]">Ghi chú: {rep.detail}</p>
                              )}
                              <div className="mt-1 text-[10px] text-[#7A806E]">
                                Báo bởi: <strong>{rep.reporterName}</strong> • {formatLastSeen(rep.createdAt)}
                              </div>
                            </div>

                            <div className="flex shrink-0 flex-wrap items-center gap-1">
                              {rep.accusedUid && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      applyChatMute(rep.accusedUid, {
                                        durationMs: 24 * 3600 * 1000,
                                        reason: `Admin cấm chat 24h (${rep.reason})`,
                                      })
                                    }
                                    className="rounded-md border border-[#1E3528] bg-[#1E3528] px-2 py-1 text-[10px] font-extrabold text-[#F6CE46]"
                                  >
                                    Cấm 24h
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      applyChatMute(rep.accusedUid, {
                                        durationMs: 7 * 24 * 3600 * 1000,
                                        reason: `Admin cấm chat 7 ngày (${rep.reason})`,
                                      })
                                    }
                                    className="rounded-md border border-[#A61C1C] bg-[#A61C1C] px-2 py-1 text-[10px] font-extrabold text-[#FAF7F0]"
                                  >
                                    Cấm 7 ngày
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  updateChatReportStatusAsAdmin(rep.id, isResolved ? 'open' : 'resolved')
                                }
                                className="rounded-md border border-[#2E5A36] bg-[#E5ECD8] px-2 py-1 text-[10px] font-extrabold text-[#2E5A36]"
                              >
                                {isResolved ? 'Mở lại' : 'Xong ✓'}
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteChatReportAsAdmin(rep.id)}
                                className="rounded-md border border-[#A61C1C] bg-[#F8E2E2] p-1 text-[#A61C1C]"
                                title="Xóa báo cáo"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* Danh sách Báo lỗi câu hỏi từ cộng đồng */}
              {adminSubTab === 'reports' && (
                <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
                  {adminReports.length === 0 ? (
                    <div className="rounded-xl border-2 border-dashed border-[#C8B99B] bg-[#F4EFE2] py-8 text-center text-xs text-[#5C6352]">
                      Chưa có báo lỗi câu hỏi nào từ sinh viên.
                    </div>
                  ) : (
                    adminReports.map((rep) => {
                      const isResolved = rep.status === 'resolved';
                      return (
                        <div
                          key={rep.id}
                          className={`rounded-xl border-2 p-3 ${
                            isResolved ? 'border-[#B8C79C] bg-[#F4F8EC] opacity-80' : 'border-[#D5C7A9] bg-white'
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="rounded bg-[#1E3528] px-1.5 py-0.5 text-[10px] font-extrabold text-[#FAF7F0]">
                                  Câu {rep.questionNumber}
                                </span>
                                <span className="rounded bg-[#F8E2E2] px-1.5 py-0.5 text-[10px] font-extrabold text-[#A61C1C]">
                                  {rep.reason}
                                </span>
                                {isResolved && (
                                  <span className="rounded bg-[#E5ECD8] px-1.5 py-0.5 text-[10px] font-extrabold text-[#2E5A36]">
                                    ✓ Đã sửa
                                  </span>
                                )}
                              </div>
                              <div className="mt-1 text-[11px] font-bold text-[#1E3528]">
                                {rep.subjectName} • {rep.examTitle}
                              </div>
                              {rep.detail && (
                                <p className="mt-1 text-xs font-semibold text-[#A61C1C]">“{rep.detail}”</p>
                              )}
                              {rep.questionSnippet && (
                                <p className="mt-1 line-clamp-2 text-[10.5px] text-[#5C6352]">{rep.questionSnippet}</p>
                              )}
                              <div className="mt-1 text-[10px] text-[#7A806E]">
                                Báo bởi: <strong>{rep.reporterName}</strong> • {formatLastSeen(rep.createdAt)}
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuestionReportStatusAsAdmin(rep.id, isResolved ? 'open' : 'resolved')
                                }
                                className="rounded-md border border-[#2E5A36] bg-[#E5ECD8] px-2 py-1 text-[10px] font-extrabold text-[#2E5A36] hover:bg-[#2E5A36] hover:text-[#FAF7F0]"
                              >
                                {isResolved ? 'Mở lại' : 'Đã sửa ✓'}
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteQuestionReportAsAdmin(rep.id)}
                                className="rounded-md border border-[#A61C1C] bg-[#F8E2E2] p-1 text-[#A61C1C] hover:bg-[#A61C1C] hover:text-[#FAF7F0]"
                                title="Xóa báo lỗi này"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* Kiểm duyệt & Xóa lời chúc trên Cây Noel Ông Già Nô Ân */}
              {adminSubTab === 'wishes' && (
                <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
                  {adminWishes.map((w) => (
                    <div
                      key={w.id}
                      className="flex items-start justify-between gap-2.5 rounded-xl border-2 border-[#D5C7A9] bg-white p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-extrabold text-[#1E3528]">
                            {w.ornament} {w.author}
                          </span>
                          {w.authorEmail && (
                            <span className="text-[10px] text-[#5C6352]">({w.authorEmail})</span>
                          )}
                          <span className="rounded bg-[#F8E2E2] px-1.5 py-0.5 text-[10px] font-bold text-[#A61C1C]">
                            ❤️ {w.hearts}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#3E4537]">{w.text}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => deleteNoelWishAsAdmin(w.id)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border-2 border-[#A61C1C] bg-[#F8E2E2] px-2.5 py-1.5 text-[11px] font-extrabold text-[#A61C1C] transition hover:bg-[#A61C1C] hover:text-[#FAF7F0]"
                        title="Xóa lời chúc này khỏi Cây Noel"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Xóa
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
