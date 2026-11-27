import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Upload,
  Trash2,
  FlipHorizontal,
  Copy,
  RotateCw,
  Maximize2,
  Eye,
  Sparkles,
  Plus,
} from 'lucide-react';
import { CAT_STICKERS, isAdminUser } from '../utils/rankSystem';
import {
  MAX_COOP_STICKERS,
  upsertCoopSticker,
  removeCoopSticker,
  clearAllCoopStickers,
} from '../utils/coopService';

export const BUILTIN_COOP_STICKERS = [
  { id: 'coop_ginger', label: 'Mèo Bánh Quy', src: '/images/room_stickers/cat_gingerbread.png' },
  { id: 'coop_santa_lick', label: 'Mèo Noel Lè Lưỡi', src: '/images/room_stickers/cat_santa_lick.png' },
  { id: 'coop_tangerine', label: 'Mèo Quả Quýt', src: '/images/room_stickers/cat_tangerine.png' },
  { id: 'coop_cat_tree', label: 'Mèo Cây Thông', src: '/images/noel/cat-mascot.png' },
  { id: 'coop_santa', label: 'Ông Già Nô Ân', src: '/images/noel/santa-sleigh-only.png' },
  { id: 'coop_tree', label: 'Cây Thông Noel', src: '/images/noel/christmas-tree.png?v=3' },
];

export function useCoopStickerPalette(user) {
  return useMemo(() => {
    const admin = isAdminUser(user);
    const owned = Array.isArray(user?.ownedStickers) ? user.ownedStickers : [];
    const unlockedCats = CAT_STICKERS.filter((s) => admin || owned.includes(s.id)).map((s) => ({
      id: `cat_${s.id}`,
      label: s.name,
      src: s.image,
      animated: Boolean(s.animated),
    }));
    return [...BUILTIN_COOP_STICKERS, ...unlockedCats];
  }, [user]);
}

