import React, { useEffect, useMemo, useState } from 'react';
import {
  Flame,
  Shield,
  ShoppingBag,
  Award,
  Backpack,
  X,
  Check,
  Lock,
  Sparkles,
  Coins,
  BookOpenCheck,
  Gift,
  Plus,
  Upload,
  Trash2,
  Crown,
} from 'lucide-react';
import {
  DAILY_QUESTS,
  DAILY_STREAK_TARGET,
  SHOP_ITEMS,
  CAT_STICKERS,
  BADGE_DEFINITIONS,
  ACHIEVEMENT_GROUPS,
  ACHIEVEMENTS,
  getDailyProgressState,
  getAvailableShopPoints,
  evaluateAchievements,
  isAdminUser,
  claimDailyQuest,
  purchaseShopItem,
  claimAchievementReward,
  equipCatSticker,
  updateUserProfileSettings,
} from '../utils/rankSystem';
import {
  loadLocalCustomShopItems,
  subscribeCustomShopItems,
  addCustomShopItemAsAdmin,
  deleteCustomShopItemAsAdmin,
  processAdminShopImageFile,
} from '../utils/shopCatalogService';

export default function StreakShopModal({
  user,
  initialTab = 'streak',
  onUserChange,
  onNeedAuth,
  onLaunchVipExam,
  onClose,
}) {
  const [activeTab, setActiveTab] = useState(initialTab); // 'streak' | 'shop' | 'inventory' | 'badges'
  const [shopCategory, setShopCategory] = useState('all'); // 'all' | 'avatar' | 'sticker' | 'frame' | 'title' | 'vip'
  const [achGroupFilter, setAchGroupFilter] = useState('all'); // 'all' | 'practice' | 'pk' | 'exam' | 'shop'
  const [busyId, setBusyId] = useState('');
  const [feedback, setFeedback] = useState(null);

  // Vật phẩm Cửa hàng tùy chỉnh do Admin đăng trực tiếp (đồng bộ Firestore realtime)
  const [customItems, setCustomItems] = useState(() => loadLocalCustomShopItems());
  const [showAdminCreator, setShowAdminCreator] = useState(false);
  const [newKind, setNewKind] = useState('avatar'); // 'avatar' | 'sticker'
  const [newName, setNewName] = useState('');
  const [newCost, setNewCost] = useState('50');
  const [newDesc, setNewDesc] = useState('');
  const [newQuote, setNewQuote] = useState('');
  const [newImage, setNewImage] = useState('');
  const [newAnimated, setNewAnimated] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [savingCustom, setSavingCustom] = useState(false);

  useEffect(() => {
    const unsub = subscribeCustomShopItems(setCustomItems);
    return () => unsub && unsub();
  }, []);

  const isAdmin = isAdminUser(user);
  const allShopItems = useMemo(() => [...customItems, ...SHOP_ITEMS], [customItems]);
  const allStickers = useMemo(() => {
    const customStickers = customItems.filter((i) => i.kind === 'sticker');
    return [...customStickers, ...CAT_STICKERS];
  }, [customItems]);
  const daily = useMemo(() => getDailyProgressState(user), [user]);
  const availablePoints = useMemo(() => getAvailableShopPoints(user), [user]);
  const ownedItems = useMemo(() => (Array.isArray(user?.ownedItems) ? user.ownedItems : []), [user]);
  const ownedStickers = useMemo(() => (Array.isArray(user?.ownedStickers) ? user.ownedStickers : []), [user]);
  const earnedBadges = useMemo(
    () => (isAdmin ? BADGE_DEFINITIONS.map((b) => b.id) : Array.isArray(user?.badges) ? user.badges : []),
    [user, isAdmin]
  );
  const unlockedAchievements = useMemo(
    () => (isAdmin ? ACHIEVEMENTS.map((a) => a.id) : user ? evaluateAchievements(user) : []),
    [user, isAdmin]
  );
  const claimedAchievements = useMemo(
    () => (Array.isArray(user?.claimedAchievements) ? user.claimedAchievements : []),
    [user]
  );

  const claimableAchCount = useMemo(
    () => unlockedAchievements.filter((id) => !claimedAchievements.includes(id)).length,
    [unlockedAchievements, claimedAchievements]
  );

  const filteredShopItems = useMemo(() => {
    if (shopCategory === 'all') return allShopItems;
    if (shopCategory === 'vip') return allShopItems.filter((i) => i.category === 'item' || i.category === 'vip');
    return allShopItems.filter((i) => i.category === shopCategory);
  }, [shopCategory, allShopItems]);

  const filteredAchievements = useMemo(() => {
    if (achGroupFilter === 'all') return ACHIEVEMENTS;
    return ACHIEVEMENTS.filter((a) => a.group === achGroupFilter);
  }, [achGroupFilter]);

  const ownedStickerObjects = useMemo(
    () => (isAdmin ? allStickers : allStickers.filter((s) => ownedStickers.includes(s.id))),
    [ownedStickers, isAdmin, allStickers]
  );

  const streakPercent = Math.min(100, Math.round((daily.dailyQuestionsToday / DAILY_STREAK_TARGET) * 100));

  const showToast = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3400);
  };

  const handleClaimQuest = async (questId) => {
    if (!user) {
      onNeedAuth?.();
      return;
    }
    setBusyId(questId);
    const res = await claimDailyQuest(user, questId);
    setBusyId('');
    if (!res.ok) {
      showToast('err', res.error);
      return;
    }
    onUserChange?.(res.profile);
    const shieldMsg = res.quest.rewardShields > 0 ? ` + ${res.quest.rewardShields} Khiên bảo vệ chuỗi 🛡️` : '';
    showToast('ok', `Đã nhận +${res.quest.rewardPoints}đ${shieldMsg}!`);
  };

  const handleBuyItem = async (item) => {
    if (!user) {
      onNeedAuth?.();
      return;
    }
    setBusyId(item.id);
    const res = await purchaseShopItem(user, item.id, item.isCustom ? item : null);
    setBusyId('');
    if (!res.ok) {
      showToast('err', res.error);
      return;
    }
    onUserChange?.(res.profile);
    showToast(
      'ok',
      item.stickerId
        ? `Đã mua "${item.name}" và gắn vào góc màn hình làm bài!`
        : item.category === 'avatar'
        ? `Đã mua & đổi ảnh đại diện "${item.name}"!`
        : `Đổi thành công "${item.name}"!`
    );
  };

  const handleEquipOwned = async (item) => {
    if (!user) return;
    setBusyId(`equip_${item.id}`);
    if (item.stickerId) {
      const res = await equipCatSticker(user, item.stickerId, item.isCustom ? item : null);
      setBusyId('');
      if (res.ok) {
        onUserChange?.(res.profile);
        showToast('ok', `Đã trang bị sticker "${item.name}"!`);
      }
      return;
    }
    const patch = {};
    if (item.frameId) patch.avatarFrame = item.frameId;
    if (item.titleValue) patch.customTitle = item.titleValue;
    if (item.category === 'avatar' && item.image) patch.customAvatar = item.image;
    const updated = await updateUserProfileSettings(user, patch);
    setBusyId('');
    onUserChange?.(updated);
    showToast('ok', `Đã trang bị "${item.name}"!`);
  };

  const handleToggleEquipSticker = async (sticker) => {
    if (!user) return;
    const nextId = user.equippedSticker === sticker.id ? '' : sticker.id;
    setBusyId(`inv_${sticker.id}`);
    const res = await equipCatSticker(user, nextId, sticker.isCustom ? sticker : null);
    setBusyId('');
    if (res.ok) {
      onUserChange?.(res.profile);
      showToast('ok', nextId ? `Đã gắn "${sticker.name}" ở góc khung làm bài!` : 'Đã gỡ sticker khỏi khung làm bài.');
    }
  };

  const handleClaimAchievement = async (ach) => {
    if (!user) {
      onNeedAuth?.();
      return;
    }
    setBusyId(`ach_${ach.id}`);
    const res = await claimAchievementReward(user, ach.id);
    setBusyId('');
    if (!res.ok) {
      showToast('err', res.error);
      return;
    }
    onUserChange?.(res.profile);
    showToast('ok', `🎉 Nhận thành tựu "${ach.name}": ${ach.rewardLabel}!`);
  };

  const handleAdminUploadShopImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const { dataUrl, animated } = await processAdminShopImageFile(file);
      setNewImage(dataUrl);
      setNewAnimated(animated);
      if (!newName.trim()) {
        setNewName(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 40));
      }
    } catch (err) {
      showToast('err', err?.message || 'Không thể xử lý ảnh này.');
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  };

  const handleAdminCreateShopItem = async (e) => {
    e.preventDefault();
    if (!isAdmin || savingCustom) return;
    setSavingCustom(true);
    const res = await addCustomShopItemAsAdmin({
      kind: newKind,
      name: newName,
      description: newDesc,
      quote: newQuote,
      cost: Number(newCost) || 0,
      image: newImage,
      animated: newAnimated,
      createdBy: user?.email || '',
    });
    setSavingCustom(false);
    if (!res.ok) {
      showToast('err', res.error || 'Không thể đăng vật phẩm.');
      return;
    }
    setCustomItems((prev) => (prev.some((x) => x.id === res.item.id) ? prev : [res.item, ...prev]));
    setNewName('');
    setNewCost('50');
    setNewDesc('');
    setNewQuote('');
    setNewImage('');
    setNewAnimated(false);
    setShowAdminCreator(false);
    showToast(
      'ok',
      res.warning
        ? res.warning
        : `Đã đăng "${res.item.name}" (${res.item.cost} xu) lên Cửa hàng!`
    );
  };

  const handleAdminDeleteCustomItem = async (item) => {
    if (!isAdmin || !item?.isCustom) return;
    setBusyId(`del_${item.id}`);
    await deleteCustomShopItemAsAdmin(item.id);
    setCustomItems((prev) => prev.filter((x) => x.id !== item.id));
    setBusyId('');
    showToast('ok', `Đã gỡ "${item.name}" khỏi Cửa hàng.`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E3528]/70 p-3 sm:p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-pop relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] shadow-[6px_6px_0px_#1E3528]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#1E3528] bg-[#1E3528] px-5 py-3.5 text-[#FAF7F0]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#F6CE46] bg-[#A61C1C] text-lg">
              {activeTab === 'streak' ? '🔥' : activeTab === 'shop' ? '🐱' : activeTab === 'inventory' ? '🎒' : '🏆'}
            </div>
            <div>
              <h2 className="font-display text-lg font-bold uppercase tracking-wider sm:text-xl">
                Chuỗi Ngày • Shop Mèo &amp; Thành Tựu
              </h2>
              <p className="text-[11px] text-[#D5C7A9]">
                Làm nhiệm vụ, săn thành tựu &amp; sưu tập Sticker Mèo trang trí góc làm bài
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D5C7A9]/40 bg-[#FAF7F0]/10 text-[#FAF7F0] transition hover:bg-[#FAF7F0]/20"
            aria-label="Đóng"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5C7A9] bg-[#F4EFE2] px-4 py-2.5 sm:px-5">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('streak')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-extrabold transition ${
                activeTab === 'streak'
                  ? 'border-[#1E3528] bg-[#A61C1C] text-[#FAF7F0]'
                  : 'border-[#D5C7A9] bg-[#FAF7F0] text-[#1E3528] hover:bg-[#EAE1CE]'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span>Chuỗi ngày</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('shop')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-extrabold transition ${
                activeTab === 'shop'
                  ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                  : 'border-[#D5C7A9] bg-[#FAF7F0] text-[#1E3528] hover:bg-[#EAE1CE]'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Cửa hàng</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('inventory')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-extrabold transition ${
                activeTab === 'inventory'
                  ? 'border-[#1E3528] bg-[#D9821E] text-[#FAF7F0]'
                  : 'border-[#D5C7A9] bg-[#FAF7F0] text-[#1E3528] hover:bg-[#EAE1CE]'
              }`}
            >
              <Backpack className="h-3.5 w-3.5" />
              <span>Túi đồ ({ownedStickerObjects.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('badges')}
              className={`relative inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-extrabold transition ${
                activeTab === 'badges'
                  ? 'border-[#1E3528] bg-[#4A5D23] text-[#FAF7F0]'
                  : 'border-[#D5C7A9] bg-[#FAF7F0] text-[#1E3528] hover:bg-[#EAE1CE]'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              <span>Thành tựu ({unlockedAchievements.length}/{ACHIEVEMENTS.length})</span>
              {claimableAchCount > 0 && (
                <span className="ml-0.5 rounded-full bg-[#F6CE46] px-1.5 py-0.2 text-[10px] font-black text-[#1E3528]">
                  {claimableAchCount}
                </span>
              )}
            </button>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E3528] bg-[#FAF7F0] px-2.5 py-1 text-xs font-black text-[#1E3528]">
            <Coins className="h-3.5 w-3.5 text-[#D9821E]" />
            <span>Số dư: {availablePoints}đ</span>
          </div>
        </div>

        {/* Toast feedback */}
        {feedback && (
          <div
            className={`mx-5 mt-3 rounded-xl border px-3.5 py-2 text-xs font-bold ${
              feedback.type === 'ok'
                ? 'border-[#2E5A36] bg-[#E5ECD8] text-[#1E3528]'
                : 'border-[#A61C1C] bg-[#F8E2E2] text-[#A61C1C]'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Guest prompt */}
        {!user && (
          <div className="mx-5 mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-dashed border-[#A61C1C] bg-[#F4EFE2] px-4 py-2.5 text-xs">
            <span className="font-semibold text-[#1E3528]">
              Đăng nhập để lưu Chuỗi ngày, mua Sticker Mèo vào Túi đồ và nhận thưởng Thành tựu nhé!
            </span>
            <button
              type="button"
              onClick={() => onNeedAuth?.()}
              className="rounded-lg border border-[#1E3528] bg-[#A61C1C] px-3 py-1 font-extrabold text-[#FAF7F0] hover:bg-[#8E1616]"
            >
              Đăng nhập ngay
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* TAB 1: DAILY STREAK & QUESTS */}
          {activeTab === 'streak' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border-2 border-[#1E3528] bg-[#1E3528] p-3.5 text-[#FAF7F0]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#D5C7A9]">Chuỗi hiện tại</span>
                    <Flame className={`h-5 w-5 ${daily.currentStreak > 0 ? 'text-[#F6CE46]' : 'text-[#8C9984]'}`} />
                  </div>
                  <div className="font-display mt-1 text-3xl font-bold text-[#F6CE46]">
                    {daily.currentStreak} <span className="text-base font-normal text-[#FAF7F0]">ngày</span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#D5C7A9]">Kỷ lục: {daily.bestStreak} ngày</div>
                </div>

                <div className="rounded-xl border-2 border-[#1E3528] bg-[#F4EFE2] p-3.5 text-[#1E3528]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C6352]">Khiên bảo vệ</span>
                    <Shield className="h-5 w-5 text-[#2E5A36]" />
                  </div>
                  <div className="font-display mt-1 text-3xl font-bold text-[#1E3528]">
                    {daily.streakShields} <span className="text-base font-normal text-[#5C6352]">khiên</span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#5C6352]">Tự động cứu chuỗi khi lỡ nghỉ 1 ngày</div>
                </div>

                <div className="rounded-xl border-2 border-[#1E3528] bg-[#F4EFE2] p-3.5 text-[#1E3528]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C6352]">Hôm nay đã làm</span>
                    <Sparkles className="h-5 w-5 text-[#A61C1C]" />
                  </div>
                  <div className="font-display mt-1 text-3xl font-bold text-[#A61C1C]">
                    {daily.dailyQuestionsToday} <span className="text-base font-normal text-[#5C6352]">câu</span>
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-[#2E5A36]">
                    {daily.streakCompletedToday
                      ? '✅ Đã thắp lửa chuỗi hôm nay!'
                      : `Làm thêm ${Math.max(0, DAILY_STREAK_TARGET - daily.dailyQuestionsToday)} câu để giữ chuỗi`}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#D5C7A9] bg-[#F4EFE2] p-3.5">
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-[#1E3528]">
                  <span>Tiến độ giữ lửa hôm nay (tối thiểu {DAILY_STREAK_TARGET} câu)</span>
                  <span>
                    {Math.min(daily.dailyQuestionsToday, DAILY_STREAK_TARGET)}/{DAILY_STREAK_TARGET} câu
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#1E3528]/30 bg-[#FAF7F0]">
                  <div
                    className="h-full bg-[#A61C1C] transition-all duration-300"
                    style={{ width: `${streakPercent}%` }}
                  />
                </div>
              </div>

              <div>
                <h3 className="mb-2.5 text-xs font-extrabold uppercase tracking-wider text-[#1E3528]">
                  Nhiệm vụ ngày hôm nay
                </h3>
                <div className="space-y-2.5">
                  {DAILY_QUESTS.map((quest) => {
                    const current = Math.min(daily.dailyQuestionsToday, quest.target);
                    const pct = Math.min(100, Math.round((current / quest.target) * 100));
                    const isDone = daily.dailyQuestionsToday >= quest.target;
                    const isClaimed = daily.dailyClaimedQuests.includes(quest.id);

                    return (
                      <div
                        key={quest.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{quest.icon}</span>
                            <span className="text-sm font-extrabold text-[#1E3528]">{quest.title}</span>
                            <span className="rounded-md border border-[#D5C7A9] bg-[#EAE1CE] px-1.5 py-0.5 text-[10px] font-extrabold text-[#A61C1C]">
                              +{quest.rewardPoints}đ
                              {quest.rewardShields > 0 ? ` • +${quest.rewardShields} 🛡️` : ''}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-[#5C6352]">{quest.description}</p>
                          <div className="mt-2 flex items-center gap-2">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EAE1CE]">
                              <div
                                className={`h-full transition-all duration-300 ${isDone ? 'bg-[#2E5A36]' : 'bg-[#4A5D23]'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-bold text-[#1E3528]">
                              {current}/{quest.target}
                            </span>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {isClaimed ? (
                            <span className="inline-flex items-center gap-1 rounded-lg border border-[#2E5A36] bg-[#E5ECD8] px-3 py-1.5 text-xs font-extrabold text-[#2E5A36]">
                              <Check className="h-3.5 w-3.5" /> Đã nhận
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={!isDone || busyId === quest.id}
                              onClick={() => handleClaimQuest(quest.id)}
                              className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3.5 py-1.5 text-xs font-extrabold transition ${
                                isDone
                                  ? 'border-[#1E3528] bg-[#F6CE46] text-[#1E3528] shadow-[2px_2px_0px_#1E3528] hover:-translate-y-0.5'
                                  : 'cursor-not-allowed border-[#D5C7A9] bg-[#EAE1CE] text-[#8C8472]'
                              }`}
                            >
                              {busyId === quest.id ? 'Đang nhận...' : isDone ? 'Nhận thưởng' : 'Chưa đạt'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: POINT SHOP & CAT STICKER SHOP */}
          {activeTab === 'shop' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D5C7A9] bg-[#F4EFE2] px-3.5 py-2.5 text-xs text-[#1E3528]">
                <span>
                  Mua <strong>Ảnh đại diện / Sticker</strong> để gắn góc màn hình làm bài, đổi <strong>Khung Avatar</strong>, <strong>Danh hiệu BXH</strong> hoặc <strong>Đề VIP</strong>.{' '}
                  <strong className="text-[#2E5A36]">Không làm giảm điểm Xếp hạng!</strong>
                </span>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setShowAdminCreator((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E3528] bg-[#F6CE46] px-3 py-1.5 text-xs font-black uppercase tracking-wide text-[#1E3528] shadow-[2px_2px_0px_#1E3528] transition hover:-translate-y-0.5"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{showAdminCreator ? 'Đóng form Admin' : 'Admin: Thêm Avatar / Sticker'}</span>
                  </button>
                )}
              </div>

              {/* FORM QUẢN TRỊ ADMIN: ĐĂNG TRỰC TIẾP ẢNH ĐẠI DIỆN / STICKER LÊN SHOP */}
              {isAdmin && showAdminCreator && (
                <form
                  onSubmit={handleAdminCreateShopItem}
                  className="space-y-3 rounded-2xl border-2 border-[#1E3528] bg-[#F6E7C1] p-4 shadow-[4px_4px_0px_#1E3528]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C8B99B] pb-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#1E3528] bg-[#F6CE46] px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-[#1E3528]">
                      <Crown className="h-3.5 w-3.5 text-[#A61C1C]" />
                      Quyền Admin: Đăng vật phẩm mới lên Shop
                    </span>
                    <div className="inline-flex rounded-lg border-2 border-[#1E3528] bg-[#FAF7F0] p-0.5">
                      <button
                        type="button"
                        onClick={() => setNewKind('avatar')}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-extrabold transition ${
                          newKind === 'avatar' ? 'bg-[#1E3528] text-[#FAF7F0]' : 'text-[#3E4537]'
                        }`}
                      >
                        🖼️ Ảnh đại diện
                      </button>
                      <button
                        type="button"
                        onClick={() => setNewKind('sticker')}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-extrabold transition ${
                          newKind === 'sticker' ? 'bg-[#A61C1C] text-[#FAF7F0]' : 'text-[#3E4537]'
                        }`}
                      >
                        🐱 Sticker
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[96px_1fr]">
                    {/* Khung xem trước ảnh */}
                    <div className="flex flex-col items-center gap-1.5">
                      <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0]">
                        {newImage ? (
                          <img
                            src={newImage}
                            alt="Xem trước"
                            className={`h-full w-full ${newAnimated ? 'object-contain p-1' : 'object-cover'}`}
                          />
                        ) : (
                          <span className="px-2 text-center text-[10px] font-bold text-[#7A806E]">
                            Xem trước ảnh
                          </span>
                        )}
                        {newAnimated && (
                          <span className="absolute right-1 top-1 rounded bg-[#A61C1C] px-1 text-[8.5px] font-black text-[#FAF7F0]">
                            GIF
                          </span>
                        )}
                      </div>
                      <label className="inline-flex w-full cursor-pointer items-center justify-center gap-1 rounded-lg border-2 border-[#1E3528] bg-[#FAF7F0] px-2 py-1 text-[11px] font-extrabold text-[#1E3528] transition hover:bg-[#EAE1CE]">
                        <Upload className="h-3 w-3" />
                        <span>{uploadingImg ? 'Đang tải...' : 'Chọn ảnh'}</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={handleAdminUploadShopImage}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="space-y-2.5">
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_110px]">
                        <div>
                          <label className="mb-1 block text-[10.5px] font-extrabold uppercase text-[#1E3528]">
                            Tên vật phẩm *
                          </label>
                          <input
                            type="text"
                            maxLength={48}
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder={newKind === 'avatar' ? 'VD: Avatar Mèo Thủ Khoa' : 'VD: Sticker Mèo Qua Môn'}
                            className="w-full rounded-lg border-2 border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1F241D] outline-none focus:border-[#1E3528]"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[10.5px] font-extrabold uppercase text-[#1E3528]">
                            Giá (xu/điểm) *
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={99999}
                            value={newCost}
                            onChange={(e) => setNewCost(e.target.value)}
                            className="w-full rounded-lg border-2 border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#A61C1C] outline-none focus:border-[#1E3528]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-[10.5px] font-extrabold uppercase text-[#1E3528]">
                          Hoặc dán đường dẫn ảnh (URL /images/... hoặc https://...)
                        </label>
                        <input
                          type="text"
                          value={newImage.startsWith('data:') ? '' : newImage}
                          onChange={(e) => {
                            const val = e.target.value.trim();
                            setNewImage(val);
                            setNewAnimated(/\.gif(\?|$)/i.test(val));
                          }}
                          placeholder={newImage.startsWith('data:') ? 'Đã chọn ảnh từ máy tính (dán link nếu muốn thay)' : 'https://... hoặc /images/stickers/...'}
                          className="w-full rounded-lg border-2 border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs text-[#1F241D] outline-none focus:border-[#1E3528]"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[10.5px] font-extrabold uppercase text-[#1E3528]">
                          Mô tả (Description) *
                        </label>
                        <textarea
                          rows={2}
                          maxLength={220}
                          value={newDesc}
                          onChange={(e) => setNewDesc(e.target.value)}
                          placeholder="Mô tả vui nhộn hoặc ý nghĩa của ảnh đại diện / sticker này..."
                          className="w-full resize-none rounded-lg border-2 border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs text-[#1F241D] outline-none focus:border-[#1E3528]"
                        />
                      </div>

                      {newKind === 'sticker' && (
                        <div>
                          <label className="mb-1 block text-[10.5px] font-extrabold uppercase text-[#1E3528]">
                            Câu thoại khi gắn ở góc làm bài (không bắt buộc)
                          </label>
                          <input
                            type="text"
                            maxLength={120}
                            value={newQuote}
                            onChange={(e) => setNewQuote(e.target.value)}
                            placeholder="VD: Cố lên sen ơi, qua môn phát ăn mừng!"
                            className="w-full rounded-lg border-2 border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs text-[#1F241D] outline-none focus:border-[#1E3528]"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-[#C8B99B] pt-2.5">
                    <button
                      type="button"
                      onClick={() => setShowAdminCreator(false)}
                      className="rounded-lg border-2 border-[#C8B99B] bg-[#FAF7F0] px-3 py-1.5 text-xs font-bold text-[#3E4537]"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={savingCustom || uploadingImg || !newName.trim() || !newImage.trim()}
                      className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E3528] bg-[#2E5A36] px-4 py-1.5 text-xs font-black uppercase tracking-wide text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] transition hover:bg-[#1E3528] disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {savingCustom ? 'Đang đăng...' : 'Đăng lên Cửa hàng'}
                    </button>
                  </div>
                </form>
              )}

              {/* Category Filter */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'Tất cả' },
                  { id: 'avatar', label: '🖼️ Ảnh đại diện' },
                  { id: 'sticker', label: '🐱 Sticker Mèo' },
                  { id: 'frame', label: 'Khung Avatar' },
                  { id: 'title', label: 'Danh hiệu BXH' },
                  { id: 'vip', label: 'Khiên & Đề VIP' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setShopCategory(cat.id)}
                    className={`rounded-lg border px-3 py-1 text-xs font-bold transition ${
                      shopCategory === cat.id
                        ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                        : 'border-[#D5C7A9] bg-[#FAF7F0] text-[#1E3528] hover:bg-[#EAE1CE]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Shop Grid */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {filteredShopItems.map((item) => {
                  const isOwned =
                    !item.repeatable &&
                    (isAdmin ||
                      ownedItems.includes(item.id) ||
                      (item.stickerId && ownedStickers.includes(item.stickerId)));
                  const isEquipped =
                    (item.stickerId && (user?.equippedSticker === item.stickerId || user?.customAvatar === item.image)) ||
                    (item.category === 'avatar' && item.image && user?.customAvatar === item.image) ||
                    (item.frameId && user?.avatarFrame === item.frameId) ||
                    (item.titleValue && user?.customTitle === item.titleValue);
                  const canAfford = isAdmin || availablePoints >= item.cost;

                  return (
                    <div
                      key={item.id}
                      className={`flex flex-col justify-between rounded-xl border-2 p-3.5 ${
                        isOwned ? 'border-[#2E5A36] bg-[#F4F8EC]' : 'border-[#D5C7A9] bg-[#FAF7F0]'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            {item.image ? (
                              <div className="relative h-14 w-14 shrink-0">
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  className={`h-full w-full rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] ${
                                    item.animated ? 'object-contain p-0.5' : 'object-cover'
                                  }`}
                                />
                                {item.animated && (
                                  <span className="absolute -right-1 -top-1 rounded bg-[#A61C1C] px-1 py-0.2 text-[8.5px] font-black tracking-wide text-[#FAF7F0] shadow-xs">
                                    GIF
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#1E3528]/30 bg-[#EAE1CE] text-lg">
                                {item.icon}
                              </span>
                            )}
                            <div>
                              <div className="flex flex-wrap items-center gap-1">
                                <h4 className="text-xs font-extrabold text-[#1E3528]">{item.name}</h4>
                                {item.isCustom && (
                                  <span className="rounded bg-[#F6CE46] px-1 py-0.2 text-[9px] font-black text-[#1E3528]">
                                    MỚI
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] font-black text-[#A61C1C]">
                                {item.cost} {item.category === 'sticker' || item.category === 'avatar' ? 'xu' : 'điểm'}
                              </span>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1">
                            {isOwned && (
                              <span className="rounded border border-[#2E5A36] bg-[#E5ECD8] px-1.5 py-0.5 text-[10px] font-extrabold text-[#2E5A36]">
                                Đã sở hữu
                              </span>
                            )}
                            {isAdmin && item.isCustom && (
                              <button
                                type="button"
                                disabled={busyId === `del_${item.id}`}
                                onClick={() => handleAdminDeleteCustomItem(item)}
                                className="rounded border border-[#A61C1C] bg-[#F8E2E2] p-1 text-[#A61C1C] transition hover:bg-[#A61C1C] hover:text-[#FAF7F0]"
                                title="Admin: Gỡ vật phẩm này khỏi Cửa hàng"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="mt-2 text-[11px] leading-relaxed text-[#5C6352]">{item.description}</p>
                      </div>

                      <div className="mt-3 flex items-center justify-end gap-2">
                        {item.id === 'vip_exam_pack' && isOwned ? (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onLaunchVipExam?.();
                            }}
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border-2 border-[#1E3528] bg-[#F6CE46] px-3 py-1.5 text-xs font-black text-[#1E3528] shadow-[2px_2px_0px_#1E3528] transition hover:-translate-y-0.5"
                          >
                            <BookOpenCheck className="h-3.5 w-3.5" />
                            <span>Vào làm Đề Tổng Hợp VIP</span>
                          </button>
                        ) : isOwned ? (
                          isEquipped ? (
                            <span className="inline-flex items-center gap-1 rounded-lg border border-[#1E3528] bg-[#1E3528] px-3 py-1 text-[11px] font-extrabold text-[#FAF7F0]">
                              <Check className="h-3 w-3" /> Đang trang bị
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === `equip_${item.id}`}
                              onClick={() => handleEquipOwned(item)}
                              className="rounded-lg border-2 border-[#1E3528] bg-[#EAE1CE] px-3 py-1 text-xs font-extrabold text-[#1E3528] hover:bg-[#DFD3BA]"
                            >
                              Trang bị ngay
                            </button>
                          )
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford || busyId === item.id}
                            onClick={() => handleBuyItem(item)}
                            className={`inline-flex items-center gap-1 rounded-lg border-2 px-3 py-1 text-xs font-extrabold transition ${
                              canAfford
                                ? 'border-[#1E3528] bg-[#A61C1C] text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528] hover:-translate-y-0.5 hover:bg-[#8E1616]'
                                : 'cursor-not-allowed border-[#D5C7A9] bg-[#EAE1CE] text-[#8C8472]'
                            }`}
                          >
                            {!canAfford && <Lock className="h-3 w-3" />}
                            <span>
                              {busyId === item.id
                                ? 'Đang mua...'
                                : `Mua ${item.cost} ${item.category === 'sticker' ? 'xu' : 'đ'}`}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: TÚI ĐỒ STICKER MÈO (INVENTORY) */}
          {activeTab === 'inventory' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#D5C7A9] bg-[#F4EFE2] px-3.5 py-2.5 text-xs text-[#1E3528]">
                Chọn <strong>1 Sticker Mèo</strong> đang sở hữu để gắn ở <strong>góc màn hình làm bài &amp; thi thử</strong> đồng hành cùng bạn!
              </div>

              {ownedStickerObjects.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-[#C8B99B] bg-[#F4EFE2] px-6 py-10 text-center">
                  <div className="text-4xl">🐱</div>
                  <p className="mt-2 text-sm font-extrabold text-[#1E3528]">Túi đồ Sticker Mèo đang trống!</p>
                  <p className="mt-1 text-xs text-[#5C6352]">
                    Ghé Cửa hàng mua Sticker Mèo (từ 50đ) hoặc hoàn thành Thành tựu để nhận Sticker độc quyền nhé.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShopCategory('sticker');
                      setActiveTab('shop');
                    }}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E3528] bg-[#A61C1C] px-4 py-2 text-xs font-extrabold text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528]"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    Mở Cửa hàng Sticker Mèo
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {ownedStickerObjects.map((sticker) => {
                    const isEquipped = user?.equippedSticker === sticker.id;
                    return (
                      <div
                        key={sticker.id}
                        className={`flex items-center gap-3 rounded-xl border-2 p-3.5 ${
                          isEquipped ? 'border-[#A61C1C] bg-[#FFF2E5]' : 'border-[#1E3528] bg-[#FAF7F0]'
                        }`}
                      >
                        <div className="relative h-16 w-16 shrink-0">
                          <img
                            src={sticker.image}
                            alt={sticker.name}
                            className="h-full w-full rounded-xl border-2 border-[#1E3528] bg-white object-contain p-1"
                          />
                          {sticker.animated && (
                            <span className="absolute -right-1 -top-1 rounded bg-[#A61C1C] px-1 py-0.2 text-[8.5px] font-black tracking-wide text-[#FAF7F0]">
                              GIF
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <h4 className="truncate text-xs font-extrabold text-[#1E3528]">{sticker.name}</h4>
                            {sticker.source === 'achievement' && (
                              <span className="shrink-0 rounded bg-[#F6CE46] px-1.5 py-0.5 text-[9px] font-black text-[#1E3528]">
                                Độc quyền
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[11px] italic text-[#5C6352]">“{sticker.quote}”</p>
                          <button
                            type="button"
                            disabled={busyId === `inv_${sticker.id}`}
                            onClick={() => handleToggleEquipSticker(sticker)}
                            className={`mt-2 inline-flex items-center gap-1 rounded-lg border-2 px-3 py-1 text-[11px] font-extrabold transition ${
                              isEquipped
                                ? 'border-[#A61C1C] bg-[#A61C1C] text-[#FAF7F0]'
                                : 'border-[#1E3528] bg-[#EAE1CE] text-[#1E3528] hover:bg-[#DFD3BA]'
                            }`}
                          >
                            {isEquipped ? (
                              <>
                                <Check className="h-3 w-3" /> Đang trang bị (Bấm để gỡ)
                              </>
                            ) : (
                              'Trang bị lên góc làm bài'
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: HỆ THỐNG THÀNH TỰU (4 NHÓM) & HUY HIỆU */}
          {activeTab === 'badges' && (
            <div className="space-y-4">
              {/* Bộ lọc 4 nhóm Thành tựu */}
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setAchGroupFilter('all')}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                    achGroupFilter === 'all'
                      ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                      : 'border-[#D5C7A9] bg-[#FAF7F0] text-[#1E3528] hover:bg-[#EAE1CE]'
                  }`}
                >
                  Tất cả ({ACHIEVEMENTS.length})
                </button>
                {ACHIEVEMENT_GROUPS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setAchGroupFilter(g.id)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                      achGroupFilter === g.id
                        ? 'border-[#1E3528] bg-[#4A5D23] text-[#FAF7F0]'
                        : 'border-[#D5C7A9] bg-[#FAF7F0] text-[#1E3528] hover:bg-[#EAE1CE]'
                    }`}
                  >
                    {g.icon} {g.label}
                  </button>
                ))}
              </div>

              {/* Danh sách Thành tựu nhận thưởng */}
              <div className="space-y-2.5">
                {filteredAchievements.map((ach) => {
                  const isUnlocked = unlockedAchievements.includes(ach.id);
                  const isClaimed = claimedAchievements.includes(ach.id);
                  const groupMeta = ACHIEVEMENT_GROUPS.find((g) => g.id === ach.group);

                  return (
                    <div
                      key={ach.id}
                      className={`flex flex-col justify-between gap-3 rounded-xl border-2 p-3.5 sm:flex-row sm:items-center ${
                        isUnlocked
                          ? 'border-[#1E3528] bg-[#FAF7F0]'
                          : 'border-[#D5C7A9] bg-[#F4EFE2] opacity-85'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 text-xl ${
                            isUnlocked
                              ? 'border-[#1E3528] bg-[#F6CE46] text-[#1E3528]'
                              : 'border-[#C8B99B] bg-[#EAE1CE] grayscale'
                          }`}
                        >
                          {ach.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-[#EAE1CE] px-1.5 py-0.5 text-[10px] font-bold text-[#5C6352]">
                              {groupMeta?.label}
                            </span>
                            <h4 className="text-xs font-extrabold text-[#1E3528]">{ach.name}</h4>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#5C6352]">{ach.condition}</p>
                          <div className="mt-1 inline-flex items-center gap-1 rounded-md border border-[#D5C7A9] bg-[#FFF2E5] px-2 py-0.5 text-[10px] font-extrabold text-[#A61C1C]">
                            <Gift className="h-3 w-3" />
                            <span>Thưởng: {ach.rewardLabel}</span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isClaimed ? (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-[#2E5A36] bg-[#E5ECD8] px-3 py-1.5 text-xs font-extrabold text-[#2E5A36]">
                            <Check className="h-3.5 w-3.5" /> Đã nhận
                          </span>
                        ) : isUnlocked ? (
                          <button
                            type="button"
                            disabled={busyId === `ach_${ach.id}`}
                            onClick={() => handleClaimAchievement(ach)}
                            className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E3528] bg-[#F6CE46] px-3.5 py-1.5 text-xs font-black text-[#1E3528] shadow-[2px_2px_0px_#1E3528] transition hover:-translate-y-0.5"
                          >
                            <Gift className="h-3.5 w-3.5" />
                            <span>{busyId === `ach_${ach.id}` ? 'Đang nhận...' : 'Nhận thưởng'}</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-[#D5C7A9] bg-[#EAE1CE] px-3 py-1.5 text-[11px] font-bold text-[#7A806E]">
                            <Lock className="h-3 w-3" /> Chưa đạt
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Bộ sưu tập Huy hiệu hiển thị trên BXH */}
              <div className="border-t border-[#D5C7A9] pt-4">
                <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#1E3528]">
                  Huy hiệu hiển thị trên Bảng Xếp Hạng ({earnedBadges.length}/{BADGE_DEFINITIONS.length})
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {BADGE_DEFINITIONS.map((badge) => {
                    const unlocked = earnedBadges.includes(badge.id);
                    return (
                      <div
                        key={badge.id}
                        title={badge.description}
                        className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 ${
                          unlocked ? 'border-[#1E3528] bg-[#FAF7F0]' : 'border-[#D5C7A9] bg-[#F4EFE2] opacity-65'
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-sm ${
                            unlocked ? badge.color : 'border-[#C8B99B] bg-[#EAE1CE] grayscale'
                          }`}
                        >
                          {badge.icon}
                        </span>
                        <span className="truncate text-[11px] font-extrabold text-[#1E3528]">{badge.name}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
