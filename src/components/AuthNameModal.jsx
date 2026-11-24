import { useState } from 'react';
import { X, LogOut, UserCheck, Sparkles, Info } from 'lucide-react';
import { isFirebaseConfigured } from '../lib/firebase';
import {
  signInWithGoogle,
  signInQuickLocal,
  updateProfileDisplayName,
  signOutProfile,
  getRankTier,
  formatStudyDuration,
} from '../utils/rankSystem';

export default function AuthNameModal({ user, onClose, onUserChange }) {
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
      if (profile.hasCustomName) onClose();
    } catch (err) {
      if (err?.message === 'FIREBASE_NOT_CONFIGURED') {
        setError('Chưa cấu hình Firebase trong file .env. Bạn có thể tạo tên học viên ngay bên dưới để dùng thử!');
      } else {
        setError('Không thể đăng nhập Google lúc này. Vui lòng thử lại.');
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
      onClose();
    } catch {
      setError('Có lỗi khi lưu tên. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOutProfile();
    onUserChange(null);
    onClose();
  };

  const tier = user ? getRankTier(user.score) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-5">
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
            <Sparkles className="h-3.5 w-3.5" />
            Tài khoản &amp; Xếp hạng
          </span>
          <h2 className="mt-2 text-xl font-extrabold text-slate-900">
            {user ? 'Hồ sơ học viên' : 'Đăng nhập để lưu hạng & PK'}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Lưu điểm học bài, thời gian thi thử và tham gia phòng PK đối kháng 1v1 cùng bạn bè.
          </p>
        </div>

        {/* Nếu đã đăng nhập, hiển thị tóm tắt thành tích */}
        {user && (
          <div className="mb-5 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
            <div className="flex items-center gap-3">
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName} className="h-12 w-12 rounded-full border border-slate-200" />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-lg font-extrabold text-white">
                  {user.displayName?.charAt(0)?.toUpperCase() || 'H'}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate font-bold text-slate-900">{user.displayName}</span>
                  <span className={`rounded-full border px-2 py-0.5 text-[11px] font-bold ${tier.color}`}>
                    {tier.emoji} {tier.label}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-500">
                  <span>Điểm: <strong className="text-slate-800">{user.score || 0}</strong></span>
                  <span>Thi thử: <strong className="text-slate-800">{formatStudyDuration(user.studySeconds)}</strong></span>
                  <span>PK: <strong className="text-emerald-700">{user.pkWins || 0}T</strong> – <strong className="text-rose-600">{user.pkLosses || 0}B</strong></span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Nút Google Sign-In */}
        {!user && (
          <div className="mb-4">
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 shadow-xs transition hover:bg-slate-50 disabled:opacity-60"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/>
                <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"/>
                <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"/>
                <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/>
              </svg>
              Đăng nhập bằng Google
            </button>

            {!isFirebaseConfigured && (
              <div className="mt-2.5 flex items-start gap-2 rounded-xl bg-amber-50 p-2.5 text-[11px] leading-relaxed text-amber-900">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>
                  Để bật Google Login thật trên mạng, hãy dán khóa Firebase vào file <code>.env</code> (xem <code>.env.example</code>). Hiện tại bạn có thể đặt tên nhanh bên dưới để dùng ngay!
                </span>
              </div>
            )}

            <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
              <div className="h-px flex-1 bg-slate-200" />
              <span>hoặc đặt tên nhanh</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>
          </div>
        )}

        {/* Form đặt / đổi tên hiển thị */}
        <form onSubmit={handleSaveName} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              {user ? 'Đổi tên hiển thị trên Bảng xếp hạng' : 'Đặt tên hiển thị của bạn'}
            </label>
            <input
              type="text"
              maxLength={32}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Ví dụ: Minh Bách Khoa, Học bá K25..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
            >
              <UserCheck className="h-4 w-4" />
              {user ? 'Lưu tên mới' : 'Bắt đầu ngay'}
            </button>

            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-bold text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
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
