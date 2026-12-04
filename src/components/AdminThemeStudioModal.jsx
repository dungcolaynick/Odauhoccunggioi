import { useState, useMemo, useRef } from 'react';
import {
  X,
  Palette,
  Sparkles,
  Image as ImageIcon,
  Eye,
  Upload,
  RotateCcw,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Cat,
  Trees,
  Home,
  Trash2,
} from 'lucide-react';
import {
  PRESET_THEMES,
  PARTICLE_OPTIONS,
  CARD_DECOR_OPTIONS,
  mergeThemeWithBase,
} from '../themes/themeTemplates';
import {
  listAllEventThemes,
  compressThemeAssetFile,
  saveSiteThemeAsAdmin,
} from '../utils/themeService';
import { isAdminUser } from '../utils/rankSystem';

const STUDIO_TABS = [
  { id: 'events', label: '1. Sự kiện & Bố cục', icon: Sparkles },
  { id: 'background', label: '2. Nền & Hiệu ứng', icon: ImageIcon },
  { id: 'banner_cat', label: '3. Banner & Bé Mèo', icon: Cat },
  { id: 'center_shrine', label: '4. Cây & Miếu / Thẻ', icon: Trees },
];

function AssetImageField({
  label,
  hint = '',
  value = '',
  onChange,
  maxWidth = 960,
  maxHeight = 960,
  defaultHintUrl = '',
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrMsg('');
    try {
      const compressed = await compressThemeAssetFile(file, {
        maxWidth,
        maxHeight,
        maxDataUrlLength: 200000,
      });
      onChange(compressed);
    } catch (err) {
      setErrMsg(err?.message || 'Không thể xử lý ảnh này.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="text-xs font-extrabold text-[#1E3528]">{label}</label>
          {hint && <p className="text-[11px] text-[#5C6352]">{hint}</p>}
        </div>

        <div className="flex items-center gap-1.5">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFile}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1E3528] bg-[#EAE1CE] px-2.5 py-1 text-[11px] font-extrabold text-[#1E3528] hover:bg-[#DFD3BA] disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" />
            {uploading ? 'Đang nén...' : 'Tải ảnh lên'}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              className="rounded-lg border border-[#A61C1C] bg-[#F8E2E2] px-2 py-1 text-[11px] font-bold text-[#A61C1C] hover:bg-[#A61C1C] hover:text-[#FAF7F0]"
              title="Xóa ảnh này"
            >
              Xóa
            </button>
          )}
        </div>
      </div>

      <div className="mt-2 flex items-center gap-2.5">
        {value ? (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#C8B99B] bg-white p-1">
            <img src={value} alt={label} className="max-h-full max-w-full object-contain" />
          </div>
        ) : (
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-dashed border-[#C8B99B] bg-[#F4EFE2] text-[10px] font-bold text-[#7A806E]">
            Trống
          </div>
        )}

        <input
          type="text"
          value={value.startsWith('data:') ? '[Đã nhúng ảnh tải lên]' : value}
          onChange={(e) => {
            if (!e.target.value.startsWith('[Đã nhúng')) {
              onChange(e.target.value);
            }
          }}
          placeholder={defaultHintUrl || 'Hoặc dán link https://... / đường dẫn /images/...'}
          className="min-w-0 flex-1 rounded-lg border border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs text-[#1F241D] outline-none focus:border-[#1E3528]"
        />
      </div>

      {errMsg && <p className="mt-1.5 text-[11px] font-bold text-[#A61C1C]">{errMsg}</p>}
    </div>
  );
}