function compressCoopUploadedSticker(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được file ảnh.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        // Nén gọn <= 160px để đồng bộ real-time qua Firestore cực nhanh & nhẹ
        const maxDim = 160;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        let out = canvas.toDataURL('image/webp', 0.86);
        if (!out.startsWith('data:image/webp')) {
          out = canvas.toDataURL('image/png');
        }
        if (out.length > 90000) {
          out = canvas.toDataURL('image/jpeg', 0.78);
        }
        resolve(out);
      };
      img.onerror = () => reject(new Error('File tải lên không phải ảnh hợp lệ.'));
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export default function CoopStickerOverlay({
  room,
  activeUid,
  user,
  isHost,
  isEditing,
  hideStickers = false,
  onCloseEdit,
  containerRef,
}) {
  const palette = useCoopStickerPalette(user);
  const [selectedId, setSelectedId] = useState(null);
  const [showPicker, setShowPicker] = useState(true);
  const [statusError, setStatusError] = useState('');
  const [localDrafts, setLocalDrafts] = useState({});

  const fileInputRef = useRef(null);
  const dragRef = useRef(null);
  const syncTimerRef = useRef(null);

  const remoteStickers = useMemo(() => {
    const map = room?.stickers || {};
    return Object.values(map).sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  }, [room?.stickers]);

  const mergedStickers = useMemo(
    () => remoteStickers.map((stk) => (localDrafts[stk.id] ? { ...stk, ...localDrafts[stk.id] } : stk)),
    [remoteStickers, localDrafts]
  );

  const selectedSticker = useMemo(
    () => mergedStickers.find((s) => s.id === selectedId) || null,
    [mergedStickers, selectedId]
  );

  const canModifySticker = (stk) => {
    if (!stk) return false;
    return Boolean(isHost || stk.authorUid === activeUid || isAdminUser(user));
  };

  // Khi tắt chế độ chỉnh sửa thì bỏ chọn
  useEffect(() => {
    if (!isEditing) setSelectedId(null);
  }, [isEditing]);

  // Xử lý kéo thả sticker trong khung modal Phòng Hợp Sức
  useEffect(() => {
    if (!isEditing || !room?.code) return undefined;

    const handleMove = (e) => {
      const drag = dragRef.current;
      if (!drag) return;
      const box = containerRef?.current?.getBoundingClientRect();
      const cw = Math.max(1, box?.width || window.innerWidth);
      const ch = Math.max(1, box?.height || window.innerHeight);
      const dxPct = ((e.clientX - drag.startX) / cw) * 100;
      const dyPct = ((e.clientY - drag.startY) / ch) * 100;
      const nextX = Math.round(Math.max(4, Math.min(96, drag.origX + dxPct)) * 10) / 10;
      const nextY = Math.round(Math.max(6, Math.min(94, drag.origY + dyPct)) * 10) / 10;

      drag.latestPatch = { xPct: nextX, yPct: nextY };
      setLocalDrafts((prev) => ({
        ...prev,
        [drag.sticker.id]: { ...(prev[drag.sticker.id] || {}), xPct: nextX, yPct: nextY },
      }));
    };

    const handleUp = () => {
      const drag = dragRef.current;
      if (!drag) return;
      dragRef.current = null;
      if (drag.latestPatch) {
        const updated = { ...drag.sticker, ...drag.latestPatch };
        upsertCoopSticker({
          roomCode: room.code,
          isCloud: room.isCloud,
          sticker: updated,
        }).finally(() => {
          setLocalDrafts((prev) => {
            const copy = { ...prev };
            delete copy[drag.sticker.id];
            return copy;
          });
        });
      }
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [isEditing, room?.code, room?.isCloud, containerRef]);

  const handleAddSticker = async (src, label = 'Sticker') => {
    if (!room?.code) return;
    setStatusError('');
    if (mergedStickers.length >= MAX_COOP_STICKERS) {
      setStatusError(`Phòng Hợp sức tối đa ${MAX_COOP_STICKERS} sticker. Hãy xóa bớt trước khi dán thêm!`);
      return;
    }
    const idx = mergedStickers.length;
    const isLeft = idx % 2 === 0;
    const xPct = isLeft ? 10 + (idx % 3) * 6 : 86 - (idx % 3) * 6;
    const yPct = 22 + ((idx * 15) % 52);

    const created = {
      id: `cstk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      src,
      label,
      xPct,
      yPct,
      size: 96,
      rotation: isLeft ? -6 : 6,
      opacity: 0.92,
      flipX: false,
      authorUid: activeUid,
      authorName: user?.displayName || 'Đồng đội',
      createdAt: Date.now(),
    };

    try {
      await upsertCoopSticker({
        roomCode: room.code,
        isCloud: room.isCloud,
        sticker: created,
      });
      setSelectedId(created.id);
    } catch (err) {
      setStatusError(err?.message || 'Không thể dán sticker lúc này.');
    }
  };

  const handlePatchSelected = (patch, immediate = false) => {
    if (!selectedSticker || !room?.code || !canModifySticker(selectedSticker)) return;
    const nextSticker = { ...selectedSticker, ...patch };
    setLocalDrafts((prev) => ({
      ...prev,
      [selectedSticker.id]: { ...(prev[selectedSticker.id] || {}), ...patch },
    }));

    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    const pushUpdate = () => {
      upsertCoopSticker({
        roomCode: room.code,
        isCloud: room.isCloud,
        sticker: nextSticker,
      }).finally(() => {
        setLocalDrafts((prev) => {
          const copy = { ...prev };
          delete copy[nextSticker.id];
          return copy;
        });
      });
    };

    if (immediate) {
      pushUpdate();
    } else {
      syncTimerRef.current = setTimeout(pushUpdate, 200);
    }
  };

  const handleDuplicateSelected = async () => {
    if (!selectedSticker || !room?.code) return;
    setStatusError('');
    if (mergedStickers.length >= MAX_COOP_STICKERS) {
      setStatusError(`Phòng đã đạt tối đa ${MAX_COOP_STICKERS} sticker.`);
      return;
    }
    const copy = {
      ...selectedSticker,
      id: `cstk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      xPct: Math.min(92, selectedSticker.xPct + 5),
      yPct: Math.min(90, selectedSticker.yPct + 5),
      authorUid: activeUid,
      authorName: user?.displayName || 'Đồng đội',
      createdAt: Date.now(),
    };
    await upsertCoopSticker({ roomCode: room.code, isCloud: room.isCloud, sticker: copy });
    setSelectedId(copy.id);
  };

  const handleDeleteSelected = async () => {
    if (!selectedSticker || !room?.code || !canModifySticker(selectedSticker)) return;
    const targetId = selectedSticker.id;
    setSelectedId(null);
    await removeCoopSticker({ roomCode: room.code, isCloud: room.isCloud, stickerId: targetId });
  };

  const handleClearAll = async () => {
    if (!room?.code || !isHost) return;
    setSelectedId(null);
    await clearAllCoopStickers({ roomCode: room.code, isCloud: room.isCloud });
  };

  const handleUploadFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStatusError('');
    try {
      const dataUrl = await compressCoopUploadedSticker(file);
      await handleAddSticker(dataUrl, file.name.replace(/\.[^.]+$/, '') || 'Sticker tải lên');
    } catch (err) {
      setStatusError(err?.message || 'Không thể tải ảnh này.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (!isEditing && (hideStickers || mergedStickers.length === 0)) {
    return null;
  }

  return (
    <>
      {/* LỚP STICKER ĐỒNG BỘ REAL-TIME TRONG PHÒNG HỢP SỨC */}
      <div
        className={`absolute inset-0 overflow-hidden ${
          isEditing ? 'z-30 bg-[#142018]/20' : 'pointer-events-none z-20'
        }`}
        onPointerDown={(e) => {
          if (isEditing && e.target === e.currentTarget) {
            setSelectedId(null);
          }
        }}
      >
        {mergedStickers.map((stk) => {
          const editable = canModifySticker(stk);
          const isSelected = isEditing && selectedId === stk.id;

          return (
            <div
              key={stk.id}
              onPointerDown={(e) => {
                if (!isEditing) return;
                e.stopPropagation();
                setSelectedId(stk.id);
                if (!editable) return;
                dragRef.current = {
                  sticker: stk,
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: stk.xPct,
                  origY: stk.yPct,
                  latestPatch: null,
                };
              }}
              style={{
                left: `${stk.xPct}%`,
                top: `${stk.yPct}%`,
                width: `${stk.size || 96}px`,
                opacity: stk.opacity ?? 0.92,
                transform: `translate(-50%, -50%) rotate(${stk.rotation || 0}deg) scaleX(${stk.flipX ? -1 : 1})`,
              }}
              className={`absolute select-none ${
                isEditing
                  ? `${editable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'} ${
                      isSelected
                        ? 'rounded-xl outline-2 outline-dashed outline-[#A61C1C] bg-[#F6CE46]/20 p-0.5'
                        : 'hover:outline-2 hover:outline-dashed hover:outline-[#1E3528]/60'
                    }`
                  : 'pointer-events-none'
              }`}
              title={
                isEditing
                  ? editable
                    ? `Dán bởi ${stk.authorName} • Kéo để di chuyển`
                    : `Dán bởi ${stk.authorName}`
                  : undefined
              }
            >
              <img
                src={stk.src}
                alt={stk.label || 'Sticker'}
                draggable={false}
                className="block h-auto w-full object-contain drop-shadow-[0_3px_6px_rgba(20,32,24,0.28)]"
              />
              {isEditing && isSelected && (
                <span
                  style={{ transform: `scaleX(${stk.flipX ? -1 : 1})` }}
                  className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-[#1E3528] px-1.5 py-0.5 text-[9px] font-bold text-[#FAF7F0]"
                >
                  {stk.authorName}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* THANH CÔNG CỤ DÁN & CHỈNH SỬA STICKER TRONG PHÒNG HỢP SỨC */}
      {isEditing && (
        <div className="absolute inset-x-2 bottom-2 z-40 mx-auto max-w-2xl select-none">
          <div className="animate-modal-pop rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-3 shadow-[5px_5px_0px_#1E3528]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5C7A9] pb-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#1E3528] px-2.5 py-1 text-xs font-extrabold text-[#F6CE46]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Dán Sticker Đội ({mergedStickers.length}/{MAX_COOP_STICKERS})
                </span>
                <span className="hidden text-[11px] font-semibold text-[#5C6352] sm:inline">
                  Cả đội đều thấy trực tiếp • Xong thì bấm Lưu để làm đề tiếp!
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1E3528] bg-[#E5ECD8] px-2.5 py-1 text-[11px] font-extrabold text-[#1E3528] hover:bg-[#D7E3C3]"
                >
                  <Upload className="h-3 w-3 text-[#2E5A36]" />
                  <span>Tải ảnh</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPicker((p) => !p)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D5C7A9] bg-[#EAE1CE] px-2 py-1 text-[11px] font-bold text-[#1E3528]"
                >
                  <Plus className="h-3 w-3" />
                  <span>{showPicker ? 'Ẩn kho' : 'Kho sticker'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(null);
                    onCloseEdit?.();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1E3528] bg-[#A61C1C] px-3 py-1 text-[11px] font-black text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] hover:bg-[#8E1616]"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Xong</span>
                </button>
              </div>
            </div>

            {statusError && <p className="mt-1.5 text-xs font-bold text-[#A61C1C]">{statusError}</p>}

            {/* Chỉnh sửa sticker đang chọn */}
            {selectedSticker && canModifySticker(selectedSticker) && (
              <div className="mt-2 grid grid-cols-1 gap-2 rounded-xl border border-[#D5C7A9] bg-[#F4EFE2] p-2.5 sm:grid-cols-3">
                <label className="flex flex-col gap-0.5 text-[10.5px] font-extrabold text-[#1E3528]">
                  <span className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1">
                      <Maximize2 className="h-3 w-3 text-[#4A5D23]" /> Kích thước
                    </span>
                    <span>{selectedSticker.size}px</span>
                  </span>
                  <input
                    type="range"
                    min={44}
                    max={220}
                    value={selectedSticker.size}
                    onChange={(e) => handlePatchSelected({ size: Number(e.target.value) })}
                    className="accent-[#1E3528]"
                  />
                </label>

                <label className="flex flex-col gap-0.5 text-[10.5px] font-extrabold text-[#1E3528]">
                  <span className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1">
                      <RotateCw className="h-3 w-3 text-[#4A5D23]" /> Xoay góc
                    </span>
                    <span>{selectedSticker.rotation}°</span>
                  </span>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={selectedSticker.rotation}
                    onChange={(e) => handlePatchSelected({ rotation: Number(e.target.value) })}
                    className="accent-[#1E3528]"
                  />
                </label>

                <label className="flex flex-col gap-0.5 text-[10.5px] font-extrabold text-[#1E3528]">
                  <span className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3 w-3 text-[#A61C1C]" /> Độ rõ
                    </span>
                    <span>{Math.round((selectedSticker.opacity ?? 0.92) * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    value={Math.round((selectedSticker.opacity ?? 0.92) * 100)}
                    onChange={(e) => handlePatchSelected({ opacity: Number(e.target.value) / 100 })}
                    className="accent-[#A61C1C]"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-3">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => handlePatchSelected({ flipX: !selectedSticker.flipX }, true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#1E3528] bg-[#FAF7F0] px-2 py-1 text-[10.5px] font-bold text-[#1E3528] hover:bg-[#EAE1CE]"
                    >
                      <FlipHorizontal className="h-3 w-3" /> Lật ngang
                    </button>
                    <button
                      type="button"
                      onClick={handleDuplicateSelected}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#1E3528] bg-[#FAF7F0] px-2 py-1 text-[10.5px] font-bold text-[#1E3528] hover:bg-[#EAE1CE]"
                    >
                      <Copy className="h-3 w-3" /> Nhân bản
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteSelected}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#A61C1C] bg-[#F8E2E2] px-2 py-1 text-[10.5px] font-extrabold text-[#A61C1C] hover:bg-[#A61C1C] hover:text-[#FAF7F0]"
                    >
                      <Trash2 className="h-3 w-3" /> Xóa sticker
                    </button>
                  </div>

                  {isHost && mergedStickers.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="text-[10.5px] font-bold text-[#A61C1C] underline hover:opacity-80"
                    >
                      Đội trưởng: Xóa sạch sticker phòng
                    </button>
                  )}
                </div>
              </div>
            )}

            {selectedSticker && !canModifySticker(selectedSticker) && (
              <div className="mt-2 flex items-center justify-between rounded-xl border border-[#D5C7A9] bg-[#F4EFE2] px-3 py-1.5 text-[11px] font-semibold text-[#5C6352]">
                <span>
                  Sticker do <strong className="text-[#1E3528]">{selectedSticker.authorName}</strong> dán (chỉ người dán hoặc Đội trưởng chỉnh sửa được).
                </span>
              </div>
            )}

            {/* Kho chọn nhanh Sticker */}
            {showPicker && (
              <div className="mt-2 flex items-center gap-2 overflow-x-auto pb-1">
                {palette.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleAddSticker(item.src, item.label)}
                    className="group relative flex shrink-0 flex-col items-center gap-1 rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-1.5 transition hover:border-[#1E3528] hover:bg-[#EAE1CE]"
                    title={`Bấm để dán "${item.label}" lên phòng Hợp sức`}
                  >
                    {item.animated && (
                      <span className="absolute right-1 top-1 z-10 rounded bg-[#A61C1C] px-1 text-[8px] font-black text-[#FAF7F0]">
                        GIF
                      </span>
                    )}
                    <img
                      src={item.src}
                      alt={item.label}
                      className="h-10 w-10 rounded-lg object-contain transition group-hover:scale-110"
                    />
                    <span className="max-w-[64px] truncate text-[9px] font-bold text-[#1E3528]">
                      {item.label}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
