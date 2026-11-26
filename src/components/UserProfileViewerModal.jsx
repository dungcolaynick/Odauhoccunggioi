import React, { useState } from 'react';
import { X, ZoomIn, Clock, Swords, Trophy, Flame, Users } from 'lucide-react';
import UserAvatar from './UserAvatar';
import {
  PROFILE_CARD_THEMES,
  BADGE_DEFINITIONS,
  CAT_STICKERS,
  PRESET_AVATARS,
  getRankTier,
  getCoopRankTier,
  getStudyLevel,
  isAdminUser,
  formatStudyDuration,
} from '../utils/rankSystem';

function resolveZoomableAvatarSrc(user) {
  const custom = String(user?.customAvatar || '').trim();
  if (custom.startsWith('data:image/') || custom.startsWith('http') || custom.startsWith('/')) {
    return { type: 'image', src: custom };
  }
  if (custom.startsWith('preset:')) {
    const presetId = custom.replace('preset:', '');
    const preset = PRESET_AVATARS.find((p) => p.id === presetId);
    if (preset) {
      if (preset.type === 'image') return { type: 'image', src: preset.value };
      return { type: 'emoji', value: preset.value, bg: preset.bg || '#1E3528' };
    }
  }
  if (user?.photoURL) {
    return { type: 'image', src: user.photoURL };
  }
  return {
    type: 'initial',
    value: (user?.displayName || 'H').trim().charAt(0).toUpperCase(),
    bg: '#4A5D23',
  };
}

