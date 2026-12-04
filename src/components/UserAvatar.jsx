import { memo } from 'react';
import { PRESET_AVATARS, AVATAR_FRAMES, isAdminUser } from '../utils/rankSystem';

/**
 * Hiển thị Avatar của học viên (hỗ trợ ảnh tải lên, avatar Noel/học tập có sẵn, ảnh Google hoặc chữ cái đầu)
 * kèm khung viền trang trí phẳng.
 */
function UserAvatar({ user, size = 'md', className = '' }) {
  const sizeClasses = {
    xs: 'h-5 w-5 text-[10px] rounded-md',
    sm: 'h-8 w-8 text-xs rounded-lg',
    md: 'h-10 w-10 text-base rounded-xl',
    lg: 'h-14 w-14 text-2xl rounded-xl',
    xl: 'h-16 w-16 text-3xl rounded-2xl',
  };

  const sCls = sizeClasses[size] || sizeClasses.md;
  const frameObj =
    AVATAR_FRAMES.find((f) => f.id === user?.avatarFrame) ||
    (isAdminUser(user) ? AVATAR_FRAMES.find((f) => f.id === 'admin_royal') : AVATAR_FRAMES[0]);
  const ringCls = size === 'xs' ? 'border border-[#1E3528]' : frameObj?.ringClass || 'border-2 border-[#1E3528]';

  const custom = user?.customAvatar || '';
  const preset = custom.startsWith('preset:')
    ? PRESET_AVATARS.find((p) => `preset:${p.id}` === custom)
    : null;

  // 1. Ảnh tự tải lên (data URL), ảnh preset (/images/) hoặc ảnh từ Shop Admin (https://)
  if (custom.startsWith('data:image/') || custom.startsWith('/images/') || custom.startsWith('https://')) {
    return (
      <img
        src={custom}
        alt={user?.displayName || 'Avatar'}
        className={`shrink-0 bg-[#FAF7F0] object-cover ${sCls} ${ringCls} ${className}`}
      />
    );
  }

  // 2. Preset có sẵn (hình hoặc emoji)
  if (preset) {
    if (preset.type === 'image') {
      return (
        <img
          src={preset.value}
          alt={preset.label}
          className={`shrink-0 bg-[#FAF7F0] object-contain p-0.5 ${sCls} ${ringCls} ${className}`}
        />
      );
    }
    return (
      <div
        style={{ backgroundColor: preset.bg || '#1E3528' }}
        className={`flex shrink-0 items-center justify-center font-bold text-[#FAF7F0] select-none ${sCls} ${ringCls} ${className}`}
      >
        {preset.value}
      </div>
    );
  }

  // 3. Ảnh Google gốc
  if (user?.photoURL) {
    return (
      <img
        src={user.photoURL}
        alt={user.displayName || 'Avatar'}
        className={`shrink-0 object-cover ${sCls} ${ringCls} ${className}`}
      />
    );
  }

  // 4. Chữ cái đầu tên hiển thị
  return (
    <div
      className={`font-display flex shrink-0 items-center justify-center bg-[#1E3528] font-bold text-[#FAF7F0] select-none ${sCls} ${ringCls} ${className}`}
    >
      {user?.displayName?.charAt(0)?.toUpperCase() || 'H'}
    </div>
  );
}

export default memo(UserAvatar);
