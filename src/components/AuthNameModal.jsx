import { useState } from 'react';
import { X, LogOut, UserCheck, Info } from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';
import {
  signInWithGoogle,
  signInQuickLocal,
  updateProfileDisplayName,
  signOutProfile,
  getRankTier,
  formatStudyDuration,
} from '../utils/rankSystem';

export default function AuthNameModal({ user, pendingActionLabel = '', onClose, onUserChange }) {
  const [nameInput, setNameInput] = useState(user?.displayName || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

  const handleSaveName = async (e) => {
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
        updated = await updateProfileDisplayName(user, clean);
      } else {
        updated = await signInQuickLocal(clean);
      }
      onUserChange(updated);
      onClose(updated);
    } catch {
      setError('Có lỗi khi lưu tên. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOutProfile();
    onUserChange(null);
    onClose(null);
  };

  const tier = user ? getRankTier(user.score) : null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#142018]/65 p-4">
      <div className="animate-modal-pop relative w-full max-w-md rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-6 shadow-[6px_6px_0px_#1E3528]">
        <button
          type="button"
          onClick={() => onClose(null)}
          className="absolute right-4 top-4 rounded-lg border border-[#D5C7A9] bg-[#F4EFE2] p-1.5 text-[#3E4537] transition hover:border-[#A61C1C] hover:text-[#A61C1C]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5 border-b border-[#D5C7A9] pb-4">
          <span className="inline-block rounded bg-[#A61C1C] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#FAF7F0]">
            {pendingActionLabel ? `Đăng nhập để vào ${pendingActionLabel}` : 'Hồ sơ học viên'}
          </span>
          <h2 className="font-display mt-2 text-2xl font-bold uppercase tracking-wide text-[#1E3528]">
            {user ? 'Thông tin tài khoản' : 'Đăng nhập & Đặt tên'}
          </h2>
          <p className="mt-1 text-xs text-[#5C6352]">
            {pendingActionLabel
              ? `Bạn cần đăng nhập Google (đấu online khác máy) hoặc đặt tên nhanh trước khi mở ${pendingActionLabel}.`
              : 'Lưu điểm ôn luyện, thời gian thi thử và tham gia đấu PK / PvP cùng bạn bè.'}
          </p>
        </div>

        {user && (
          <div className="mb-5 rounded-xl border-2 border-[#D5C7A9] bg-[#F4EFE2] p-4">
            <div className="flex items-center gap-3">
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName} className="h-12 w-12 rounded-lg border border-[#1E3528]" />
              ) : (
                <div className="font-display flex h-12 w-12 items-center justify-center rounded-lg bg-[#1E3528] text-lg font-bold text-[#FAF7F0]">
                  {user.displayName?.charAt(0)?.toUpperCase() || 'H'}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-bold text-[#1E3528]">{user.displayName}</span>
                  <span className={`rounded border px-2 py-0.5 text-[11px] font-bold ${tier.color}`}>
                    {tier.emoji} {tier.label}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-[#5C6352]">
                  <span>Điểm: <strong className="text-[#1E3528]">{user.score || 0}</strong></span>
                  <span>Thi thử: <strong className="text-[#1E3528]">{formatStudyDuration(user.studySeconds)}</strong></span>
                  <span>PK: <strong className="text-[#2E5A36]">{user.pkWins || 0}T</strong> – <strong className="text-[#A61C1C]">{user.pkLosses || 0}B</strong></span>
                </div>
              </div>
            </div>
          </div>
        )}

        {!user && (
          <div className="mb-4">
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border-2 border-[#1E3528] bg-white px-4 py-2.5 text-sm font-bold text-[#1E3528] transition hover:bg-[#F4EFE2] disabled:opacity-60"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
                <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"/>
                <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"/>
                <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
              </svg>
              Đăng nhập bằng Google (Đấu Online)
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
        )}

        <form onSubmit={handleSaveName} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-[#1E3528]">
              {user ? 'Đổi tên hiển thị' : 'Tên hiển thị của bạn'}
            </label>
            <input
              type="text"
              maxLength={32}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Ví dụ: Minh Bách Khoa, Học bá K25..."
              className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-3.5 py-2.5 text-sm text-[#1F241D] outline-none transition focus:border-[#1E3528]"
            />
          </div>

          {error && <p className="text-xs font-bold text-[#A61C1C]">{error}</p>}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1E3528] px-4 py-2.5 text-sm font-bold text-[#FAF7F0] transition hover:bg-[#15261C] disabled:opacity-60"
            >
              <UserCheck className="h-4 w-4" />
              {user ? 'Lưu tên mới' : 'Vào học ngay'}
            </button>

            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#A61C1C] bg-[#FAF7F0] px-3.5 py-2 text-xs font-bold text-[#A61C1C] transition hover:bg-[#A61C1C] hover:text-[#FAF7F0]"
              >
                <LogOut className="h-4 w-4" />
                Đăng xuất
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