export default function UserProfileViewerModal({ targetUser, onClose }) {
  const [zoomAvatar, setZoomAvatar] = useState(false);
  if (!targetUser) return null;

  const isAdmin = isAdminUser(targetUser);
  const studyLevel = getStudyLevel(targetUser.studySeconds || 0);
  const tier = getRankTier(targetUser.score || 0);
  const coopTier = getCoopRankTier(targetUser.coopScore || 0);
  const cardStyle =
    PROFILE_CARD_THEMES.find((t) => t.id === targetUser.cardTheme) || PROFILE_CARD_THEMES[0];
  const badges = isAdmin
    ? BADGE_DEFINITIONS.map((b) => b.id)
    : Array.isArray(targetUser.badges)
      ? targetUser.badges
      : [];
  const equippedSticker = CAT_STICKERS.find((s) => s.id === targetUser.equippedSticker);
  const zoomMedia = resolveZoomableAvatarSrc(targetUser);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#142018]/75 p-3 sm:p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-pop relative w-full max-w-lg overflow-hidden rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] shadow-[6px_6px_0px_#1E3528]"
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b-2 border-[#1E3528] bg-[#1E3528] px-5 py-3 text-[#FAF7F0]">
          <div className="flex items-center gap-2">
            <span className="font-display text-base font-bold uppercase tracking-wider">
              Hồ Sơ Học Viên
            </span>
            {isAdmin && (
              <span className="rounded border border-[#F6CE46] bg-[#F6CE46] px-1.5 py-0.5 text-[9.5px] font-black text-[#1E3528]">
                👑 ADMIN
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#D5C7A9]/40 bg-[#FAF7F0]/10 p-1 text-[#FAF7F0] transition hover:bg-[#A61C1C]"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[82vh] space-y-4 overflow-y-auto p-5">
          {/* Thẻ Học Viên tùy chỉnh của người đó */}
          <div
            className={`rounded-2xl border-2 p-4 shadow-[4px_4px_0px_#1E3528] ${cardStyle.bg} ${cardStyle.border}`}
          >
            <div className="flex flex-wrap items-center gap-4">
              {/* Bấm vào ảnh đại diện để phóng to */}
              <button
                type="button"
                onClick={() => setZoomAvatar(true)}
                className="group relative shrink-0 cursor-zoom-in rounded-xl focus:outline-none"
                title="Bấm để phóng to ảnh đại diện"
              >
                <UserAvatar user={targetUser} size="xl" />
                <span className="absolute -bottom-1.5 -right-1.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#1E3528] bg-[#F6CE46] text-[#1E3528] shadow-sm transition group-hover:scale-110">
                  <ZoomIn className="h-3.5 w-3.5" />
                </span>
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className={`truncate text-lg font-extrabold ${cardStyle.text}`}>
                    {targetUser.displayName || 'Học viên'}
                  </h3>
                  <span className={`rounded border px-2 py-0.5 text-[10px] font-bold ${studyLevel.color}`}>
                    Lv.{studyLevel.level} • {studyLevel.badge} {studyLevel.title}
                  </span>
                </div>

                {(targetUser.customTitle || targetUser.major) && (
                  <div className={`mt-1 flex flex-wrap items-center gap-2 text-xs font-bold ${cardStyle.sub}`}>
                    {targetUser.customTitle && <span>✦ {targetUser.customTitle}</span>}
                    {targetUser.major && <span className="opacity-85">• {targetUser.major}</span>}
                  </div>
                )}

                {targetUser.bio ? (
                  <p className={`mt-1.5 text-xs italic leading-relaxed opacity-90 ${cardStyle.sub}`}>
                    “{targetUser.bio}”
                  </p>
                ) : (
                  <p className={`mt-1 text-[11px] opacity-65 ${cardStyle.sub}`}>
                    Chưa viết khẩu hiệu cá nhân.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-3 text-right text-[10px] font-bold opacity-75">
              <span className={cardStyle.sub}>💡 Bấm vào ảnh đại diện để phóng to xem rõ</span>
            </div>
          </div>

          {/* Thông số thành tích */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#F4EFE2] p-2.5 text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-extrabold uppercase text-[#A61C1C]">
                <Trophy className="h-3 w-3" /> Điểm XH
              </div>
              <div className="font-display mt-0.5 text-lg font-bold text-[#A61C1C]">
                {targetUser.score || 0}đ
              </div>
              <div className="text-[10px] font-bold text-[#5C6352]">
                {tier.emoji} {tier.label}
              </div>
            </div>

            <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#F4EFE2] p-2.5 text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-extrabold uppercase text-[#2E5A36]">
                <Users className="h-3 w-3" /> Hợp Tác
              </div>
              <div className="font-display mt-0.5 text-lg font-bold text-[#2E5A36]">
                {targetUser.coopScore || 0}đ
              </div>
              <div className="truncate text-[10px] font-bold text-[#5C6352]">
                {coopTier.emoji} {coopTier.label}
              </div>
            </div>

            <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#F4EFE2] p-2.5 text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-extrabold uppercase text-[#1E3528]">
                <Clock className="h-3 w-3" /> Giờ học
              </div>
              <div className="font-display mt-0.5 text-lg font-bold text-[#1E3528]">
                {formatStudyDuration(targetUser.studySeconds || 0)}
              </div>
              <div className="text-[10px] font-bold text-[#5C6352]">
                <Flame className="mr-0.5 inline h-3 w-3 text-[#D9531E]" />
                {targetUser.currentStreak || 0} ngày
              </div>
            </div>

            <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#F4EFE2] p-2.5 text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] font-extrabold uppercase text-[#4A5D23]">
                <Swords className="h-3 w-3" /> PK 1v1
              </div>
              <div className="font-display mt-0.5 text-lg font-bold text-[#1E3528]">
                {targetUser.pkWins || 0}T - {targetUser.pkLosses || 0}B
              </div>
              <div className="text-[10px] font-bold text-[#5C6352]">
                Hòa: {targetUser.pkDraws || 0}
              </div>
            </div>
          </div>

          {/* Mèo đồng hành đang trang bị (nếu có) */}
          {equippedSticker && (
            <div className="flex items-center gap-3 rounded-xl border-2 border-[#D5C7A9] bg-[#F4EFE2] p-3">
              <img
                src={equippedSticker.image}
                alt={equippedSticker.name}
                className="h-12 w-12 shrink-0 rounded-xl border-2 border-[#1E3528] bg-white object-cover"
              />
              <div className="min-w-0">
                <div className="text-[10px] font-extrabold uppercase text-[#4A5D23]">Mèo đồng hành</div>
                <div className="text-xs font-extrabold text-[#1E3528]">{equippedSticker.name}</div>
                <div className="truncate text-[11px] italic text-[#5C6352]">“{equippedSticker.quote}”</div>
              </div>
            </div>
          )}

          {/* Huy hiệu đã đạt */}
          <div>
            <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#1E3528]">
              Huy hiệu đã mở khóa ({badges.length})
            </h4>
            {badges.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[#C8B99B] bg-[#F4EFE2] py-3 text-center text-xs text-[#5C6352]">
                Chưa mở khóa huy hiệu nào.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {badges.map((bId) => {
                  const def = BADGE_DEFINITIONS.find((b) => b.id === bId);
                  if (!def) return null;
                  return (
                    <span
                      key={bId}
                      title={def.description}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-extrabold ${def.color}`}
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
      </div>

      {/* LIGHTBOX PHÓNG TO ẢNH ĐẠI DIỆN */}
      {zoomAvatar && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 p-4"
          onClick={(e) => {
            e.stopPropagation();
            setZoomAvatar(false);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-pop relative flex max-w-md flex-col items-center rounded-2xl border-2 border-[#F6CE46] bg-[#1E3528] p-4 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setZoomAvatar(false)}
              className="absolute -right-3 -top-3 flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#FAF7F0] bg-[#A61C1C] text-[#FAF7F0] shadow-md hover:bg-[#8E1616]"
              aria-label="Đóng phóng to"
            >
              <X className="h-4 w-4" />
            </button>

            {zoomMedia.type === 'image' ? (
              <img
                src={zoomMedia.src}
                alt={targetUser.displayName}
                className="max-h-[70vh] w-full max-w-[360px] rounded-xl border-2 border-[#FAF7F0] bg-[#FAF7F0] object-contain"
              />
            ) : (
              <div
                style={{ backgroundColor: zoomMedia.bg }}
                className="flex h-64 w-64 items-center justify-center rounded-2xl border-2 border-[#FAF7F0] text-8xl font-extrabold text-[#FAF7F0]"
              >
                {zoomMedia.value}
              </div>
            )}

            <div className="mt-3 text-center">
              <div className="text-sm font-extrabold text-[#FAF7F0]">{targetUser.displayName}</div>
              {targetUser.customTitle && (
                <div className="text-xs font-bold text-[#F6CE46]">✦ {targetUser.customTitle}</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
