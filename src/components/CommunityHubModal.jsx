import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Globe,
  Users,
  MessageCircle,
  Send,
  Share2,
  Flag,
  Trash2,
  UserPlus,
  UserCheck,
  UserMinus,
  Search,
  ShieldAlert,
  BookOpen,
  Check,
  VolumeX,
} from 'lucide-react';
import UserAvatar from './UserAvatar';
import UserProfileViewerModal from './UserProfileViewerModal';
import { SUBJECTS } from '../utils/examLoader';
import { isAdminUser, subscribeLeaderboard } from '../utils/rankSystem';
import {
  CHAT_REPORT_REASONS,
  getUserMuteStatus,
  applyChatMute,
  subscribeWorldChat,
  sendWorldChatMessage,
  deleteWorldChatMessageAsAdmin,
  subscribeFriendships,
  sendFriendRequest,
  acceptFriendRequest,
  removeFriendship,
  subscribeDirectMessages,
  sendDirectMessage,
  submitChatReport,
} from '../utils/socialService';

function formatShortTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function CommunityHubModal({
  user,
  activeSubject = null,
  activeExam = null,
  initialSharedItem = null,
  initialTab = 'world',
  onUserUpdated,
  onNeedAuth,
  onOpenSharedExam,
  onClose,
}) {
  const isAdmin = isAdminUser(user);
  const [tab, setTab] = useState(initialTab); // 'world' | 'friends' | 'dm'
  const [worldMessages, setWorldMessages] = useState([]);
  const [friendships, setFriendships] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [dmMessages, setDmMessages] = useState([]);

  const [chatText, setChatText] = useState('');
  const [dmText, setDmText] = useState('');
  const [pendingShare, setPendingShare] = useState(initialSharedItem || null);
  const [showSharePicker, setShowSharePicker] = useState(false);
  const [shareSubjectId, setShareSubjectId] = useState(activeSubject?.id || SUBJECTS[0]?.id || 'giai_tich_1');

  const [friendSearch, setFriendSearch] = useState('');
  const [viewingUser, setViewingUser] = useState(null);
  const [reportingTarget, setReportingTarget] = useState(null); // { source, accusedUid, accusedName, messageText }
  const [reportReason, setReportReason] = useState(CHAT_REPORT_REASONS[0]);
  const [reportDetail, setReportDetail] = useState('');
  const [notice, setNotice] = useState(null); // { type: 'ok' | 'err', text }
  const [busy, setBusy] = useState(false);

  const worldEndRef = useRef(null);
  const dmEndRef = useRef(null);

  const muteStatus = useMemo(() => getUserMuteStatus(user), [user]);

  const flashNotice = (type, text) => {
    setNotice({ type, text });
    setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  useEffect(() => {
    const unsubWorld = subscribeWorldChat(setWorldMessages);
    const unsubUsers = subscribeLeaderboard('score', setAllUsers);
    return () => {
      if (unsubWorld) unsubWorld();
      if (unsubUsers) unsubUsers();
    };
  }, []);

  useEffect(() => {
    if (!user?.uid) {
      setFriendships([]);
      return undefined;
    }
    const unsub = subscribeFriendships(user.uid, setFriendships);
    return () => unsub && unsub();
  }, [user?.uid]);

  useEffect(() => {
    if (!user?.uid || !selectedFriend?.uid) {
      setDmMessages([]);
      return undefined;
    }
    const unsub = subscribeDirectMessages(user.uid, selectedFriend.uid, setDmMessages);
    return () => unsub && unsub();
  }, [user?.uid, selectedFriend?.uid]);

  useEffect(() => {
    if (tab === 'world') worldEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [worldMessages.length, tab]);

  useEffect(() => {
    if (tab === 'dm') dmEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [dmMessages.length, tab, selectedFriend?.uid]);

  const incomingRequests = useMemo(
    () => friendships.filter((f) => f.status === 'pending' && f.toUid === user?.uid),
    [friendships, user?.uid]
  );

  const acceptedFriends = useMemo(() => {
    if (!user?.uid) return [];
    return friendships
      .filter((f) => f.status === 'accepted')
      .map((f) => {
        const otherUid = f.users.find((id) => id !== user.uid);
        const profile = f.profiles?.[otherUid] || { uid: otherUid, displayName: 'Bạn học' };
        return { friendshipId: f.id, ...profile };
      });
  }, [friendships, user?.uid]);

  const getRelationStatus = (targetUid) => {
    if (!user?.uid || !targetUid || targetUid === user.uid) return 'self';
    const f = friendships.find((x) => Array.isArray(x.users) && x.users.includes(targetUid));
    if (!f) return 'none';
    if (f.status === 'accepted') return 'friends';
    return f.fromUid === user.uid ? 'sent' : 'incoming';
  };

  const searchableUsers = useMemo(() => {
    const q = friendSearch.trim().toLowerCase();
    return allUsers
      .filter((u) => u.uid !== user?.uid)
      .filter((u) => !q || String(u.displayName || '').toLowerCase().includes(q))
      .slice(0, 30);
  }, [allUsers, friendSearch, user?.uid]);

  const handleSendWorld = async (e) => {
    e.preventDefault();
    if (!user) {
      onNeedAuth?.();
      return;
    }
    if (!chatText.trim() && !pendingShare) return;
    setBusy(true);
    const res = await sendWorldChatMessage({
      user,
      text: chatText,
      sharedExam: pendingShare,
    });
    setBusy(false);
    if (!res.ok) {
      if (res.updatedUser) onUserUpdated?.(res.updatedUser);
      flashNotice('err', res.error);
      return;
    }
    setChatText('');
    setPendingShare(null);
    setShowSharePicker(false);
  };

  const handleSendDm = async (e) => {
    e.preventDefault();
    if (!user || !selectedFriend) return;
    if (!dmText.trim() && !pendingShare) return;
    setBusy(true);
    const res = await sendDirectMessage({
      fromUser: user,
      toUser: selectedFriend,
      text: dmText,
      sharedExam: pendingShare,
    });
    setBusy(false);
    if (!res.ok) {
      if (res.updatedUser) onUserUpdated?.(res.updatedUser);
      flashNotice('err', res.error);
      return;
    }
    setDmText('');
    setPendingShare(null);
    setShowSharePicker(false);
  };

  const handleAddFriend = async (target) => {
    if (!user) {
      onNeedAuth?.();
      return;
    }
    const res = await sendFriendRequest(user, target);
    if (res.ok) {
      flashNotice('ok', `Đã gửi lời mời kết bạn tới ${target.displayName}!`);
    }
  };

  const handleAttachSubject = () => {
    const subj = SUBJECTS.find((s) => s.id === shareSubjectId);
    if (!subj) return;
    setPendingShare({
      subjectId: subj.id,
      subjectName: subj.name,
      examTitle: activeSubject?.id === subj.id && activeExam ? activeExam.exam_title || activeExam.title : `Tài liệu & Đề ôn ${subj.name}`,
      questionNumber: null,
      snippet: subj.description || '',
    });
    setShowSharePicker(false);
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!reportingTarget || !user) return;
    await submitChatReport({
      source: reportingTarget.source,
      reason: reportReason,
      detail: reportDetail,
      messageText: reportingTarget.messageText,
      accusedUid: reportingTarget.accusedUid,
      accusedName: reportingTarget.accusedName,
      reporterUid: user.uid,
      reporterName: user.displayName || 'Học viên',
    });
    setReportingTarget(null);
    setReportDetail('');
    flashNotice('ok', 'Đã gửi báo cáo vi phạm / gạ gẫm lên Admin để xem xét xử lý!');
  };

  const renderSharedCard = (sharedExam) => {
    if (!sharedExam) return null;
    return (
      <button
        type="button"
        onClick={() => {
          onOpenSharedExam?.(sharedExam.subjectId);
          onClose();
        }}
        className="mt-1.5 flex w-full items-start gap-2 rounded-xl border-2 border-[#1E3528] bg-[#E5ECD8] p-2.5 text-left transition hover:bg-[#D7E3C3]"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1E3528] text-[#F6CE46]">
          <BookOpen className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-extrabold uppercase text-[#2E5A36]">
            📎 Bài chia sẻ • {sharedExam.subjectName}
          </div>
          <div className="truncate text-xs font-extrabold text-[#1E3528]">
            {sharedExam.examTitle}
            {sharedExam.questionNumber ? ` — Câu ${sharedExam.questionNumber}` : ''}
          </div>
          {sharedExam.snippet && (
            <div className="mt-0.5 line-clamp-2 text-[11px] text-[#3E4537]">{sharedExam.snippet}</div>
          )}
        </div>
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#142018]/75 p-2.5 sm:p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-pop flex h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] shadow-[6px_6px_0px_#1E3528]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#1E3528] bg-[#1E3528] px-5 py-3.5 text-[#FAF7F0]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-[#F6CE46] bg-[#4A5D23] text-lg">
              💬
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-bold uppercase tracking-wider sm:text-xl">
                  Cộng Đồng Học Tập
                </h2>
                <span className="rounded bg-[#2E5A36] px-2 py-0.5 text-[10px] font-extrabold text-[#F6CE46]">
                  🛡️ AI Bảo Vệ Chat
                </span>
              </div>
              <p className="text-[11px] text-[#D5C7A9]">
                Chat Thế Giới • Chia sẻ bài hay • Kết bạn &amp; Nhắn tin an toàn
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#D5C7A9]/40 bg-[#FAF7F0]/10 p-1.5 text-[#FAF7F0] hover:bg-[#A61C1C]"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5C7A9] bg-[#F4EFE2] px-4 py-2.5">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setTab('world')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold transition ${
                tab === 'world'
                  ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                  : 'border-[#D5C7A9] bg-[#FAF7F0] text-[#1E3528] hover:bg-[#EAE1CE]'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              <span>Chat Thế Giới</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('friends')}
              className={`relative inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold transition ${
                tab === 'friends'
                  ? 'border-[#1E3528] bg-[#4A5D23] text-[#FAF7F0]'
                  : 'border-[#D5C7A9] bg-[#FAF7F0] text-[#1E3528] hover:bg-[#EAE1CE]'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Bạn bè ({acceptedFriends.length})</span>
              {incomingRequests.length > 0 && (
                <span className="rounded-full bg-[#A61C1C] px-1.5 py-0.2 text-[10px] font-black text-[#FAF7F0]">
                  {incomingRequests.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab('dm')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-extrabold transition ${
                tab === 'dm'
                  ? 'border-[#1E3528] bg-[#A61C1C] text-[#FAF7F0]'
                  : 'border-[#D5C7A9] bg-[#FAF7F0] text-[#1E3528] hover:bg-[#EAE1CE]'
              }`}
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Nhắn tin riêng</span>
            </button>
          </div>

          {muteStatus.isMuted && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#A61C1C] bg-[#F8E2E2] px-2.5 py-1 text-[11px] font-extrabold text-[#A61C1C]">
              <VolumeX className="h-3.5 w-3.5" />
              Đang bị cấm chat (còn {muteStatus.remainingText})
            </span>
          )}
        </div>

        {/* Notice banner */}
        {notice && (
          <div
            className={`mx-4 mt-2.5 rounded-xl border-2 px-3.5 py-2 text-xs font-bold ${
              notice.type === 'ok'
                ? 'border-[#2E5A36] bg-[#E5ECD8] text-[#1E3528]'
                : 'border-[#A61C1C] bg-[#F8E2E2] text-[#A61C1C]'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* TAB 1: CHAT THẾ GIỚI */}
        {tab === 'world' && (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {worldMessages.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-[#C8B99B] bg-[#F4EFE2] py-12 text-center text-xs text-[#5C6352]">
                  Chưa có tin nhắn nào trên Chat Thế Giới. Hãy gửi lời chào hoặc chia sẻ 1 bài tập hay nhé!
                </div>
              ) : (
                worldMessages.map((m) => {
                  const isMine = m.uid === user?.uid;
                  const rel = getRelationStatus(m.uid);
                  return (
                    <div key={m.id} className={`flex gap-2.5 ${isMine ? 'flex-row-reverse' : ''}`}>
                      <button
                        type="button"
                        onClick={() => setViewingUser(m)}
                        className="shrink-0 self-start"
                        title="Xem hồ sơ & phóng to ảnh đại diện"
                      >
                        <UserAvatar user={m} size="sm" />
                      </button>

                      <div className={`flex max-w-[82%] flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                        <div className="mb-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                          <button
                            type="button"
                            onClick={() => setViewingUser(m)}
                            className="font-extrabold text-[#1E3528] hover:underline"
                          >
                            {m.displayName}
                          </button>
                          {m.isAdmin && (
                            <span className="rounded bg-[#F6CE46] px-1 py-0.2 text-[9px] font-black text-[#1E3528]">
                              👑 ADMIN
                            </span>
                          )}
                          {m.customTitle && (
                            <span className="font-bold text-[#A61C1C]">✦ {m.customTitle}</span>
                          )}
                          <span className="text-[#7A806E]">{formatShortTime(m.createdAt)}</span>

                          {!isMine && user && rel === 'none' && (
                            <button
                              type="button"
                              onClick={() => handleAddFriend(m)}
                              className="inline-flex items-center gap-0.5 rounded bg-[#E5ECD8] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#2E5A36] hover:bg-[#2E5A36] hover:text-[#FAF7F0]"
                            >
                              <UserPlus className="h-2.5 w-2.5" /> Kết bạn
                            </button>
                          )}

                          {!isMine && user && (
                            <button
                              type="button"
                              onClick={() => {
                                setReportingTarget({
                                  source: 'Chat Thế Giới',
                                  accusedUid: m.uid,
                                  accusedName: m.displayName,
                                  messageText: m.text || '[Chia sẻ bài]',
                                });
                                setReportReason(CHAT_REPORT_REASONS[0]);
                              }}
                              className="inline-flex items-center gap-0.5 rounded px-1 text-[9.5px] font-bold text-[#7A806E] hover:bg-[#F8E2E2] hover:text-[#A61C1C]"
                              title="Báo cáo chửi thề / gạ gẫm cho Admin"
                            >
                              <Flag className="h-2.5 w-2.5" /> Báo cáo
                            </button>
                          )}

                          {isAdmin && (
                            <>
                              <button
                                type="button"
                                onClick={() => deleteWorldChatMessageAsAdmin(m.id)}
                                className="inline-flex items-center gap-0.5 rounded bg-[#F8E2E2] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#A61C1C] hover:bg-[#A61C1C] hover:text-[#FAF7F0]"
                                title="Admin xóa tin nhắn"
                              >
                                <Trash2 className="h-2.5 w-2.5" /> Xóa
                              </button>
                              {!isMine && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await applyChatMute(m.uid, {
                                      durationMs: 24 * 3600 * 1000,
                                      reason: 'Bị Admin cấm chat 24h do vi phạm quy tắc cộng đồng',
                                    });
                                    flashNotice('ok', `Đã cấm chat 24h đối với ${m.displayName}!`);
                                  }}
                                  className="inline-flex items-center gap-0.5 rounded bg-[#1E3528] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#F6CE46]"
                                  title="Admin cấm chat 24h"
                                >
                                  <VolumeX className="h-2.5 w-2.5" /> Cấm 24h
                                </button>
                              )}
                            </>
                          )}
                        </div>

                        <div
                          className={`rounded-2xl border-2 px-3.5 py-2 text-xs leading-relaxed ${
                            isMine
                              ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                              : 'border-[#D5C7A9] bg-white text-[#1F241D]'
                          }`}
                        >
                          {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
                          {renderSharedCard(m.sharedExam)}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={worldEndRef} />
            </div>

            {/* Khung nhập Chat Thế Giới + Chia sẻ bài */}
            <div className="border-t-2 border-[#D5C7A9] bg-[#F4EFE2] p-3">
              {pendingShare && (
                <div className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-[#2E5A36] bg-[#E5ECD8] px-3 py-1.5 text-xs">
                  <span className="truncate font-bold text-[#1E3528]">
                    📎 Đính kèm: <strong>{pendingShare.subjectName}</strong> — {pendingShare.examTitle}
                    {pendingShare.questionNumber ? ` (Câu ${pendingShare.questionNumber})` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPendingShare(null)}
                    className="text-xs font-black text-[#A61C1C]"
                  >
                    ✕
                  </button>
                </div>
              )}

              {showSharePicker && (
                <div className="mb-2 flex flex-wrap items-center gap-2 rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] p-2.5 text-xs">
                  <select
                    value={shareSubjectId}
                    onChange={(e) => setShareSubjectId(e.target.value)}
                    className="flex-1 rounded-lg border border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs font-bold text-[#1E3528]"
                  >
                    {SUBJECTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAttachSubject}
                    className="rounded-lg bg-[#2E5A36] px-3 py-1.5 text-xs font-extrabold text-[#FAF7F0]"
                  >
                    Gắn bài này
                  </button>
                </div>
              )}

              <form onSubmit={handleSendWorld} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowSharePicker((p) => !p)}
                  className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border-2 border-[#1E3528] bg-[#E5ECD8] px-3 text-xs font-extrabold text-[#1E3528] hover:bg-[#D7E3C3]"
                  title="Chia sẻ bài học lên Chat Thế Giới"
                >
                  <Share2 className="h-4 w-4 text-[#2E5A36]" />
                  <span className="hidden sm:inline">Chia sẻ bài</span>
                </button>
                <input
                  type="text"
                  maxLength={400}
                  disabled={muteStatus.isMuted || busy}
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder={
                    user
                      ? muteStatus.isMuted
                        ? `Đang bị cấm chat (còn ${muteStatus.remainingText})...`
                        : 'Nhắn lên Chat Thế Giới (AI tự động chặn chửi thề & gạ gẫm)...'
                      : 'Đăng nhập để tham gia Chat Thế Giới...'
                  }
                  className="min-w-0 flex-1 rounded-xl border-2 border-[#C8B99B] bg-white px-3.5 py-2 text-xs text-[#1F241D] outline-none focus:border-[#1E3528] disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={muteStatus.isMuted || busy || (!chatText.trim() && !pendingShare)}
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#1E3528] bg-[#A61C1C] px-4 text-xs font-black text-[#FAF7F0] hover:bg-[#8E1616] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Gửi</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 2: BẠN BÈ & KẾT BẠN */}
        {tab === 'friends' && (
          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            {!user ? (
              <div className="rounded-2xl border-2 border-dashed border-[#A61C1C] bg-[#F4EFE2] p-8 text-center">
                <p className="text-sm font-extrabold text-[#1E3528]">Đăng nhập để kết bạn và nhắn tin riêng!</p>
                <button
                  type="button"
                  onClick={() => onNeedAuth?.()}
                  className="mt-3 rounded-xl bg-[#A61C1C] px-5 py-2 text-xs font-extrabold text-[#FAF7F0]"
                >
                  Đăng nhập ngay
                </button>
              </div>
            ) : (
              <>
                {/* Lời mời kết bạn đến */}
                {incomingRequests.length > 0 && (
                  <div>
                    <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#A61C1C]">
                      Lời mời kết bạn mới ({incomingRequests.length})
                    </h3>
                    <div className="space-y-2">
                      {incomingRequests.map((req) => {
                        const sender = req.profiles?.[req.fromUid] || { uid: req.fromUid, displayName: 'Học viên' };
                        return (
                          <div
                            key={req.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#A61C1C] bg-[#FFF2E5] px-3.5 py-2.5"
                          >
                            <div className="flex items-center gap-2.5">
                              <UserAvatar user={sender} size="sm" />
                              <div>
                                <div className="text-xs font-extrabold text-[#1E3528]">{sender.displayName}</div>
                                <div className="text-[11px] text-[#5C6352]">Muốn kết bạn cùng học với bạn</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => acceptFriendRequest(req.id)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#2E5A36] px-3 py-1.5 text-xs font-extrabold text-[#FAF7F0]"
                              >
                                <Check className="h-3.5 w-3.5" /> Chấp nhận
                              </button>
                              <button
                                type="button"
                                onClick={() => removeFriendship(req.id)}
                                className="rounded-lg border border-[#D5C7A9] bg-[#FAF7F0] px-3 py-1.5 text-xs font-bold text-[#5C6352]"
                              >
                                Từ chối
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Danh sách bạn bè hiện tại */}
                <div>
                  <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#1E3528]">
                    Danh sách bạn bè ({acceptedFriends.length})
                  </h3>
                  {acceptedFriends.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[#C8B99B] bg-[#F4EFE2] py-5 text-center text-xs text-[#5C6352]">
                      Bạn chưa có bạn bè nào. Tìm tên bạn học bên dưới để gửi lời mời kết bạn nhé!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {acceptedFriends.map((fr) => (
                        <div
                          key={fr.friendshipId}
                          className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#D5C7A9] bg-white p-3"
                        >
                          <button
                            type="button"
                            onClick={() => setViewingUser(fr)}
                            className="flex min-w-0 items-center gap-2.5 text-left"
                          >
                            <UserAvatar user={fr} size="sm" />
                            <div className="min-w-0">
                              <div className="truncate text-xs font-extrabold text-[#1E3528]">{fr.displayName}</div>
                              {fr.customTitle && (
                                <div className="truncate text-[10px] font-bold text-[#A61C1C]">✦ {fr.customTitle}</div>
                              )}
                            </div>
                          </button>
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedFriend(fr);
                                setTab('dm');
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#1E3528] px-2.5 py-1.5 text-[11px] font-extrabold text-[#FAF7F0]"
                            >
                              <MessageCircle className="h-3 w-3" /> Nhắn tin
                            </button>
                            <button
                              type="button"
                              onClick={() => removeFriendship(fr.friendshipId)}
                              className="rounded-lg border border-[#D5C7A9] p-1.5 text-[#7A806E] hover:border-[#A61C1C] hover:text-[#A61C1C]"
                              title="Hủy kết bạn"
                            >
                              <UserMinus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Tìm & Kết bạn mới */}
                <div>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#1E3528]">
                      Tìm bạn học mới
                    </h3>
                    <div className="relative w-full sm:w-64">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C6352]" />
                      <input
                        type="text"
                        value={friendSearch}
                        onChange={(e) => setFriendSearch(e.target.value)}
                        placeholder="Nhập tên bạn học..."
                        className="w-full rounded-lg border-2 border-[#C8B99B] bg-white py-1.5 pl-8 pr-3 text-xs text-[#1F241D] outline-none focus:border-[#1E3528]"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {searchableUsers.map((u) => {
                      const rel = getRelationStatus(u.uid);
                      return (
                        <div
                          key={u.uid}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#D5C7A9] bg-[#F4EFE2] px-3 py-2"
                        >
                          <button
                            type="button"
                            onClick={() => setViewingUser(u)}
                            className="flex min-w-0 items-center gap-2 text-left"
                          >
                            <UserAvatar user={u} size="xs" />
                            <span className="truncate text-xs font-bold text-[#1E3528]">{u.displayName}</span>
                          </button>
                          {rel === 'friends' ? (
                            <span className="inline-flex items-center gap-1 rounded bg-[#E5ECD8] px-2 py-1 text-[10px] font-extrabold text-[#2E5A36]">
                              <UserCheck className="h-3 w-3" /> Bạn bè
                            </span>
                          ) : rel === 'sent' ? (
                            <span className="rounded bg-[#EAE1CE] px-2 py-1 text-[10px] font-bold text-[#5C6352]">
                              Đã gửi lời mời
                            </span>
                          ) : rel === 'incoming' ? (
                            <span className="rounded bg-[#FFF2E5] px-2 py-1 text-[10px] font-extrabold text-[#A61C1C]">
                              Đang chờ duyệt
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleAddFriend(u)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#1E3528] bg-[#FAF7F0] px-2.5 py-1 text-[11px] font-extrabold text-[#1E3528] hover:bg-[#1E3528] hover:text-[#FAF7F0]"
                            >
                              <UserPlus className="h-3 w-3" /> Kết bạn
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 3: NHẮN TIN RIÊNG 1-1 (DM) + NÚT BÁO CÁO GẠ GẪM */}
        {tab === 'dm' && (
          <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
            {/* Cột trái: Danh sách bạn bè */}
            <aside className="max-h-36 w-full shrink-0 overflow-y-auto border-b border-[#D5C7A9] bg-[#F4EFE2] p-2.5 sm:max-h-none sm:w-56 sm:border-b-0 sm:border-r">
              {acceptedFriends.length === 0 ? (
                <div className="p-3 text-center text-[11px] text-[#5C6352]">
                  Hãy kết bạn ở tab <strong>Bạn bè</strong> trước để nhắn tin riêng nhé!
                </div>
              ) : (
                <div className="space-y-1.5">
                  {acceptedFriends.map((fr) => {
                    const active = selectedFriend?.uid === fr.uid;
                    return (
                      <button
                        key={fr.uid}
                        type="button"
                        onClick={() => setSelectedFriend(fr)}
                        className={`flex w-full items-center gap-2 rounded-xl border-2 px-2.5 py-2 text-left transition ${
                          active
                            ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                            : 'border-transparent bg-[#FAF7F0] text-[#1E3528] hover:border-[#D5C7A9]'
                        }`}
                      >
                        <UserAvatar user={fr} size="xs" />
                        <span className="truncate text-xs font-extrabold">{fr.displayName}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </aside>

            {/* Cột phải: Nội dung chat riêng */}
            <div className="flex min-h-0 flex-1 flex-col">
              {!selectedFriend ? (
                <div className="flex flex-1 items-center justify-center p-6 text-center text-xs text-[#5C6352]">
                  Chọn một người bạn bên trái để bắt đầu trò chuyện &amp; trao đổi bài học!
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2 border-b border-[#D5C7A9] bg-[#FAF7F0] px-4 py-2.5">
                    <button
                      type="button"
                      onClick={() => setViewingUser(selectedFriend)}
                      className="flex items-center gap-2 text-left"
                    >
                      <UserAvatar user={selectedFriend} size="xs" />
                      <span className="text-xs font-extrabold text-[#1E3528]">{selectedFriend.displayName}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const lastFriendMsg = [...dmMessages].reverse().find((m) => m.uid === selectedFriend.uid);
                        setReportingTarget({
                          source: 'Nhắn tin riêng (DM)',
                          accusedUid: selectedFriend.uid,
                          accusedName: selectedFriend.displayName,
                          messageText: lastFriendMsg?.text || '[Hành vi gạ gẫm / quấy rối trong tin nhắn riêng]',
                        });
                        setReportReason('Gạ gẫm / Quấy rối');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#A61C1C] bg-[#F8E2E2] px-2.5 py-1 text-[11px] font-extrabold text-[#A61C1C] hover:bg-[#A61C1C] hover:text-[#FAF7F0]"
                    >
                      <ShieldAlert className="h-3.5 w-3.5" />
                      <span>Báo cáo gạ gẫm / quấy rối</span>
                    </button>
                  </div>

                  <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
                    {dmMessages.length === 0 ? (
                      <div className="py-10 text-center text-xs text-[#5C6352]">
                        Hãy gửi lời chào đến <strong>{selectedFriend.displayName}</strong>!
                      </div>
                    ) : (
                      dmMessages.map((m) => {
                        const isMine = m.uid === user?.uid;
                        return (
                          <div key={m.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                            <div className="mb-0.5 flex items-center gap-1.5 text-[10px] text-[#7A806E]">
                              <span>{formatShortTime(m.createdAt)}</span>
                              {!isMine && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReportingTarget({
                                      source: 'Nhắn tin riêng (DM)',
                                      accusedUid: selectedFriend.uid,
                                      accusedName: selectedFriend.displayName,
                                      messageText: m.text || '[Tin nhắn riêng]',
                                    });
                                    setReportReason('Gạ gẫm / Quấy rối');
                                  }}
                                  className="inline-flex items-center gap-0.5 font-bold text-[#A61C1C] hover:underline"
                                >
                                  <Flag className="h-2.5 w-2.5" /> Báo cáo
                                </button>
                              )}
                            </div>
                            <div
                              className={`max-w-[82%] rounded-2xl border-2 px-3.5 py-2 text-xs leading-relaxed ${
                                isMine
                                  ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                                  : 'border-[#D5C7A9] bg-white text-[#1F241D]'
                              }`}
                            >
                              {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
                              {renderSharedCard(m.sharedExam)}
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={dmEndRef} />
                  </div>

                  <form
                    onSubmit={handleSendDm}
                    className="flex items-center gap-2 border-t border-[#D5C7A9] bg-[#F4EFE2] p-3"
                  >
                    <input
                      type="text"
                      maxLength={400}
                      disabled={muteStatus.isMuted || busy}
                      value={dmText}
                      onChange={(e) => setDmText(e.target.value)}
                      placeholder={
                        muteStatus.isMuted
                          ? `Đang bị cấm chat (còn ${muteStatus.remainingText})...`
                          : `Nhắn riêng với ${selectedFriend.displayName}...`
                      }
                      className="min-w-0 flex-1 rounded-xl border-2 border-[#C8B99B] bg-white px-3.5 py-2 text-xs text-[#1F241D] outline-none focus:border-[#1E3528]"
                    />
                    <button
                      type="submit"
                      disabled={muteStatus.isMuted || busy || !dmText.trim()}
                      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#1E3528] bg-[#A61C1C] px-4 text-xs font-black text-[#FAF7F0] hover:bg-[#8E1616] disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Gửi</span>
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Hộp thoại Báo cáo Gạ gẫm / Quấy rối gửi lên Admin */}
      {reportingTarget && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-black/70 p-4"
          onClick={() => setReportingTarget(null)}
        >
          <form
            onSubmit={handleSubmitReport}
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-pop w-full max-w-md overflow-hidden rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] shadow-[6px_6px_0px_#1E3528]"
          >
            <div className="border-b-2 border-[#1E3528] bg-[#A61C1C] px-5 py-3 text-[#FAF7F0]">
              <h3 className="font-display text-lg font-bold uppercase tracking-wider">
                Báo Cáo Vi Phạm / Gạ Gẫm
              </h3>
              <p className="text-[11px] text-[#F4EFE2]">
                Người bị báo cáo: <strong>{reportingTarget.accusedName}</strong> ({reportingTarget.source})
              </p>
            </div>
            <div className="space-y-3 p-5">
              <div className="rounded-xl border border-[#D5C7A9] bg-[#F4EFE2] p-2.5 text-xs italic text-[#1E3528]">
                “{reportingTarget.messageText}”
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-extrabold uppercase text-[#1E3528]">Lý do báo cáo</label>
                <div className="flex flex-wrap gap-1.5">
                  {CHAT_REPORT_REASONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setReportReason(r)}
                      className={`rounded-lg border-2 px-2.5 py-1 text-xs font-bold ${
                        reportReason === r
                          ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                          : 'border-[#D5C7A9] bg-[#F4EFE2] text-[#1E3528]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                rows={2}
                maxLength={300}
                value={reportDetail}
                onChange={(e) => setReportDetail(e.target.value)}
                placeholder="Mô tả thêm để Admin xem xét và xử lý (không bắt buộc)..."
                className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-3 py-2 text-xs text-[#1F241D] outline-none focus:border-[#1E3528]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportingTarget(null)}
                  className="rounded-xl border-2 border-[#D5C7A9] bg-[#EAE1CE] px-4 py-1.5 text-xs font-extrabold text-[#1E3528]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="rounded-xl border-2 border-[#1E3528] bg-[#A61C1C] px-4 py-1.5 text-xs font-black text-[#FAF7F0]"
                >
                  Gửi lên Admin
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {viewingUser && (
        <UserProfileViewerModal targetUser={viewingUser} onClose={() => setViewingUser(null)} />
      )}
    </div>
  );
}
