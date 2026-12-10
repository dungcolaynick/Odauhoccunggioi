import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Users,
  Copy,
  Check,
  Play,
  Clock,
  CheckCircle2,
  XCircle,
  Trophy,
  Bot,
  Sparkles,
  LogIn,
  ArrowRight,
  MessageSquare,
  Send,
  UserX,
  Sticker,
  Eye,
  EyeOff,
  BookOpen,
} from 'lucide-react';
import MathText from './MathText';
import UserAvatar from './UserAvatar';
import UserProfileViewerModal from './UserProfileViewerModal';
import CoopStickerOverlay, { useCoopStickerPalette } from './CoopStickerOverlay';
import CoopBossBattleStage from './CoopBossBattleStage';
import { SUBJECTS, parseOption } from '../utils/examLoader';
import { getCoopRankTier, recordCoopResult } from '../utils/rankSystem';
import {
  MAX_COOP_PLAYERS,
  createCoopRoom,
  joinCoopRoom,
  addCoopBotTeammate,
  kickCoopMember,
  startCoopMatch,
  updateCoopDuration,
  submitCoopAnswer,
  finishCoopMatch,
  sendCoopChatMessage,
  subscribeCoopRoom,
  calculateCoopRankBreakdown,
} from '../utils/coopService';

export default function CoopArenaModal({
  user,
  exams,
  initialRoomCode = '',
  onNeedAuth,
  onUserUpdated,
  onClose,
}) {
  // Chỉ lấy các đề có câu hỏi trắc nghiệm hợp lệ để thi Hợp sức
  const validCoopExams = useMemo(() => {
    return (exams || [])
      .map((ex) => {
        const mcQuestions = (ex.questions || []).filter(
          (q) => q.type === 'trac_nghiem' && Array.isArray(q.options) && q.options.length >= 2
        );
        return { ...ex, mcQuestions };
      })
      .filter((ex) => ex.mcQuestions.length >= 3);
  }, [exams]);

  const availableSubjects = useMemo(() => {
    const subjSet = new Set(validCoopExams.map((ex) => ex.subjectId));
    const list = SUBJECTS.filter((s) => subjSet.has(s.id));
    return list.length > 0 ? list : SUBJECTS;
  }, [validCoopExams]);

  const [room, setRoom] = useState(null);
  const [myMemberUid, setMyMemberUid] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState(initialRoomCode || '');
  const [selectedSubject, setSelectedSubject] = useState(() => availableSubjects[0]?.id || 'giai_tich_1');
  const [selectedExamUid, setSelectedExamUid] = useState('');
  const [customDurationMin, setCustomDurationMin] = useState(70);
  const [isUnlimitedTime, setIsUnlimitedTime] = useState(false);
  const [activeQIdx, setActiveQIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [awardedInfo, setAwardedInfo] = useState(null);
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [viewingUser, setViewingUser] = useState(null);
  const [editingStickers, setEditingStickers] = useState(false);
  const [hideStickers, setHideStickers] = useState(false);
  const [showChatStickerTray, setShowChatStickerTray] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [reviewFilter, setReviewFilter] = useState('wrong'); // 'wrong' | 'all'

  const chatStickerPalette = useCoopStickerPalette(user);
  const rewardedRef = useRef(false);
  const chatEndRef = useRef(null);
  const stickerCanvasRef = useRef(null);
  const roomRef = useRef(room);
  roomRef.current = room;

  const stickerCount = useMemo(() => Object.keys(room?.stickers || {}).length, [room?.stickers]);

  const messagesList = useMemo(() => (Array.isArray(room?.messages) ? room.messages : []), [room?.messages]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messagesList.length]);

  const subjectExams = useMemo(
    () => validCoopExams.filter((ex) => ex.subjectId === selectedSubject),
    [validCoopExams, selectedSubject]
  );

  useEffect(() => {
    if (!availableSubjects.some((s) => s.id === selectedSubject) && availableSubjects[0]) {
      setSelectedSubject(availableSubjects[0].id);
    }
  }, [availableSubjects, selectedSubject]);

  useEffect(() => {
    if (subjectExams.length === 0) {
      setSelectedExamUid('');
      return;
    }
    if (!subjectExams.some((ex) => ex.uid === selectedExamUid)) {
      setSelectedExamUid(subjectExams[0].uid);
    }
  }, [subjectExams, selectedExamUid]);

  const selectedExam = useMemo(
    () => subjectExams.find((ex) => ex.uid === selectedExamUid) || subjectExams[0] || null,
    [subjectExams, selectedExamUid]
  );

  useEffect(() => {
    if (selectedExam?.duration) {
      setCustomDurationMin(Number(selectedExam.duration) || 70);
    }
  }, [selectedExam?.uid, selectedExam?.duration]);

  const coopTier = useMemo(() => getCoopRankTier(user?.coopScore || 0), [user?.coopScore]);

  useEffect(() => {
    if (!room) {
      setEditingStickers(false);
      setShowChatStickerTray(false);
      setHideStickers(false);
      setShowReview(false);
      setReviewFilter('wrong');
    }
  }, [room]);

  // Đăng ký đồng bộ phòng Hợp sức real-time (tự rời phòng nếu bị chủ phòng kick)
  useEffect(() => {
    if (!room?.code) return undefined;
    const unsub = subscribeCoopRoom(room.code, room.isCloud, (updated) => {
      const myUid = myMemberUid || user?.uid;
      const roster = updated?.players || updated?.members || {};
      if (myUid && updated?.hostUid !== myUid && !roster[myUid]) {
        setRoom(null);
        setError('Bạn đã bị Chủ phòng mời ra khỏi phòng Hợp sức.');
        return;
      }
      setRoom(updated);
    });
    return () => unsub && unsub();
  }, [room?.code, room?.isCloud, myMemberUid, user?.uid]);

  // Tự động join nếu vào từ link mời (?coop=CODE)
  useEffect(() => {
    if (!initialRoomCode || !user || room) return;
    handleJoinRoom(initialRoomCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRoomCode, user?.uid]);

  const activeUid = myMemberUid || user?.uid || '';

  // Đếm ngược thời gian khi đang làm bài (hoặc đếm xuôi nếu chọn Không giới hạn)
  useEffect(() => {
    if (!room || room.status !== 'playing' || !room.startedAt) return undefined;
    const isUnlimited = !room.durationSec || room.durationSec <= 0;
    const tick = () => {
      const elapsed = Math.max(0, Math.floor((Date.now() - room.startedAt) / 1000));
      if (isUnlimited) {
        setTimeLeft(elapsed);
        return;
      }
      const rem = Math.max(0, room.durationSec - elapsed);
      setTimeLeft(rem);
      if (rem <= 0 && room.hostUid === activeUid) {
        finishCoopMatch({ roomCode: room.code, isCloud: room.isCloud });
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [room?.status, room?.startedAt, room?.durationSec, room?.code, room?.isCloud, room?.hostUid, activeUid]);

  // Bot đồng đội hỗ trợ giải các câu chưa có người làm (chỉ chạy trên máy Đội trưởng)
  useEffect(() => {
    if (!room || room.status !== 'playing' || room.hostUid !== activeUid) return undefined;
    const bots = Object.values(room.members || {}).filter((m) => m.isBot);
    if (bots.length === 0) return undefined;

    const id = setInterval(() => {
      const curr = roomRef.current;
      if (!curr || curr.status !== 'playing') return;
      const unsolved = (curr.questions || []).filter((q) => !curr.teamAnswers?.[q.idx]);
      if (unsolved.length === 0) return;

      const bot = bots[Math.floor(Math.random() * bots.length)];
      const targetQ = unsolved[Math.floor(Math.random() * unsolved.length)];
      const optionKeys = (targetQ.options || []).map((o, idx) =>
        typeof o === 'string' ? parseOption(o, idx).key : o.key || String.fromCharCode(65 + idx)
      );
      if (optionKeys.length === 0) return;

      // Bot trả lời đúng khoảng 75%
      const pickCorrect = Math.random() < 0.75;
      const wrongKeys = optionKeys.filter((k) => k !== targetQ.answer);
      const chosen = pickCorrect || wrongKeys.length === 0
        ? targetQ.answer
        : wrongKeys[Math.floor(Math.random() * wrongKeys.length)];

      submitCoopAnswer({
        roomCode: curr.code,
        isCloud: curr.isCloud,
        userId: bot.uid,
        userName: bot.displayName,
        questionIdx: targetQ.idx,
        selectedKey: chosen,
        correctKey: targetQ.answer,
      });
    }, 8000);

    return () => clearInterval(id);
  }, [room?.status, room?.hostUid, room?.code, user?.uid]);

  // Tự động cộng Điểm Rank Hợp Tác khi trận kết thúc
  useEffect(() => {
    if (!room || room.status !== 'finished' || !user || rewardedRef.current) return;
    rewardedRef.current = true;
    const breakdown = calculateCoopRankBreakdown(room, activeUid);
    setAwardedInfo(breakdown);
    recordCoopResult(user, {
      deltaCoopScore: breakdown.total,
      teamPassed: breakdown.accuracy >= 50,
    }).then((u) => {
      if (u) onUserUpdated?.(u);
    });
  }, [room, user, activeUid, onUserUpdated]);

  const handleCreateRoom = async () => {
    if (!user) {
      onNeedAuth?.();
      return;
    }
    setError('');
    if (!selectedExam || selectedExam.mcQuestions.length < 3) {
      setError('Đề này chưa đủ câu hỏi trắc nghiệm để tạo phòng Hợp sức.');
      return;
    }
    const picked = selectedExam.mcQuestions;
    const parsedMin = Math.max(1, Math.min(999, Math.round(Number(customDurationMin) || Number(selectedExam.duration) || 70)));
    const finalDurationSec = isUnlimitedTime ? 0 : parsedMin * 60;
    setBusy(true);
    try {
      const subjName = SUBJECTS.find((s) => s.id === selectedExam.subjectId)?.name || 'Môn học';
      const created = await createCoopRoom({
        hostUser: user,
        subjectId: selectedExam.subjectId,
        subjectName: subjName,
        examTitle: selectedExam.exam_title,
        questionCount: picked.length,
        durationSec: finalDurationSec,
        questions: picked,
      });
      rewardedRef.current = false;
      setAwardedInfo(null);
      setActiveQIdx(0);
      setMyMemberUid(created.myMemberUid || user.uid);
      setRoom(created);
    } catch (err) {
      setError(err?.message || 'Không thể tạo phòng Hợp sức.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoinRoom = async (codeOverride) => {
    if (!user) {
      onNeedAuth?.();
      return;
    }
    const targetCode = String(codeOverride ?? roomCodeInput).trim().toUpperCase();
    if (!targetCode) {
      setError('Vui lòng nhập mã phòng 6 ký tự.');
      return;
    }
    setError('');
    setBusy(true);
    try {
      const joined = await joinCoopRoom({ roomCode: targetCode, user });
      rewardedRef.current = false;
      setAwardedInfo(null);
      setActiveQIdx(0);
      setMyMemberUid(joined.myMemberUid || user.uid);
      setRoom(joined);
    } catch (err) {
      setError(err?.message || 'Không tìm thấy phòng Hợp sức.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyInvite = () => {
    if (!room?.code) return;
    const url = `${window.location.origin}${window.location.pathname}?coop=${room.code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAnswerOption = async (optKey) => {
    if (!room || room.status !== 'playing' || !user) return;
    const q = room.questions?.[activeQIdx];
    if (!q || room.teamAnswers?.[q.idx]?.selected === optKey) return;
    await submitCoopAnswer({
      roomCode: room.code,
      isCloud: room.isCloud,
      userId: activeUid,
      userName: user.displayName || 'Đồng đội',
      questionIdx: q.idx,
      selectedKey: optKey,
      correctKey: q.answer,
    });
  };

  const memberAnsweredMap = useMemo(() => {
    const map = {};
    Object.values(room?.teamAnswers || {}).forEach((a) => {
      if (a?.solvedByUid) {
        map[a.solvedByUid] = (map[a.solvedByUid] || 0) + 1;
      }
    });
    return map;
  }, [room?.teamAnswers]);

  const membersList = useMemo(() => {
    const list = Object.values(room?.players || room?.members || {});
    if (room?.status === 'finished') {
      return list.sort((a, b) => (b.correctCount || 0) - (a.correctCount || 0));
    }
    return list.sort((a, b) => (memberAnsweredMap[b.uid] || 0) - (memberAnsweredMap[a.uid] || 0));
  }, [room?.players, room?.members, room?.status, memberAnsweredMap]);

  const answeredCount = useMemo(
    () => Object.keys(room?.teamAnswers || {}).length,
    [room?.teamAnswers]
  );

  const formatClock = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const currentQuestion = room?.questions?.[activeQIdx] || null;
  const currentTeamAns = currentQuestion ? room?.teamAnswers?.[currentQuestion.idx] : null;
  const isHost = Boolean(room && activeUid && room.hostUid === activeUid);

  const handleSendChat = async (overrideText) => {
    if (!room || !user) return;
    const msgText = String(overrideText ?? chatInput).trim();
    if (!msgText) return;
    if (overrideText === undefined) setChatInput('');
    setSendingChat(true);
    try {
      await sendCoopChatMessage({
        roomCode: room.code,
        isCloud: room.isCloud,
        userId: activeUid,
        userName: user.displayName || 'Đồng đội',
        text: msgText,
      });
    } finally {
      setSendingChat(false);
    }
  };

  const handleSendChatSticker = async (stk) => {
    if (!room || !user || !stk?.src) return;
    setShowChatStickerTray(false);
    setSendingChat(true);
    try {
      await sendCoopChatMessage({
        roomCode: room.code,
        isCloud: room.isCloud,
        userId: activeUid,
        userName: user.displayName || 'Đồng đội',
        stickerSrc: stk.src,
        stickerLabel: stk.label,
      });
    } finally {
      setSendingChat(false);
    }
  };

  const formatMsgTime = (ts) => {
    if (!ts) return '';
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#142018]/75 p-3 sm:p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && room?.status !== 'playing') onClose();
      }}
    >
      <div
        className={`animate-modal-pop flex max-h-[92vh] w-full flex-col overflow-hidden rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] shadow-[6px_6px_0px_#1E3528] ${
          room ? 'max-w-5xl' : 'max-w-4xl'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#1E3528] bg-[#1E3528] px-5 py-3.5 text-[#FAF7F0]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#F6CE46] bg-[#2E5A36] text-lg">
              🤝
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-bold uppercase tracking-wider sm:text-xl">
                  Đấu Trường Hợp Sức (Tối đa {MAX_COOP_PLAYERS} người)
                </h2>
                {room?.code && (
                  <>
                    <span className="rounded-md border border-[#F6CE46] bg-[#A61C1C] px-2 py-0.5 text-[11px] font-black tracking-widest text-[#FAF7F0]">
                      MÃ: {room.code}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                        room.isCloud ? 'bg-[#E5ECD8] text-[#1E3528]' : 'bg-[#EAE1CE] text-[#5C6352]'
                      }`}
                    >
                      {room.isCloud ? '🌐 Online' : '💻 Nội bộ'}
                    </span>
                  </>
                )}
              </div>
              <p className="text-[11px] text-[#D5C7A9]">
                Chung 1 đội giải đề cùng nhau • Tính điểm <strong>Rank Hợp Tác</strong> riêng biệt trên Bảng Vàng!
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {room && (
              <>
                {stickerCount > 0 && !editingStickers && (
                  <button
                    type="button"
                    onClick={() => setHideStickers((v) => !v)}
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-[#D5C7A9]/50 bg-[#FAF7F0]/10 px-2.5 py-1.5 text-[11px] font-bold text-[#FAF7F0] transition hover:bg-[#FAF7F0]/20"
                    title={hideStickers ? 'Hiện lại sticker trên màn hình của bạn' : 'Tạm ẩn sticker trên màn hình của bạn'}
                  >
                    {hideStickers ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    <span className="hidden sm:inline">{hideStickers ? 'Hiện sticker' : 'Ẩn'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setHideStickers(false);
                    setEditingStickers((v) => !v);
                  }}
                  className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border-2 px-3 py-1.5 text-xs font-black uppercase tracking-wide transition ${
                    editingStickers
                      ? 'border-[#FAF7F0] bg-[#A61C1C] text-[#FAF7F0]'
                      : 'border-[#1E3528] bg-[#F6CE46] text-[#1E3528] hover:brightness-95'
                  }`}
                  title="Dán, kéo thả & xoay Sticker trực tiếp lên phòng Hợp sức cùng đồng đội"
                >
                  <Sticker className="h-3.5 w-3.5 shrink-0" />
                  <span>{editingStickers ? 'Đang dán' : `Dán Sticker${stickerCount > 0 ? ` (${stickerCount})` : ''}`}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#D5C7A9]/40 bg-[#FAF7F0]/10 p-1.5 text-[#FAF7F0] transition hover:bg-[#A61C1C]"
              aria-label="Đóng"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body + Chat Đội */}
        <div className={`flex min-h-0 flex-1 flex-col overflow-hidden ${room ? 'lg:flex-row' : ''}`}>
          <div ref={stickerCanvasRef} className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
            {room && (
              <CoopStickerOverlay
                room={room}
                activeUid={activeUid}
                user={user}
                isHost={isHost}
                isEditing={editingStickers}
                hideStickers={hideStickers}
                onCloseEdit={() => setEditingStickers(false)}
                containerRef={stickerCanvasRef}
              />
            )}
            <div className="flex-1 overflow-y-auto p-5">
          {/* STAGE 1: LOBBY */}
          {!room && (
            <div className="space-y-4">
              {/* Co-op Rank Summary Banner */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#1E3528] bg-[#F4EFE2] p-3.5">
                <div className="flex items-center gap-2.5">
                  <span className={`rounded-lg border px-2.5 py-1 text-xs font-extrabold ${coopTier.color}`}>
                    {coopTier.emoji} {coopTier.label}
                  </span>
                  <span className="text-xs font-bold text-[#1E3528]">
                    Rank Hợp Tác của bạn: <strong className="text-[#A61C1C]">{user?.coopScore || 0} điểm</strong>
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-[#5C6352]">
                  Đã hợp sức: <strong>{user?.coopGames || 0}</strong> trận • Đạt yêu cầu: <strong>{user?.coopWins || 0}</strong>
                </span>
              </div>

              {error && (
                <div className="rounded-xl border border-[#A61C1C] bg-[#F8E2E2] px-3.5 py-2 text-xs font-bold text-[#A61C1C]">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Tạo đội mới */}
                <div className="rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-4 shadow-[3px_3px_0px_#D5C7A9]">
                  <h3 className="font-display text-base font-bold uppercase tracking-wide text-[#1E3528]">
                    Tạo Đội Hợp Sức Mới
                  </h3>
                  <p className="mt-0.5 text-xs text-[#5C6352]">
                    Lập đội tối đa 5 người cùng chia câu làm bài đạt điểm cao nhất.
                  </p>

                  <div className="mt-3.5 space-y-3">
                    <div>
                      <label className="mb-1 block text-[11px] font-extrabold uppercase text-[#1E3528]">
                        Chọn môn học
                      </label>
                      <select
                        value={selectedSubject}
                        onChange={(e) => setSelectedSubject(e.target.value)}
                        className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-3 py-2 text-xs font-bold text-[#1E3528] outline-none focus:border-[#1E3528]"
                      >
                        {availableSubjects.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-extrabold uppercase text-[#1E3528]">
                        Chọn đề thi
                      </label>
                      <select
                        value={selectedExam?.uid || ''}
                        onChange={(e) => setSelectedExamUid(e.target.value)}
                        disabled={subjectExams.length === 0}
                        className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-3 py-2 text-xs font-bold text-[#1E3528] outline-none focus:border-[#1E3528] disabled:opacity-60"
                      >
                        {subjectExams.map((ex) => (
                          <option key={ex.uid} value={ex.uid}>
                            {ex.exam_title} ({ex.mcQuestions.length} câu • {ex.duration} phút)
                          </option>
                        ))}
                      </select>
                    </div>

                    {selectedExam && (
                      <div className="space-y-2.5 rounded-xl border border-[#D5C7A9] bg-[#F4EFE2] p-3 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-[#5C6352]">
                          <span>
                            Trọn bộ: <strong className="text-[#1E3528]">{selectedExam.mcQuestions.length} câu hỏi</strong>
                          </span>
                          <span>
                            Mặc định đề: <strong className="text-[#2E5A36]">{selectedExam.duration} phút</strong>
                          </span>
                        </div>

                        <div className="border-t border-[#D5C7A9] pt-2">
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <label className="text-[11px] font-extrabold uppercase text-[#1E3528]">
                              ⏱️ Thời gian làm bài (tùy chỉnh)
                            </label>
                            <span className="text-[11px] font-black text-[#A61C1C]">
                              {isUnlimitedTime ? '∞ Không giới hạn' : `${customDurationMin || 1} phút`}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-1.5">
                            {[10, 15, 30, 45, 60, 90, 120].map((m) => {
                              const active = !isUnlimitedTime && Number(customDurationMin) === m;
                              return (
                                <button
                                  key={m}
                                  type="button"
                                  onClick={() => {
                                    setIsUnlimitedTime(false);
                                    setCustomDurationMin(m);
                                  }}
                                  className={`rounded-lg border px-2 py-1 text-[11px] font-extrabold transition ${
                                    active
                                      ? 'border-[#1E3528] bg-[#1E3528] text-[#F6CE46]'
                                      : 'border-[#C8B99B] bg-[#FAF7F0] text-[#1E3528] hover:border-[#1E3528]'
                                  }`}
                                >
                                  {m}p
                                </button>
                              );
                            })}
                            <button
                              type="button"
                              onClick={() => setIsUnlimitedTime((v) => !v)}
                              className={`rounded-lg border px-2 py-1 text-[11px] font-extrabold transition ${
                                isUnlimitedTime
                                  ? 'border-[#1E3528] bg-[#2E5A36] text-[#F6CE46]'
                                  : 'border-[#C8B99B] bg-[#FAF7F0] text-[#1E3528] hover:border-[#1E3528]'
                              }`}
                            >
                              ∞ Không giới hạn
                            </button>
                          </div>

                          {!isUnlimitedTime && (
                            <div className="mt-2 flex items-center gap-2">
                              <span className="text-[11px] font-bold text-[#5C6352]">Hoặc nhập tự do:</span>
                              <input
                                type="number"
                                min={1}
                                max={999}
                                value={customDurationMin}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  if (raw === '') {
                                    setCustomDurationMin('');
                                  } else {
                                    setCustomDurationMin(Math.max(1, Math.min(999, Number(raw) || 1)));
                                  }
                                }}
                                onBlur={() => {
                                  if (!customDurationMin || Number(customDurationMin) < 1) {
                                    setCustomDurationMin(Number(selectedExam.duration) || 70);
                                  }
                                }}
                                className="w-20 rounded-lg border-2 border-[#C8B99B] bg-white px-2 py-1 text-center text-xs font-black text-[#1E3528] outline-none focus:border-[#1E3528]"
                              />
                              <span className="text-[11px] font-bold text-[#1E3528]">phút (1–999)</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={busy || !selectedExam}
                      onClick={handleCreateRoom}
                      className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#1E3528] bg-[#2E5A36] px-4 py-2.5 text-xs font-black uppercase tracking-wide text-[#FAF7F0] shadow-[3px_3px_0px_#1E3528] transition hover:-translate-y-0.5 hover:bg-[#23472A] disabled:opacity-60"
                    >
                      <Users className="h-4 w-4" />
                      <span>{busy ? 'Đang tạo phòng...' : 'Tạo phòng Hợp sức'}</span>
                    </button>
                  </div>
                </div>

                {/* Vào đội bằng mã */}
                <div className="flex flex-col justify-between rounded-2xl border-2 border-[#1E3528] bg-[#F4EFE2] p-4 shadow-[3px_3px_0px_#D5C7A9]">
                  <div>
                    <h3 className="font-display text-base font-bold uppercase tracking-wide text-[#1E3528]">
                      Gia Nhập Đội Bằng Mã Phòng
                    </h3>
                    <p className="mt-0.5 text-xs text-[#5C6352]">
                      Nhập mã 6 ký tự từ Đội trưởng để vào chung team tối đa 5 người.
                    </p>

                    <div className="mt-4 space-y-2.5">
                      <input
                        type="text"
                        maxLength={8}
                        value={roomCodeInput}
                        onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                        placeholder="Nhập mã phòng (VD: BK9X2A)"
                        className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-3.5 py-2.5 text-center font-mono text-base font-black tracking-widest text-[#1E3528] uppercase outline-none focus:border-[#1E3528]"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleJoinRoom()}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#1E3528] bg-[#A61C1C] px-4 py-2.5 text-xs font-black uppercase tracking-wide text-[#FAF7F0] shadow-[3px_3px_0px_#1E3528] transition hover:-translate-y-0.5 hover:bg-[#8E1616] disabled:opacity-60"
                      >
                        <LogIn className="h-4 w-4" />
                        <span>Vào đội ngay</span>
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl border border-[#D5C7A9] bg-[#FAF7F0] p-3 text-[11px] leading-relaxed text-[#5C6352]">
                    <strong className="text-[#1E3528]">Cách tính điểm Rank Hợp Tác:</strong>
                    <br />• Mỗi câu cả đội giải đúng: <strong>+10đ</strong>
                    <br />• Thưởng độ chính xác đội (≥50% / ≥75% / ≥90%): <strong>+10 / +25 / +45đ</strong>
                    <br />• Thưởng đội đông người (2→5 thành viên): <strong>+8đ / đồng đội</strong>
                    <br />• Thưởng đóng góp cá nhân: <strong>+4đ / câu bạn giải đúng</strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 2: WAITING ROOM */}
          {room && room.status === 'waiting' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#1E3528] bg-[#F4EFE2] p-4">
                <div>
                  <div className="text-xs font-bold text-[#5C6352]">
                    Đề thi: <strong className="text-[#1E3528]">{room.examTitle || room.subjectName}</strong> •{' '}
                    <strong>{room.questionCount} câu</strong> •{' '}
                    <strong className="text-[#A61C1C]">
                      {room.durationSec > 0 ? `${Math.round(room.durationSec / 60)} phút` : '∞ Không giới hạn'}
                    </strong>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#2E5A36]">
                    Môn {room.subjectName} • Thành viên trong đội: <strong>{membersList.length}/{MAX_COOP_PLAYERS}</strong>
                  </div>
                  {isHost && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-extrabold text-[#1E3528]">⏱️ Đổi nhanh:</span>
                      {[15, 30, 60, 90, 120].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() =>
                            updateCoopDuration({
                              roomCode: room.code,
                              isCloud: room.isCloud,
                              durationSec: m * 60,
                            })
                          }
                          className={`rounded-md border px-2 py-0.5 text-[10.5px] font-extrabold transition ${
                            room.durationSec === m * 60
                              ? 'border-[#1E3528] bg-[#1E3528] text-[#F6CE46]'
                              : 'border-[#C8B99B] bg-[#FAF7F0] text-[#1E3528] hover:border-[#1E3528]'
                          }`}
                        >
                          {m}p
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          updateCoopDuration({
                            roomCode: room.code,
                            isCloud: room.isCloud,
                            durationSec: 0,
                          })
                        }
                        className={`rounded-md border px-2 py-0.5 text-[10.5px] font-extrabold transition ${
                          !room.durationSec || room.durationSec <= 0
                            ? 'border-[#1E3528] bg-[#2E5A36] text-[#F6CE46]'
                            : 'border-[#C8B99B] bg-[#FAF7F0] text-[#1E3528] hover:border-[#1E3528]'
                        }`}
                      >
                        ∞ Không giới hạn
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E3528] bg-[#FAF7F0] px-3 py-1.5 text-xs font-extrabold text-[#1E3528] hover:bg-[#EAE1CE]"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-[#2E5A36]" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? 'Đã copy link mời!' : 'Copy link mời đội'}</span>
                  </button>
                  {isHost && membersList.length < MAX_COOP_PLAYERS && (
                    <button
                      type="button"
                      onClick={() => addCoopBotTeammate({ roomCode: room.code, isCloud: room.isCloud })}
                      className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E3528] bg-[#E5ECD8] px-3 py-1.5 text-xs font-extrabold text-[#1E3528] hover:bg-[#D7E3C3]"
                    >
                      <Bot className="h-3.5 w-3.5 text-[#4A5D23]" />
                      <span>+ Bot Đồng Đội</span>
                    </button>
                  )}
                </div>
              </div>

              {/* 5 Slots Grid */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
                {Array.from({ length: MAX_COOP_PLAYERS }).map((_, i) => {
                  const member = membersList[i];
                  return (
                    <div
                      key={i}
                      className={`relative flex flex-col items-center justify-center rounded-xl border-2 p-3 text-center ${
                        member
                          ? 'border-[#1E3528] bg-[#FAF7F0]'
                          : 'border-dashed border-[#C8B99B] bg-[#F4EFE2] opacity-70'
                      }`}
                    >
                      {member ? (
                        <>
                          {isHost && member.uid !== room.hostUid && (
                            <button
                              type="button"
                              onClick={() =>
                                kickCoopMember({
                                  roomCode: room.code,
                                  isCloud: room.isCloud,
                                  targetUid: member.uid,
                                })
                              }
                              className="absolute right-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-md border border-[#A61C1C] bg-[#F8E2E2] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#A61C1C] transition hover:bg-[#A61C1C] hover:text-[#FAF7F0]"
                              title={member.isBot ? 'Kick Bot khỏi đội' : `Kick ${member.displayName} khỏi phòng`}
                            >
                              <UserX className="h-2.5 w-2.5" />
                              <span>Kick</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => !member.isBot && setViewingUser(member)}
                            className={`flex flex-col items-center ${member.isBot ? 'cursor-default' : 'cursor-pointer hover:opacity-85'}`}
                            title={member.isBot ? member.displayName : 'Bấm để xem hồ sơ & phóng to ảnh đại diện'}
                          >
                            <UserAvatar user={member} size="md" />
                            <div className="mt-2 w-full truncate text-xs font-extrabold text-[#1E3528]">
                              {member.displayName}
                            </div>
                          </button>
                          <span className="mt-1 rounded bg-[#EAE1CE] px-1.5 py-0.5 text-[10px] font-bold text-[#5C6352]">
                            {member.uid === room.hostUid ? '👑 Đội trưởng' : member.isBot ? '🤖 Bot AI' : 'Thành viên'}
                          </span>
                        </>
                      ) : (
                        <>
                          <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-dashed border-[#C8B99B] text-base text-[#8C8472]">
                            +
                          </div>
                          <span className="mt-2 text-[11px] font-bold text-[#8C8472]">Chỗ trống {i + 1}</span>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setRoom(null)}
                  className="rounded-xl border-2 border-[#D5C7A9] bg-[#EAE1CE] px-4 py-2 text-xs font-extrabold text-[#1E3528]"
                >
                  Rời phòng
                </button>

                {isHost ? (
                  <button
                    type="button"
                    onClick={() => startCoopMatch({ roomCode: room.code, isCloud: room.isCloud })}
                    className="inline-flex items-center gap-2 rounded-xl border-2 border-[#1E3528] bg-[#A61C1C] px-6 py-2.5 text-xs font-black uppercase tracking-wide text-[#FAF7F0] shadow-[3px_3px_0px_#1E3528] transition hover:-translate-y-0.5 hover:bg-[#8E1616]"
                  >
                    <Play className="h-4 w-4" />
                    <span>Bắt đầu Hợp sức ({membersList.length} người)</span>
                  </button>
                ) : (
                  <span className="text-xs font-bold text-[#5C6352]">Đang chờ Đội trưởng bấm Bắt đầu...</span>
                )}
              </div>
            </div>
          )}

          {/* STAGE 3: PLAYING TOGETHER */}
          {room && room.status === 'playing' && currentQuestion && (
            <div className="space-y-4">
              {/* Team Live HUD */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#1E3528] bg-[#1E3528] px-4 py-2.5 text-[#FAF7F0]">
                <div className="flex items-center gap-3 text-xs font-extrabold">
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#2E5A36] px-2.5 py-1 text-[#F6CE46]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Đội đã làm: {answeredCount}/{room.questions.length}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#A61C1C] px-2.5 py-1">
                    <Clock className="h-3.5 w-3.5" />
                    {!room.durationSec || room.durationSec <= 0
                      ? `∞ Không giới hạn (${formatClock(timeLeft)})`
                      : formatClock(timeLeft)}
                  </span>
                </div>

                {isHost && (
                  <button
                    type="button"
                    onClick={() => finishCoopMatch({ roomCode: room.code, isCloud: room.isCloud })}
                    className="rounded-lg border border-[#F6CE46] bg-[#F6CE46] px-3 py-1 text-xs font-black text-[#1E3528] hover:brightness-95"
                  >
                    Nộp bài đội ({answeredCount}/{room.questions.length})
                  </button>
                )}
              </div>

              {/* Sân đấu Hoạt họa: Đồng đội vs Boss Hải Cẩu */}
              <CoopBossBattleStage
                mode="playing"
                members={membersList}
                teamAnswers={room.teamAnswers}
                totalQuestions={room.questions.length}
                memberAnsweredMap={memberAnsweredMap}
              />

              {/* Teammates contribution strip */}
              <div className="flex flex-wrap gap-2">
                {membersList.map((m) => (
                  <div
                    key={m.uid}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D5C7A9] bg-[#F4EFE2] px-2.5 py-1 text-[11px] font-bold text-[#1E3528]"
                  >
                    <UserAvatar user={m} size="xs" />
                    <span className="max-w-[90px] truncate">{m.displayName}</span>
                    <span className="rounded bg-[#EAE1CE] px-1.5 py-0.5 text-[10px] font-black text-[#1E3528]">
                      {memberAnsweredMap[m.uid] ?? m.answeredCount ?? 0} câu
                    </span>
                  </div>
                ))}
              </div>

              {/* Question Navigator (Team shared status — neutral until submit) */}
              <div className="flex flex-wrap gap-1.5">
                {room.questions.map((q) => {
                  const ans = room.teamAnswers?.[q.idx];
                  const isCurrent = activeQIdx === q.idx;
                  const cls = ans
                    ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                    : 'border-[#D5C7A9] bg-[#FAF7F0] text-[#1E3528]';

                  return (
                    <button
                      key={q.idx}
                      type="button"
                      onClick={() => setActiveQIdx(q.idx)}
                      className={`h-8 w-8 rounded-lg border-2 text-xs font-extrabold transition ${cls} ${
                        isCurrent ? 'ring-2 ring-[#F6CE46] ring-offset-1' : ''
                      }`}
                      title={ans ? `Chọn lần cuối: ${ans.solvedByName} (${ans.selected})` : `Câu ${q.number} — Chưa làm`}
                    >
                      {q.number}
                    </button>
                  );
                })}
              </div>

              {/* Active Question Card */}
              <div className="rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-4 shadow-[4px_4px_0px_#D5C7A9]">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-md bg-[#1E3528] px-2.5 py-0.5 text-xs font-extrabold text-[#FAF7F0]">
                    Câu {currentQuestion.number} / {room.questions.length}
                  </span>
                  {currentTeamAns ? (
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-[#1E3528] bg-[#EAE1CE] px-2.5 py-0.5 text-xs font-extrabold text-[#1E3528]">
                      <span>Chọn lần cuối: {currentTeamAns.solvedByName}</span>
                      <span className="rounded bg-[#1E3528] px-1.5 py-0.5 text-[10px] font-black text-[#F6CE46]">
                        {currentTeamAns.selected}
                      </span>
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-[#5C6352]">
                      Chưa có ai chọn • Có thể đổi đáp án trước khi nộp
                    </span>
                  )}
                </div>

                <div className="text-sm font-semibold leading-relaxed text-[#1F241D]">
                  <MathText text={currentQuestion.question} />
                </div>

                {currentQuestion.svg && (
                  <div
                    className="my-3 block overflow-x-auto rounded-xl border border-[#D5C7A9] bg-white p-2 [&_svg]:mx-auto [&_svg]:block"
                    dangerouslySetInnerHTML={{ __html: currentQuestion.svg }}
                  />
                )}

                {currentQuestion.image && (
                  <img
                    src={currentQuestion.image}
                    alt={currentQuestion.imageCaption || 'Hình minh họa'}
                    className="mx-auto my-3 block max-h-56 rounded-xl border border-[#D5C7A9] object-contain"
                  />
                )}

                {currentQuestion.table?.headers && Array.isArray(currentQuestion.table.rows) && (
                  <div className="my-3 overflow-x-auto rounded-xl border border-[#D5C7A9] bg-white">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#EAE1CE] text-[#1E3528]">
                          {currentQuestion.table.headers.map((h, hIdx) => (
                            <th key={hIdx} className="border border-[#D5C7A9] px-3 py-1.5 font-bold">
                              <MathText text={String(h)} />
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {currentQuestion.table.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="border border-[#D5C7A9] px-3 py-1.5 text-center">
                                <MathText text={String(cell)} />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(currentQuestion.options || []).map((opt, idx) => {
                    const parsed =
                      typeof opt === 'string'
                        ? parseOption(opt, idx)
                        : { key: opt.key || String.fromCharCode(65 + idx), label: opt.text || '' };
                    const key = parsed.key;
                    const text = parsed.label;
                    const isSelected = currentTeamAns?.selected === key;

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleAnswerOption(key)}
                        className={`flex items-start gap-2.5 rounded-xl border-2 px-3.5 py-2.5 text-left text-xs font-bold transition ${
                          isSelected
                            ? 'border-[#1E3528] bg-[#EAE1CE] text-[#1E3528] shadow-[2px_2px_0px_#1E3528]'
                            : 'border-[#D5C7A9] bg-white text-[#1F241D] hover:border-[#1E3528] hover:bg-[#F4EFE2]'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-black ${
                            isSelected
                              ? 'border-[#1E3528] bg-[#1E3528] text-[#F6CE46]'
                              : 'border-[#1E3528] bg-[#EAE1CE] text-[#1E3528]'
                          }`}
                        >
                          {key}
                        </span>
                        <span className="min-w-0 flex-1 overflow-x-auto overflow-y-hidden py-1 leading-snug">
                          <MathText text={text} />
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <button
                    type="button"
                    disabled={activeQIdx === 0}
                    onClick={() => setActiveQIdx((p) => Math.max(0, p - 1))}
                    className="rounded-lg border border-[#D5C7A9] bg-[#EAE1CE] px-3 py-1.5 text-xs font-extrabold text-[#1E3528] disabled:opacity-40"
                  >
                    ← Câu trước
                  </button>
                  <button
                    type="button"
                    disabled={activeQIdx >= room.questions.length - 1}
                    onClick={() => setActiveQIdx((p) => Math.min(room.questions.length - 1, p + 1))}
                    className="inline-flex items-center gap-1 rounded-lg border-2 border-[#1E3528] bg-[#1E3528] px-3.5 py-1.5 text-xs font-extrabold text-[#FAF7F0] disabled:opacity-40"
                  >
                    <span>Câu tiếp</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 4: FINISHED SUMMARY */}
          {room && room.status === 'finished' && (
            <div className="space-y-4">
              {(() => {
                const info = awardedInfo || calculateCoopRankBreakdown(room, activeUid);
                const allQuestions = room.questions || [];
                const wrongOrBlankQuestions = allQuestions.filter((q) => !room.teamAnswers?.[q.idx]?.isCorrect);
                const displayedReviewQuestions = reviewFilter === 'wrong' ? wrongOrBlankQuestions : allQuestions;

                return (
                  <>
                    {/* Hoạt họa Kết thúc: Hạ gục Boss Hải Cẩu hoặc bị Hải Cẩu phản công */}
                    <CoopBossBattleStage
                      mode="finished"
                      members={membersList}
                      teamAnswers={room.teamAnswers}
                      totalQuestions={info.totalQ}
                      solvedCorrect={info.solvedCorrect}
                      accuracy={info.accuracy}
                      memberAnsweredMap={memberAnsweredMap}
                    />

                    <div className="rounded-2xl border-2 border-[#1E3528] bg-[#1E3528] p-5 text-center text-[#FAF7F0]">
                      <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#F6CE46] bg-[#A61C1C] font-display text-2xl font-black text-[#F6CE46]">
                        {info.grade}
                      </div>
                      <h3 className="font-display mt-2 text-2xl font-bold uppercase tracking-wider">
                        Hoàn Thành Hợp Sức Đội!
                      </h3>
                      <p className="mt-1 text-xs text-[#D5C7A9]">
                        Đội đã giải đúng <strong className="text-[#F6CE46]">{info.solvedCorrect}/{info.totalQ} câu</strong> ({info.accuracy}%)
                      </p>

                      <div className="mt-4 inline-flex items-center gap-2 rounded-xl border-2 border-[#F6CE46] bg-[#2E5A36] px-5 py-2.5 text-sm font-black text-[#F6CE46]">
                        <Trophy className="h-4 w-4" />
                        <span>+{info.total} Điểm Rank Hợp Tác</span>
                      </div>

                      <div className="mt-3 flex flex-wrap justify-center gap-2 text-[11px] text-[#D5C7A9]">
                        <span>Cơ bản: +{info.base}</span>
                        <span>• Chính xác: +{info.accuracyBonus}</span>
                        <span>• Đồng đội: +{info.squadBonus}</span>
                        <span>• Đóng góp cá nhân: +{info.personalBonus}</span>
                      </div>

                      <div className="mt-4 flex flex-wrap justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (!showReview) {
                              setReviewFilter(wrongOrBlankQuestions.length > 0 ? 'wrong' : 'all');
                              setShowReview(true);
                            } else {
                              setShowReview(false);
                            }
                          }}
                          className="inline-flex items-center gap-2 rounded-xl border-2 border-[#F6CE46] bg-[#F6CE46] px-4 py-2 text-xs font-black uppercase tracking-wide text-[#1E3528] transition hover:brightness-95"
                        >
                          <BookOpen className="h-4 w-4" />
                          <span>
                            {showReview
                              ? 'Ẩn phần xem lại bài'
                              : wrongOrBlankQuestions.length > 0
                                ? `Xem lại câu sai (${wrongOrBlankQuestions.length})`
                                : `Xem lại toàn bộ bài (${allQuestions.length})`}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Phần xem lại đáp án & câu sai */}
                    {showReview && (
                      <div className="space-y-3 rounded-2xl border-2 border-[#1E3528] bg-[#F4EFE2] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="font-display text-sm font-bold uppercase tracking-wider text-[#1E3528]">
                            Chi tiết bài làm của đội
                          </h4>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setReviewFilter('wrong')}
                              className={`rounded-lg border-2 px-3 py-1 text-xs font-extrabold transition ${
                                reviewFilter === 'wrong'
                                  ? 'border-[#A61C1C] bg-[#A61C1C] text-[#FAF7F0]'
                                  : 'border-[#D5C7A9] bg-[#FAF7F0] text-[#1E3528] hover:border-[#1E3528]'
                              }`}
                            >
                              Câu sai & chưa làm ({wrongOrBlankQuestions.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setReviewFilter('all')}
                              className={`rounded-lg border-2 px-3 py-1 text-xs font-extrabold transition ${
                                reviewFilter === 'all'
                                  ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                                  : 'border-[#D5C7A9] bg-[#FAF7F0] text-[#1E3528] hover:border-[#1E3528]'
                              }`}
                            >
                              Tất cả ({allQuestions.length})
                            </button>
                          </div>
                        </div>

                        {displayedReviewQuestions.length === 0 ? (
                          <div className="rounded-xl border-2 border-[#2E5A36] bg-[#E5ECD8] p-4 text-center text-xs font-extrabold text-[#2E5A36]">
                            🎉 Tuyệt vời! Đội bạn làm đúng 100%, không có câu nào sai!
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {displayedReviewQuestions.map((q) => {
                              const ans = room.teamAnswers?.[q.idx];
                              const isRight = Boolean(ans?.isCorrect);
                              const isWrong = Boolean(ans && !ans.isCorrect);

                              return (
                                <div
                                  key={q.idx}
                                  className="rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] p-4"
                                >
                                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="rounded-md bg-[#1E3528] px-2.5 py-0.5 text-xs font-extrabold text-[#FAF7F0]">
                                        Câu {q.number}
                                      </span>
                                      {isRight ? (
                                        <span className="inline-flex items-center gap-1 rounded-md border border-[#2E5A36] bg-[#E5ECD8] px-2 py-0.5 text-[11px] font-extrabold text-[#2E5A36]">
                                          <CheckCircle2 className="h-3.5 w-3.5" />
                                          Đúng
                                        </span>
                                      ) : isWrong ? (
                                        <span className="inline-flex items-center gap-1 rounded-md border border-[#A61C1C] bg-[#F8E2E2] px-2 py-0.5 text-[11px] font-extrabold text-[#A61C1C]">
                                          <XCircle className="h-3.5 w-3.5" />
                                          Sai (Đáp án đúng: {q.answer})
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 rounded-md border border-[#8A5A19] bg-[#F6E8CC] px-2 py-0.5 text-[11px] font-extrabold text-[#8A5A19]">
                                          Chưa làm (Đáp án đúng: {q.answer})
                                        </span>
                                      )}
                                    </div>

                                    {ans ? (
                                      <span className="inline-flex items-center gap-1.5 rounded-md border border-[#D5C7A9] bg-[#EAE1CE] px-2.5 py-0.5 text-[11px] font-extrabold text-[#1E3528]">
                                        <span>Chọn lần cuối: {ans.solvedByName}</span>
                                        <span className="rounded bg-[#1E3528] px-1.5 py-0.5 text-[10px] font-black text-[#F6CE46]">
                                          {ans.selected}
                                        </span>
                                      </span>
                                    ) : (
                                      <span className="text-[11px] font-bold text-[#7A806E]">Chưa có ai chọn</span>
                                    )}
                                  </div>

                                  <div className="text-sm font-semibold leading-relaxed text-[#1F241D]">
                                    <MathText text={q.question} />
                                  </div>

                                  {q.svg && (
                                    <div
                                      className="my-2.5 block overflow-x-auto rounded-xl border border-[#D5C7A9] bg-white p-2 [&_svg]:mx-auto [&_svg]:block"
                                      dangerouslySetInnerHTML={{ __html: q.svg }}
                                    />
                                  )}

                                  {q.image && (
                                    <img
                                      src={q.image}
                                      alt={q.imageCaption || 'Hình minh họa'}
                                      className="mx-auto my-2.5 block max-h-52 rounded-xl border border-[#D5C7A9] object-contain"
                                    />
                                  )}

                                  {q.table?.headers && Array.isArray(q.table.rows) && (
                                    <div className="my-2.5 overflow-x-auto rounded-xl border border-[#D5C7A9] bg-white">
                                      <table className="w-full border-collapse text-xs">
                                        <thead>
                                          <tr className="bg-[#EAE1CE] text-[#1E3528]">
                                            {q.table.headers.map((h, hIdx) => (
                                              <th key={hIdx} className="border border-[#D5C7A9] px-3 py-1.5 font-bold">
                                                <MathText text={String(h)} />
                                              </th>
                                            ))}
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {q.table.rows.map((row, rIdx) => (
                                            <tr key={rIdx}>
                                              {row.map((cell, cIdx) => (
                                                <td key={cIdx} className="border border-[#D5C7A9] px-3 py-1.5 text-center">
                                                  <MathText text={String(cell)} />
                                                </td>
                                              ))}
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  )}

                                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                                    {(q.options || []).map((opt, idx) => {
                                      const parsed =
                                        typeof opt === 'string'
                                          ? parseOption(opt, idx)
                                          : { key: opt.key || String.fromCharCode(65 + idx), label: opt.text || '' };
                                      const key = parsed.key;
                                      const text = parsed.label;
                                      const isCorrectOpt = key === q.answer;
                                      const isTeamWrongOpt = isWrong && ans?.selected === key;

                                      return (
                                        <div
                                          key={key}
                                          className={`flex items-start gap-2 rounded-xl border-2 px-3 py-2 text-xs font-bold ${
                                            isCorrectOpt
                                              ? 'border-[#2E5A36] bg-[#E5ECD8] text-[#1E3528]'
                                              : isTeamWrongOpt
                                                ? 'border-[#A61C1C] bg-[#F8E2E2] text-[#A61C1C]'
                                                : 'border-[#D5C7A9] bg-white text-[#5C6352]'
                                          }`}
                                        >
                                          <span
                                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-black ${
                                              isCorrectOpt
                                                ? 'border-[#2E5A36] bg-[#2E5A36] text-[#FAF7F0]'
                                                : isTeamWrongOpt
                                                  ? 'border-[#A61C1C] bg-[#A61C1C] text-[#FAF7F0]'
                                                  : 'border-[#C8B99B] bg-[#EAE1CE] text-[#1E3528]'
                                            }`}
                                          >
                                            {key}
                                          </span>
                                          <div className="min-w-0 flex-1 overflow-x-auto overflow-y-hidden py-0.5 leading-snug">
                                            <MathText text={text} />
                                          </div>
                                          {isCorrectOpt && (
                                            <span className="shrink-0 rounded bg-[#2E5A36] px-1.5 py-0.5 text-[9.5px] font-black text-[#FAF7F0]">
                                              ĐÚNG
                                            </span>
                                          )}
                                          {isTeamWrongOpt && (
                                            <span className="shrink-0 rounded bg-[#A61C1C] px-1.5 py-0.5 text-[9.5px] font-black text-[#FAF7F0]">
                                              ĐỘI CHỌN
                                            </span>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>

                                  {q.solution && (
                                    <div className="mt-3 rounded-xl border border-[#C8B99B] bg-[#F4EFE2] p-3 text-xs leading-relaxed text-[#1F241D]">
                                      <div className="mb-1 text-[11px] font-extrabold uppercase tracking-wide text-[#2E5A36]">
                                        Lời giải chi tiết
                                      </div>
                                      <MathText text={q.solution} />
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    <div>
                      <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[#1E3528]">
                        Bảng đóng góp thành viên trong đội
                      </h4>
                      <div className="space-y-2">
                        {membersList.map((m, idx) => (
                          <div
                            key={m.uid}
                            className="flex items-center justify-between rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] px-4 py-2.5"
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="font-display w-6 text-sm font-bold text-[#A61C1C]">
                                {idx === 0 ? '👑' : `#${idx + 1}`}
                              </span>
                              <UserAvatar user={m} size="xs" />
                              <span className="text-xs font-extrabold text-[#1E3528]">{m.displayName}</span>
                              {idx === 0 && (
                                <span className="rounded bg-[#F6CE46] px-1.5 py-0.5 text-[9.5px] font-black text-[#1E3528]">
                                  MVP ĐỘI
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-black text-[#2E5A36]">
                              {m.correctCount || 0} câu đúng
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setRoom(null);
                          setAwardedInfo(null);
                          setShowReview(false);
                          setReviewFilter('wrong');
                          rewardedRef.current = false;
                        }}
                        className="rounded-xl border-2 border-[#1E3528] bg-[#EAE1CE] px-4 py-2 text-xs font-extrabold text-[#1E3528]"
                      >
                        Chơi ván Hợp sức mới
                      </button>
                      <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border-2 border-[#1E3528] bg-[#1E3528] px-5 py-2 text-xs font-extrabold text-[#FAF7F0]"
                      >
                        Đóng
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          )}
            </div>
          </div>

          {/* Khung Chat Đội Real-time (hiện khi đang ở trong phòng Hợp sức) */}
          {room && (
            <aside className="flex max-h-64 w-full shrink-0 flex-col border-t-2 border-[#D5C7A9] bg-[#F4EFE2] lg:max-h-none lg:w-72 lg:border-t-0 lg:border-l-2">
              <div className="flex items-center justify-between border-b border-[#D5C7A9] bg-[#EAE1CE] px-3.5 py-2.5">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#1E3528]">
                  <MessageSquare className="h-3.5 w-3.5 text-[#A61C1C]" />
                  <span>Chat Đội ({messagesList.length})</span>
                </div>
                <span className="text-[10px] font-bold text-[#2E5A36]">
                  {membersList.length}/{MAX_COOP_PLAYERS} người
                </span>
              </div>

              {/* Danh sách tin nhắn */}
              <div className="flex-1 space-y-2 overflow-y-auto p-3">
                {messagesList.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#C8B99B] bg-[#FAF7F0] p-3 text-center text-[11px] text-[#5C6352]">
                    Chưa có tin nhắn nào. Nhắn phân công câu hỏi hoặc cầu cứu đồng đội ngay nhé!
                  </div>
                ) : (
                  messagesList.map((m) => {
                    const isMine = m.uid === activeUid;
                    return (
                      <div key={m.id} className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                        <div className="mb-0.5 flex items-center gap-1 text-[10px] font-bold text-[#5C6352]">
                          <span>{isMine ? 'Bạn' : m.name}</span>
                          <span className="opacity-70">{formatMsgTime(m.createdAt)}</span>
                        </div>
                        {m.stickerSrc ? (
                          <div className="rounded-xl border border-[#D5C7A9] bg-[#FAF7F0] p-1.5">
                            <img
                              src={m.stickerSrc}
                              alt={m.stickerLabel || 'Sticker'}
                              className="h-20 w-20 rounded-lg object-contain"
                            />
                          </div>
                        ) : (
                          <div
                            className={`max-w-[90%] break-words rounded-xl border px-2.5 py-1.5 text-xs font-medium leading-snug ${
                              isMine
                                ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                                : 'border-[#D5C7A9] bg-[#FAF7F0] text-[#1F241D]'
                            }`}
                          >
                            {m.text}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Nút chat nhanh phân công / cầu cứu */}
              <div className="flex flex-wrap gap-1 border-t border-[#D5C7A9] bg-[#FAF7F0] px-2.5 py-1.5">
                {[
                  room.status === 'playing' && currentQuestion
                    ? `✋ Tui nhận câu ${currentQuestion.number} nha!`
                    : '✋ Sẵn sàng rồi!',
                  room.status === 'playing' && currentQuestion
                    ? `🆘 Cứu câu ${currentQuestion.number} với!`
                    : '🔥 Lên điểm nào đội ơi!',
                  '✅ Xong rồi!',
                ].map((quick) => (
                  <button
                    key={quick}
                    type="button"
                    disabled={sendingChat}
                    onClick={() => handleSendChat(quick)}
                    className="rounded-md border border-[#D5C7A9] bg-[#F4EFE2] px-1.5 py-0.5 text-[10px] font-bold text-[#1E3528] transition hover:border-[#1E3528] hover:bg-[#EAE1CE]"
                  >
                    {quick}
                  </button>
                ))}
              </div>

              {/* Khay chọn nhanh Sticker gửi vào Chat Đội */}
              {showChatStickerTray && (
                <div className="border-t border-[#D5C7A9] bg-[#F4EFE2] px-2.5 py-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {chatStickerPalette.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        disabled={sendingChat}
                        onClick={() => handleSendChatSticker(item)}
                        className="relative flex shrink-0 flex-col items-center rounded-lg border border-[#D5C7A9] bg-[#FAF7F0] p-1 transition hover:border-[#1E3528] hover:bg-[#EAE1CE]"
                        title={`Gửi sticker "${item.label}" vào Chat Đội`}
                      >
                        {item.animated && (
                          <span className="absolute -right-1 -top-1 rounded bg-[#A61C1C] px-1 text-[7.5px] font-black text-[#FAF7F0]">
                            GIF
                          </span>
                        )}
                        <img src={item.src} alt={item.label} className="h-10 w-10 object-contain" />
                      </button>
                    ))}
                  </div>
                  {!chatStickerPalette.some((s) => s.animated) && (
                    <p className="mt-1 text-[10px] font-semibold text-[#5C6352]">
                      💡 Vào <strong>Cửa hàng (100 xu)</strong> để mở khóa 6 Sticker Mèo Động GIF thả vào Chat Đội!
                    </p>
                  )}
                </div>
              )}

              {/* Ô nhập tin nhắn */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendChat();
                }}
                className="flex items-center gap-1.5 border-t border-[#D5C7A9] bg-[#FAF7F0] p-2.5"
              >
                <button
                  type="button"
                  onClick={() => setShowChatStickerTray((v) => !v)}
                  className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 transition ${
                    showChatStickerTray
                      ? 'border-[#1E3528] bg-[#F6CE46] text-[#1E3528]'
                      : 'border-[#C8B99B] bg-[#F4EFE2] text-[#1E3528] hover:border-[#1E3528]'
                  }`}
                  title="Gửi Sticker vào Chat Đội"
                  aria-label="Mở khay Sticker chat"
                >
                  <Sticker className="h-3.5 w-3.5" />
                </button>
                <input
                  type="text"
                  maxLength={200}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Nhắn với đồng đội..."
                  className="min-w-0 flex-1 rounded-lg border-2 border-[#C8B99B] bg-white px-2.5 py-1.5 text-xs text-[#1F241D] outline-none focus:border-[#1E3528]"
                />
                <button
                  type="submit"
                  disabled={sendingChat || !chatInput.trim()}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-[#1E3528] bg-[#A61C1C] text-[#FAF7F0] transition hover:bg-[#8E1616] disabled:opacity-45"
                  aria-label="Gửi tin nhắn"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
            </aside>
          )}
        </div>
      </div>

      {viewingUser && (
        <UserProfileViewerModal
          targetUser={viewingUser}
          onClose={() => setViewingUser(null)}
        />
      )}
    </div>
  );
}
