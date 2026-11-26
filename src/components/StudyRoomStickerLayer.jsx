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

const BUILTIN_ROOM_STICKERS = [
  { id: 'room_ginger', label: 'Mèo Bánh Quy Thông', src: '/images/room_stickers/cat_gingerbread.png' },
  { id: 'room_santa_lick', label: 'Mèo Noel Lè Lưỡi', src: '/images/room_stickers/cat_santa_lick.png' },
  { id: 'room_tangerine', label: 'Mèo Quả Quýt', src: '/images/room_stickers/cat_tangerine.png' },
  { id: 'room_cat_tree', label: 'Mèo Cây Thông', src: '/images/noel/cat-mascot.png' },
  { id: 'room_tree', label: 'Cây Thông Noel', src: '/images/noel/christmas-tree.png?v=3' },
];

function getStorageKey(uid) {
  return `odauhoccunggioi_room_stickers_v1_${uid || 'guest'}`;
}

function loadStickers(uid) {
  try {
    const raw = localStorage.getItem(getStorageKey(uid));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveStickers(uid, list) {
  try {
    localStorage.setItem(getStorageKey(uid), JSON.stringify(list));
  } catch {
    // Ignore quota errors
  }
}

function compressUploadedSticker(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được ảnh.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      // Giữ nguyên GIF động nhỏ hơn 450KB
      if (file.type === 'image/gif' && file.size <= 450 * 1024) {
        resolve(dataUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxDim = 320;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        // Dùng PNG để giữ nền trong suốt nếu ảnh gốc có alpha
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => reject(new Error('File không phải ảnh hợp lệ.'));
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export default function StudyRoomStickerLayer({ user, isEditing, onFinishEdit }) {
  const uid = user?.uid || 'guest';
  const [stickers, setStickers] = useState(() => loadStickers(uid));
  const [selectedId, setSelectedId] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [showPicker, setShowPicker] = useState(true);
  const fileInputRef = useRef(null);
  const dragStateRef = useRef(null);

  // Đồng bộ lại khi đổi tài khoản
  useEffect(() => {
    setStickers(loadStickers(uid));
    setSelectedId(null);
  }, [uid]);

  // Lưu tự động vào localStorage
  useEffect(() => {
    saveStickers(uid, stickers);
  }, [uid, stickers]);

  // Danh sách sticker gợi ý (3 mèo mới + Noel + Mèo Meme đang sở hữu)
  const stickerPalette = useMemo(() => {
    const admin = isAdminUser(user);
    const owned = Array.isArray(user?.ownedStickers) ? user.ownedStickers : [];
    const shopCats = CAT_STICKERS.filter((s) => s.source === 'shop' && (admin || owned.includes(s.id))).map((s) => ({
      id: `shop_${s.id}`,
      label: s.name,
      src: s.image,
    }));
    return [...BUILTIN_ROOM_STICKERS, ...shopCats];
  }, [user]);

  const selectedSticker = useMemo(
    () => stickers.find((s) => s.id === selectedId) || null,
    [stickers, selectedId]
  );

  // Xử lý kéo thả mượt mà trên toàn viewport
  useEffect(() => {
    if (!isEditing) return undefined;

    const handleMove = (e) => {
      const drag = dragStateRef.current;
      if (!drag) return;
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const dxPct = ((e.clientX - drag.startX) / vw) * 100;
      const dyPct = ((e.clientY - drag.startY) / vh) * 100;
      const nextX = Math.max(2, Math.min(98, drag.origX + dxPct));
      const nextY = Math.max(6, Math.min(96, drag.origY + dyPct));

      setStickers((prev) =>
        prev.map((s) => (s.id === drag.id ? { ...s, xPct: nextX, yPct: nextY } : s))
      );
    };

    const handleUp = () => {
      dragStateRef.current = null;
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [isEditing]);

  const addStickerToCanvas = (src, label = 'Sticker') => {
    // Mặc định dán ở lề trái/phải xen kẽ cho đẹp giống phác thảo
    const isLeft = stickers.length % 2 === 0;
    const xPct = isLeft ? 7 + (stickers.length % 3) * 2 : 92 - (stickers.length % 3) * 2;
    const yPct = 26 + ((stickers.length * 14) % 52);
    const created = {
      id: `stk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      src,
      label,
      xPct,
      yPct,
      size: 130,
      rotation: isLeft ? -6 : 6,
      opacity: 0.95,
      flipX: false,
    };
    setStickers((prev) => [...prev, created]);
    setSelectedId(created.id);
  };

  const updateSelected = (patch) => {
    if (!selectedId) return;
    setStickers((prev) => prev.map((s) => (s.id === selectedId ? { ...s, ...patch } : s)));
  };

  const handleDuplicateSelected = () => {
    if (!selectedSticker) return;
    const copy = {
      ...selectedSticker,
      id: `stk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      xPct: Math.min(94, selectedSticker.xPct + 4),
      yPct: Math.min(92, selectedSticker.yPct + 4),
    };
    setStickers((prev) => [...prev, copy]);
    setSelectedId(copy.id);
  };

  const handleDeleteSelected = () => {
    if (!selectedId) return;
    setStickers((prev) => prev.filter((s) => s.id !== selectedId));
    setSelectedId(null);
  };

  const handleUploadFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    try {
      const dataUrl = await compressUploadedSticker(file);
      addStickerToCanvas(dataUrl, file.name.replace(/\.[^.]+$/, '') || 'Ảnh của bạn');
    } catch (err) {
      setUploadError(err?.message || 'Không thể tải ảnh này.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (!isEditing && stickers.length === 0) return null;

  return (
    <>
      {/* LỚP STICKER: Khi xem bình thường nằm SAU CHỮ (z-0, pointer-events-none); khi Edit nổi lên (z-45) để kéo thả */}
      <div
        className={`fixed inset-0 overflow-hidden ${
          isEditing ? 'z-[45] bg-[#1E3528]/15' : 'pointer-events-none z-0'
        }`}
        onPointerDown={(e) => {
          if (isEditing && e.target === e.currentTarget) {
            setSelectedId(null);
          }
        }}
      >
        {stickers.map((stk) => {
          const isSelected = isEditing && selectedId === stk.id;
          return (
            <div
              key={stk.id}
              onPointerDown={(e) => {
                if (!isEditing) return;
                e.stopPropagation();
                setSelectedId(stk.id);
                dragStateRef.current = {
                  id: stk.id,
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: stk.xPct,
                  origY: stk.yPct,
                };
              }}
              style={{
                left: `${stk.xPct}%`,
                top: `${stk.yPct}%`,
                width: `${stk.size}px`,
                opacity: stk.opacity,
                transform: `translate(-50%, -50%) rotate(${stk.rotation}deg) scaleX(${stk.flipX ? -1 : 1})`,
              }}
              className={`absolute select-none ${
                isEditing
                  ? `cursor-grab active:cursor-grabbing ${
                      isSelected
                        ? 'rounded-xl outline-2 outline-dashed outline-[#A61C1C] bg-[#F6CE46]/15'
                        : 'hover:outline-2 hover:outline-dashed hover:outline-[#1E3528]/60'
                    }`
                  : 'pointer-events-none'
              }`}
              title={isEditing ? 'Kéo để di chuyển • Bấm để chỉnh kích thước, xoay, độ mờ' : undefined}
            >
              <img
                src={stk.src}
                alt={stk.label}
                draggable={false}
                className="h-auto w-full object-contain drop-shadow-[0_3px_6px_rgba(30,53,40,0.2)]"
              />
            </div>
          );
        })}
      </div>

      {/* THANH CÔNG CỤ EDIT PHÒNG (nổi gọn ở đáy màn hình khi bật Edit Phòng) */}
      {isEditing && (
        <div className="fixed inset-x-0 bottom-3 z-[55] mx-auto w-[96%] max-w-3xl px-2">
          <div className="animate-modal-pop rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-3.5 shadow-[6px_6px_0px_#1E3528]">
            {/* Hàng trên: Tiêu đề + nút tải ảnh + nút Xong */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5C7A9] pb-2.5">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#1E3528] px-2.5 py-1 text-xs font-extrabold text-[#F6CE46]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Edit Phòng Ôn Tập ({stickers.length} sticker)
                </span>
                <span className="hidden text-[11px] font-semibold text-[#5C6352] sm:inline">
                  Kéo thả tự do • Lưu xong sticker tự lùi sau khung đề để không che chữ!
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
                  className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1E3528] bg-[#E5ECD8] px-2.5 py-1.5 text-xs font-extrabold text-[#1E3528] hover:bg-[#D7E3C3]"
                >
                  <Upload className="h-3.5 w-3.5 text-[#2E5A36]" />
                  <span>Tải ảnh từ máy</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPicker((p) => !p)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#D5C7A9] bg-[#EAE1CE] px-2.5 py-1.5 text-xs font-bold text-[#1E3528]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{showPicker ? 'Ẩn kho' : 'Kho sticker'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(null);
                    onFinishEdit?.();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1E3528] bg-[#A61C1C] px-3.5 py-1.5 text-xs font-black text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] hover:bg-[#8E1616]"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Lưu phòng</span>
                </button>
              </div>
            </div>

            {uploadError && (
              <p className="mt-2 text-xs font-bold text-[#A61C1C]">{uploadError}</p>
            )}

            {/* Thanh chỉnh sửa sticker đang chọn: Phóng to/Thu nhỏ, Xoay, Độ mờ (Transparent), Lật, Xóa */}
            {selectedSticker && (
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 rounded-xl border-2 border-[#D5C7A9] bg-[#F4EFE2] p-3 sm:grid-cols-3">
                <label className="flex flex-col gap-1 text-[11px] font-extrabold text-[#1E3528]">
                  <span className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1">
                      <Maximize2 className="h-3 w-3 text-[#4A5D23]" /> Kích thước
                    </span>
                    <span>{selectedSticker.size}px</span>
                  </span>
                  <input
                    type="range"
                    min={48}
                    max={360}
                    value={selectedSticker.size}
                    onChange={(e) => updateSelected({ size: Number(e.target.value) })}
                    className="accent-[#1E3528]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-[11px] font-extrabold text-[#1E3528]">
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
                    onChange={(e) => updateSelected({ rotation: Number(e.target.value) })}
                    className="accent-[#1E3528]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-[11px] font-extrabold text-[#1E3528]">
                  <span className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3 w-3 text-[#A61C1C]" /> Độ rõ (Transparent)
                    </span>
                    <span>{Math.round(selectedSticker.opacity * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={Math.round(selectedSticker.opacity * 100)}
                    onChange={(e) => updateSelected({ opacity: Number(e.target.value) / 100 })}
                    className="accent-[#A61C1C]"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-3">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateSelected({ flipX: !selectedSticker.flipX })}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#1E3528] bg-[#FAF7F0] px-2.5 py-1 text-[11px] font-bold text-[#1E3528] hover:bg-[#EAE1CE]"
                    >
                      <FlipHorizontal className="h-3.5 w-3.5" /> Lật ngang
                    </button>
                    <button
                      type="button"
                      onClick={handleDuplicateSelected}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#1E3528] bg-[#FAF7F0] px-2.5 py-1 text-[11px] font-bold text-[#1E3528] hover:bg-[#EAE1CE]"
                    >
                      <Copy className="h-3.5 w-3.5" /> Nhân bản
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteSelected}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#A61C1C] bg-[#F8E2E2] px-2.5 py-1 text-[11px] font-extrabold text-[#A61C1C] hover:bg-[#A61C1C] hover:text-[#FAF7F0]"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Xóa sticker này
                    </button>
                  </div>

                  {stickers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setStickers([]);
                        setSelectedId(null);
                      }}
                      className="text-[11px] font-bold text-[#A61C1C] underline hover:opacity-80"
                    >
                      Xóa sạch phòng
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Kho chọn nhanh Sticker có sẵn */}
            {showPicker && (
              <div className="mt-2.5 flex items-center gap-2 overflow-x-auto pb-1">
                {stickerPalette.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => addStickerToCanvas(item.src, item.label)}
                    className="group flex shrink-0 flex-col items-center gap-1 rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-1.5 transition hover:border-[#1E3528] hover:bg-[#EAE1CE]"
                    title={`Bấm để dán "${item.label}" vào phòng`}
                  >
                    <img
                      src={item.src}
                      alt={item.label}
                      className="h-11 w-11 rounded-lg object-contain transition group-hover:scale-110"
                    />
                    <span className="max-w-[68px] truncate text-[9.5px] font-bold text-[#1E3528]">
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