export default function AdminThemeStudioModal({
  user,
  publishedThemeState,
  previewThemeState,
  onSetPreviewState,
  onPublishedSuccess,
  onClose,
}) {
  const isAdmin = isAdminUser(user);
  const [draftState, setDraftState] = useState(() =>
    JSON.parse(JSON.stringify(previewThemeState || publishedThemeState))
  );
  const [editingEventId, setEditingEventId] = useState(
    () => (previewThemeState || publishedThemeState)?.activeEventId || 'noel'
  );
  const [activeTab, setActiveTab] = useState('events');
  const [newEventName, setNewEventName] = useState('');
  const [newEventBase, setNewEventBase] = useState('tet');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState({ type: '', text: '' });

  const allThemes = useMemo(() => listAllEventThemes(draftState), [draftState]);
  const currentTheme = allThemes[editingEventId] || allThemes.noel || PRESET_THEMES.noel;

  const payloadKB = useMemo(() => {
    try {
      return Math.round(new Blob([JSON.stringify(draftState)]).size / 1024);
    } catch {
      return 0;
    }
  }, [draftState]);

  if (!isAdmin) return null;

  const updateCurrentTheme = (updater) => {
    setDraftState((prev) => {
      const themesMap = listAllEventThemes(prev);
      const curr = themesMap[editingEventId] || PRESET_THEMES.noel;
      const updated = typeof updater === 'function' ? updater(curr) : mergeThemeWithBase(curr, updater);
      return {
        ...prev,
        customThemes: {
          ...(prev.customThemes || {}),
          [editingEventId]: updated,
        },
      };
    });
  };

  const handleSelectActiveEvent = (id) => {
    setEditingEventId(id);
    setDraftState((prev) => ({ ...prev, activeEventId: id }));
  };

  const handleCreateCustomEvent = (e) => {
    e.preventDefault();
    const cleanedName = newEventName.trim();
    if (!cleanedName) return;
    const slug = cleanedName
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || `event_${Date.now()}`;
    const uniqueId = allThemes[slug] ? `${slug}_${Date.now().toString().slice(-4)}` : slug;
    const base = PRESET_THEMES[newEventBase] || PRESET_THEMES.tet;
    const created = mergeThemeWithBase(base, {
      id: uniqueId,
      basePresetId: base.id,
      name: cleanedName,
      badge: cleanedName,
    });

    setDraftState((prev) => ({
      ...prev,
      activeEventId: uniqueId,
      customThemes: {
        ...(prev.customThemes || {}),
        [uniqueId]: created,
      },
    }));
    setEditingEventId(uniqueId);
    setNewEventName('');
    setNotice({
      type: 'success',
      text: `Đã tạo mẫu sự kiện "${cleanedName}". Giờ bạn có thể chỉnh hình nền & các thành phần rồi bấm Lưu!`,
    });
  };

  const handleDeleteCustomEvent = (id) => {
    if (PRESET_THEMES[id]) return;
    setDraftState((prev) => {
      const nextCustom = { ...(prev.customThemes || {}) };
      delete nextCustom[id];
      const nextActive = prev.activeEventId === id ? 'noel' : prev.activeEventId;
      return {
        ...prev,
        activeEventId: nextActive,
        customThemes: nextCustom,
      };
    });
    if (editingEventId === id) setEditingEventId('noel');
  };

  const handleResetEvent = () => {
    const baseKey = currentTheme.basePresetId && PRESET_THEMES[currentTheme.basePresetId]
      ? currentTheme.basePresetId
      : PRESET_THEMES[editingEventId]
        ? editingEventId
        : 'noel';
    setDraftState((prev) => {
      const nextCustom = { ...(prev.customThemes || {}) };
      if (PRESET_THEMES[editingEventId]) {
        delete nextCustom[editingEventId];
      } else {
        nextCustom[editingEventId] = mergeThemeWithBase(PRESET_THEMES[baseKey], {
          id: editingEventId,
          basePresetId: baseKey,
          name: currentTheme.name,
        });
      }
      return { ...prev, customThemes: nextCustom };
    });
    setNotice({
      type: 'success',
      text: `Đã khôi phục thông số gốc của "${currentTheme.name}" (chưa xuất bản).`,
    });
  };

  const handlePreviewOnly = () => {
    onSetPreviewState(draftState);
    setNotice({
      type: 'success',
      text: 'Đang bật chế độ XEM THỬ trên máy của bạn (người khác chưa thấy). Bấm "Lưu & Áp dụng toàn web" khi ưng ý!',
    });
  };

  const handlePublish = async () => {
    setBusy(true);
    setNotice({ type: '', text: '' });
    try {
      const saved = await saveSiteThemeAsAdmin(user, draftState);
      onSetPreviewState(null);
      onPublishedSuccess?.(saved);
      setNotice({
        type: 'success',
        text: `Đã xuất bản giao diện "${allThemes[saved.activeEventId]?.name || saved.activeEventId}" cho toàn bộ người dùng!`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err?.message || 'Không thể lưu cấu hình giao diện.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#142018]/75 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-pop flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-2 border-[#1E3528] bg-[#F4EFE2] shadow-[8px_8px_0px_#1E3528]"
      >
        {/* Header Studio */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#1E3528] bg-[#1E3528] px-5 py-3.5 text-[#FAF7F0]">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#F6CE46] bg-[#A61C1C] text-[#F6CE46]">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold uppercase tracking-wide">
                Admin Studio — Tùy Biến Giao Diện & Sự Kiện
              </h2>
              <p className="text-xs text-[#EAE1CE]">
                Tách riêng từng thành phần (Nền, Banner, Mèo, Cây, Miếu) để dễ dàng đổi qua Noel, Tết, Valentine...
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#FAF7F0]/30 bg-white/10 p-1.5 text-[#FAF7F0] hover:bg-[#A61C1C]"
            aria-label="Đóng Studio giao diện"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Thanh Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b-2 border-[#D5C7A9] bg-[#EAE1CE] px-4 py-2.5">
          {STUDIO_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                  active
                    ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0] shadow-[2px_2px_0px_#A61C1C]'
                    : 'border-[#C8B99B] bg-[#FAF7F0] text-[#1E3528] hover:border-[#1E3528]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Nội dung chính */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {notice.text && (
            <div
              className={`flex items-start gap-2 rounded-xl border-2 px-3.5 py-2.5 text-xs font-bold ${
                notice.type === 'error'
                  ? 'border-[#A61C1C] bg-[#F8E2E2] text-[#A61C1C]'
                  : 'border-[#2E5A36] bg-[#E5ECD8] text-[#1E3528]'
              }`}
            >
              {notice.type === 'error' ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2E5A36]" />
              )}
              <span>{notice.text}</span>
            </div>
          )}

          {/* TAB 1: CHỌN & TẠO SỰ KIỆN */}
          {activeTab === 'events' && (
            <div className="space-y-4">
              <div className="rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] p-4">
                <h3 className="font-display text-sm font-bold uppercase text-[#1E3528]">
                  Chọn sự kiện đang bật trên toàn web
                </h3>
                <p className="mt-0.5 text-xs text-[#5C6352]">
                  Bấm vào bất kỳ sự kiện nào để chọn kích hoạt & chỉnh sửa chi tiết từng thành phần của sự kiện đó.
                </p>

                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {Object.values(allThemes).map((item) => {
                    const isActive = draftState.activeEventId === item.id;
                    const isCustom = !PRESET_THEMES[item.id];
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border-2 p-3 transition ${
                          isActive
                            ? 'border-[#1E3528] bg-[#E5ECD8] shadow-[3px_3px_0px_#1E3528]'
                            : 'border-[#D5C7A9] bg-[#F4EFE2] hover:border-[#1E3528]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectActiveEvent(item.id)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        >
                          <span
                            className="h-8 w-8 shrink-0 rounded-lg border-2 border-[#1E3528]"
                            style={{ backgroundColor: item.headerBanner?.bgColor || item.colors?.pageBg || '#1E3528' }}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-extrabold text-[#1E3528]">
                                {item.name}
                              </span>
                              {isActive && (
                                <span className="rounded bg-[#A61C1C] px-1.5 py-0.5 text-[9px] font-black uppercase text-[#FAF7F0]">
                                  Đang chọn
                                </span>
                              )}
                            </div>
                            <span className="block truncate text-[11px] text-[#5C6352]">
                              {item.layoutMode === 'clean_grid'
                                ? 'Bố cục gọn gàng (Không banner)'
                                : `Bố cục 3 cột • ${item.shrine?.title || 'Có miếu điều ước'}`}
                            </span>
                          </div>
                        </button>

                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomEvent(item.id)}
                            className="rounded-lg border border-[#A61C1C] bg-[#F8E2E2] p-1.5 text-[#A61C1C] hover:bg-[#A61C1C] hover:text-[#FAF7F0]"
                            title="Xóa sự kiện tùy chỉnh này"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Tạo sự kiện mới hoàn toàn */}
              <form
                onSubmit={handleCreateCustomEvent}
                className="rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] p-4"
              >
                <h3 className="font-display text-sm font-bold uppercase text-[#1E3528]">
                  + Tạo mẫu sự kiện mới (Trung Thu, Halloween, 20/11...)
                </h3>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={newEventName}
                    onChange={(e) => setNewEventName(e.target.value)}
                    placeholder="Tên sự kiện mới (VD: Trung Thu Trăng Rằm)..."
                    className="min-w-[210px] flex-1 rounded-xl border-2 border-[#C8B99B] bg-white px-3 py-2 text-xs font-semibold text-[#1F241D] outline-none focus:border-[#1E3528]"
                  />
                  <select
                    value={newEventBase}
                    onChange={(e) => setNewEventBase(e.target.value)}
                    className="rounded-xl border-2 border-[#C8B99B] bg-white px-3 py-2 text-xs font-bold text-[#1E3528] outline-none focus:border-[#1E3528]"
                  >
                    <option value="tet">Kế thừa khung Tết</option>
                    <option value="noel">Kế thừa khung Noel</option>
                    <option value="valentine">Kế thừa khung Valentine</option>
                    <option value="default">Kế thừa khung Mặc định</option>
                  </select>
                  <button
                    type="submit"
                    disabled={!newEventName.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E3528] bg-[#4A5D23] px-4 py-2 text-xs font-extrabold text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] hover:bg-[#3A4A1B] disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                    Tạo ngay
                  </button>
                </div>
              </form>

              {/* Kiểu bố cục */}
              <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-extrabold text-[#1E3528]">Kiểu bố cục trang chủ cho "{currentTheme.name}"</span>
                    <p className="text-[11px] text-[#5C6352]">
                      Chọn "3 cột sự kiện" để hiện Cây/Linh vật ở giữa & Miếu điều ước góc phải, hoặc "Lưới phẳng" cho ngày thường.
                    </p>
                  </div>
                  <div className="inline-flex rounded-lg border-2 border-[#1E3528] bg-[#EAE1CE] p-0.5">
                    {[
                      { id: 'seasonal_3col', label: '3 cột sự kiện' },
                      { id: 'clean_grid', label: 'Lưới phẳng' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateCurrentTheme((c) => ({ ...c, layoutMode: opt.id }))}
                        className={`rounded px-3 py-1 text-xs font-bold transition ${
                          currentTheme.layoutMode === opt.id
                            ? 'bg-[#1E3528] text-[#FAF7F0]'
                            : 'text-[#3E4537] hover:text-[#1E3528]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HÌNH NỀN TOÀN TRANG & HIỆU ỨNG RƠI */}
          {activeTab === 'background' && (
            <div className="space-y-4">
              <AssetImageField
                label="Hình nền toàn trang web (Page Background)"
                hint="Tải ảnh nền Tết, Valentine, hoa văn... hoặc dán link ảnh. Để trống nếu chỉ muốn dùng nền màu kem trơn."
                value={currentTheme.background?.imageUrl || ''}
                maxWidth={1280}
                maxHeight={1280}
                onChange={(val) =>
                  updateCurrentTheme((c) => ({
                    ...c,
                    background: { ...c.background, imageUrl: val },
                  }))
                }
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-3">
                  <label className="block text-xs font-extrabold text-[#1E3528]">Cách phủ ảnh nền</label>
                  <select
                    value={currentTheme.background?.repeatMode || 'cover'}
                    onChange={(e) =>
                      updateCurrentTheme((c) => ({
                        ...c,
                        background: { ...c.background, repeatMode: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E3528]"
                  >
                    <option value="cover">Tràn toàn màn hình (Cover)</option>
                    <option value="repeat">Lặp lại họa tiết (Repeat tile)</option>
                    <option value="contain">Vừa khung (Contain)</option>
                  </select>
                </div>

                <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-3">
                  <label className="block text-xs font-extrabold text-[#1E3528]">
                    Độ rõ ảnh nền ({Math.round((currentTheme.background?.opacity ?? 0.25) * 100)}%)
                  </label>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={currentTheme.background?.opacity ?? 0.25}
                    onChange={(e) =>
                      updateCurrentTheme((c) => ({
                        ...c,
                        background: { ...c.background, opacity: Number(e.target.value) },
                      }))
                    }
                    className="mt-3 w-full accent-[#A61C1C]"
                  />
                </div>

                <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-3">
                  <label className="block text-xs font-extrabold text-[#1E3528]">Màu nền trang</label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      type="color"
                      value={currentTheme.colors?.pageBg || '#F4EFE2'}
                      onChange={(e) =>
                        updateCurrentTheme((c) => ({
                          ...c,
                          colors: { ...c.colors, pageBg: e.target.value },
                        }))
                      }
                      className="h-8 w-10 cursor-pointer rounded border border-[#1E3528]"
                    />
                    <input
                      type="text"
                      value={currentTheme.colors?.pageBg || '#F4EFE2'}
                      onChange={(e) =>
                        updateCurrentTheme((c) => ({
                          ...c,
                          colors: { ...c.colors, pageBg: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-[#C8B99B] bg-white px-2 py-1 text-xs font-mono font-bold text-[#1E3528]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-3">
                  <label className="block text-xs font-extrabold text-[#1E3528]">Hiệu ứng hạt rơi trên nền</label>
                  <select
                    value={currentTheme.background?.particleType || 'snow'}
                    onChange={(e) =>
                      updateCurrentTheme((c) => ({
                        ...c,
                        background: { ...c.background, particleType: e.target.value },
                      }))
                    }
                    className="mt-1.5 w-full rounded-lg border border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E3528]"
                  >
                    {PARTICLE_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-3">
                  <label className="block text-xs font-extrabold text-[#1E3528]">Màu chữ tiêu đề chính</label>
                  <div className="mt-1.5 flex items-center gap-2">
                    <input
                      type="color"
                      value={currentTheme.colors?.heroTitle || '#173B2A'}
                      onChange={(e) =>
                        updateCurrentTheme((c) => ({
                          ...c,
                          colors: { ...c.colors, heroTitle: e.target.value },
                        }))
                      }
                      className="h-8 w-10 cursor-pointer rounded border border-[#1E3528]"
                    />
                    <input
                      type="text"
                      value={currentTheme.colors?.heroTitle || '#173B2A'}
                      onChange={(e) =>
                        updateCurrentTheme((c) => ({
                          ...c,
                          colors: { ...c.colors, heroTitle: e.target.value },
                        }))
                      }
                      className="w-full rounded-lg border border-[#C8B99B] bg-white px-2 py-1 text-xs font-mono font-bold text-[#1E3528]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: BANNER TRÊN CÙNG & BÉ MÈO MASCOT */}
          {activeTab === 'banner_cat' && (
            <div className="space-y-4">
              <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-extrabold text-[#1E3528]">Hiện dải Banner sự kiện phía trên thanh menu</label>
                  <input
                    type="checkbox"
                    checked={Boolean(currentTheme.headerBanner?.enabled)}
                    onChange={(e) =>
                      updateCurrentTheme((c) => ({
                        ...c,
                        headerBanner: { ...c.headerBanner, enabled: e.target.checked },
                      }))
                    }
                    className="h-4 w-4 accent-[#1E3528]"
                  />
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-[11px] font-bold text-[#5C6352]">Màu nền Banner</label>
                    <div className="mt-1 flex items-center gap-2">
                      <input
                        type="color"
                        value={currentTheme.headerBanner?.bgColor || '#0F3F2E'}
                        onChange={(e) =>
                          updateCurrentTheme((c) => ({
                            ...c,
                            headerBanner: { ...c.headerBanner, bgColor: e.target.value },
                          }))
                        }
                        className="h-8 w-10 cursor-pointer rounded border border-[#1E3528]"
                      />
                      <input
                        type="text"
                        value={currentTheme.headerBanner?.bgColor || '#0F3F2E'}
                        onChange={(e) =>
                          updateCurrentTheme((c) => ({
                            ...c,
                            headerBanner: { ...c.headerBanner, bgColor: e.target.value },
                          }))
                        }
                        className="w-full rounded-lg border border-[#C8B99B] bg-white px-2 py-1 text-xs font-mono font-bold text-[#1E3528]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#5C6352]">Hoạt ảnh bay ngang trên Banner</label>
                    <select
                      value={currentTheme.headerBanner?.flyingSceneType || 'none'}
                      onChange={(e) =>
                        updateCurrentTheme((c) => ({
                          ...c,
                          headerBanner: { ...c.headerBanner, flyingSceneType: e.target.value },
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E3528]"
                    >
                      <option value="santa">Ông Già Noel & 5 tuần lộc</option>
                      <option value="custom_image">Dùng ảnh bay tùy chỉnh</option>
                      <option value="none">Tắt hoạt ảnh bay</option>
                    </select>
                  </div>
                </div>
              </div>

              <AssetImageField
                label="Ảnh dải họa tiết lặp trên Banner (Header Banner Strip)"
                hint="Nên dùng PNG nền trong suốt (VD: dải đèn lồng, hoa mai, dây tim...)"
                value={currentTheme.headerBanner?.stripImageUrl || ''}
                maxWidth={1200}
                maxHeight={320}
                defaultHintUrl="/images/noel/header-banner-bg.png"
                onChange={(val) =>
                  updateCurrentTheme((c) => ({
                    ...c,
                    headerBanner: { ...c.headerBanner, stripImageUrl: val },
                  }))
                }
              />

              {currentTheme.headerBanner?.flyingSceneType === 'custom_image' && (
                <AssetImageField
                  label="Ảnh nhân vật bay ngang Banner"
                  value={currentTheme.headerBanner?.flyingImageUrl || ''}
                  maxWidth={600}
                  maxHeight={300}
                  onChange={(val) =>
                    updateCurrentTheme((c) => ({
                      ...c,
                      headerBanner: { ...c.headerBanner, flyingImageUrl: val },
                    }))
                  }
                />
              )}

              <div className="rounded-xl border-2 border-[#1E3528] bg-[#FFFBF0] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-display text-sm font-bold uppercase text-[#1E3528]">
                      Bé Mèo Mascot góc trái Banner (Giữ nguyên vóc dáng cute)
                    </h4>
                    <p className="text-[11px] text-[#5C6352]">
                      Thay ảnh bé mèo trang phục mới (Mèo cây mai, Mèo Thần Tài, Mèo Valentine...) vào đúng khung cũ.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E3528]">
                    <input
                      type="checkbox"
                      checked={currentTheme.mascot?.enabled !== false}
                      onChange={(e) =>
                        updateCurrentTheme((c) => ({
                          ...c,
                          mascot: { ...c.mascot, enabled: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 accent-[#1E3528]"
                    />
                    Hiện bé Mèo
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <AssetImageField
                    label="Ảnh Mèo chính"
                    value={currentTheme.mascot?.imageUrl || ''}
                    maxWidth={480}
                    maxHeight={480}
                    defaultHintUrl="/images/noel/cat-mascot.png"
                    onChange={(val) =>
                      updateCurrentTheme((c) => ({
                        ...c,
                        mascot: { ...c.mascot, imageUrl: val },
                      }))
                    }
                  />
                  <AssetImageField
                    label="Ảnh Mèo chớp mắt (Tùy chọn)"
                    value={currentTheme.mascot?.blinkImageUrl || ''}
                    maxWidth={480}
                    maxHeight={480}
                    defaultHintUrl="/images/noel/cat-mascot-blink.png"
                    onChange={(val) =>
                      updateCurrentTheme((c) => ({
                        ...c,
                        mascot: { ...c.mascot, blinkImageUrl: val },
                      }))
                    }
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#1E3528]">Chữ trên nút bấm AI của Mèo</label>
                    <input
                      type="text"
                      value={currentTheme.mascot?.aiButtonText || ''}
                      onChange={(e) =>
                        updateCurrentTheme((c) => ({
                          ...c,
                          mascot: { ...c.mascot, aiButtonText: e.target.value },
                        }))
                      }
                      placeholder="Hỏi bài AI 🐾"
                      className="mt-1 w-full rounded-lg border border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E3528]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1E3528]">Câu thoại Meow (cách nhau dấu ;)</label>
                    <input
                      type="text"
                      value={(currentTheme.mascot?.quotes || []).join(' ; ')}
                      onChange={(e) =>
                        updateCurrentTheme((c) => ({
                          ...c,
                          mascot: {
                            ...c.mascot,
                            quotes: e.target.value
                              .split(';')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          },
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs text-[#1F241D]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: CÂY TRUNG TÂM, NGÔI MIẾU & TRANG TRÍ THẺ MÔN HỌC */}
          {activeTab === 'center_shrine' && (
            <div className="space-y-4">
              {/* Khối trung tâm */}
              <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold uppercase text-[#1E3528]">
                    <Trees className="h-4 w-4 text-[#4A5D23]" />
                    Tiêu đề & Vật trung tâm (Cây thông / Cây mai...)
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E3528]">
                    <input
                      type="checkbox"
                      checked={Boolean(currentTheme.heroCenter?.showCenterpiece)}
                      onChange={(e) =>
                        updateCurrentTheme((c) => ({
                          ...c,
                          heroCenter: { ...c.heroCenter, showCenterpiece: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 accent-[#1E3528]"
                    />
                    Hiện vật trung tâm
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#1E3528]">Tiêu đề dòng 1</label>
                    <input
                      type="text"
                      value={currentTheme.heroCenter?.line1 || ''}
                      onChange={(e) =>
                        updateCurrentTheme((c) => ({
                          ...c,
                          heroCenter: { ...c.heroCenter, line1: e.target.value },
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E3528]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1E3528]">Tiêu đề dòng 2</label>
                    <input
                      type="text"
                      value={currentTheme.heroCenter?.line2 || ''}
                      onChange={(e) =>
                        updateCurrentTheme((c) => ({
                          ...c,
                          heroCenter: { ...c.heroCenter, line2: e.target.value },
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E3528]"
                    />
                  </div>
                </div>

                <AssetImageField
                  label="Ảnh cây / linh vật chính giữa trang"
                  hint="VD: Cây mai treo lì xì, Cây thông Noel, hoặc ảnh sự kiện nền trong suốt"
                  value={currentTheme.heroCenter?.centerpieceImageUrl || ''}
                  maxWidth={720}
                  maxHeight={920}
                  defaultHintUrl="/images/noel/christmas-tree.png?v=3"
                  onChange={(val) =>
                    updateCurrentTheme((c) => ({
                      ...c,
                      heroCenter: { ...c.heroCenter, centerpieceImageUrl: val },
                    }))
                  }
                />
              </div>

              {/* Khối Miếu / Hộp điều ước */}
              <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold uppercase text-[#1E3528]">
                    <Home className="h-4 w-4 text-[#A61C1C]" />
                    Khung Miếu / Gửi Điều Ước góc phải
                  </span>
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E3528]">
                    <input
                      type="checkbox"
                      checked={currentTheme.shrine?.enabled !== false}
                      onChange={(e) =>
                        updateCurrentTheme((c) => ({
                          ...c,
                          shrine: { ...c.shrine, enabled: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 accent-[#1E3528]"
                    />
                    Hiện khung điều ước
                  </label>
                </div>

                <AssetImageField
                  label="Ảnh khung ngôi miếu (Tùy chọn — bỏ trống sẽ tự dùng khung màu phẳng đẹp)"
                  value={currentTheme.shrine?.imageUrl || ''}
                  maxWidth={720}
                  maxHeight={560}
                  defaultHintUrl="/images/noel/shrine-cabin.png"
                  onChange={(val) =>
                    updateCurrentTheme((c) => ({
                      ...c,
                      shrine: { ...c.shrine, imageUrl: val },
                    }))
                  }
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-[#1E3528]">Tên Miếu (VD: MIẾU ÔNG THẦN TÀI)</label>
                    <input
                      type="text"
                      value={currentTheme.shrine?.title || ''}
                      onChange={(e) =>
                        updateCurrentTheme((c) => ({
                          ...c,
                          shrine: { ...c.shrine, title: e.target.value },
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E3528]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#1E3528]">Chữ trên nút gửi</label>
                    <input
                      type="text"
                      value={currentTheme.shrine?.buttonText || ''}
                      onChange={(e) =>
                        updateCurrentTheme((c) => ({
                          ...c,
                          shrine: { ...c.shrine, buttonText: e.target.value },
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E3528]"
                    />
                  </div>
                </div>
              </div>

              {/* Trang trí thẻ môn học */}
              <div className="rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-3.5">
                <label className="block text-xs font-extrabold text-[#1E3528]">
                  Kiểu họa tiết bám mép thẻ môn học
                </label>
                <select
                  value={currentTheme.cards?.decorStyle || 'noel'}
                  onChange={(e) =>
                    updateCurrentTheme((c) => ({
                      ...c,
                      cards: { ...c.cards, decorStyle: e.target.value },
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E3528]"
                >
                  {CARD_DECOR_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Footer Studio */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#1E3528] bg-[#FAF7F0] px-4 py-3 sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetEvent}
              className="inline-flex items-center gap-1 rounded-xl border-2 border-[#C8B99B] bg-[#F4EFE2] px-3 py-2 text-xs font-bold text-[#3E4537] hover:border-[#1E3528] hover:text-[#1E3528]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Khôi phục mẫu này
            </button>
            <span className="text-[11px] font-bold text-[#5C6352]">
              Dung lượng cấu hình: {payloadKB} KB / 880 KB
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePreviewOnly}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E3528] bg-[#F6CE46] px-3.5 py-2 text-xs font-extrabold text-[#1E3528] shadow-[2px_2px_0px_#1E3528] hover:bg-[#E7BE35]"
            >
              <Eye className="h-4 w-4" />
              Xem thử trên máy Admin
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={handlePublish}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E3528] bg-[#A61C1C] px-4 py-2 text-xs font-extrabold uppercase tracking-wide text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] hover:bg-[#8E1616] disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              {busy ? 'Đang lưu...' : 'Lưu & Áp dụng toàn web'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
