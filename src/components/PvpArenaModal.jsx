import { useState, useEffect, useMemo } from 'react';
import {
  X,
  Users,
  Copy,
  Check,
  Clock,
  Trophy,
  ArrowRight,
  ArrowLeft,
  Play,
  Link2,
  Crown,
  Timer,
  Flag,
} from 'lucide-react';
import { SUBJECTS, parseOption } from '../utils/examLoader';
import {
  createPvpRoom,
  joinPvpRoom,
  startPvpRoom,
  updatePvpPlayer,
  finishPvpRoom,
  subscribePvpRoom,
} from '../utils/pvpRoomService';
import MathText from './MathText';

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export default function PvpArenaModal({
  user,
  exams,
  initialRoomCode = '',
  onNeedAuth,
  onClose,
}) {
  const mcExams = useMemo(
    () =>
      exams
        .map((e) => ({
          ...e,
          mcQuestions: e.questions.filter(
            (q) => q.type === 'trac_nghiem' && Array.isArray(q.options) && q.options.length > 0
          ),
        }))
        .filter((e) => e.mcQuestions.length >= 5),
    [exams]
  );

  const [step, setStep] = useState('lobby'); // 'lobby' | 'waiting' | 'playing' | 'result'
  const [selectedSubjectId, setSelectedSubjectId] = useState(mcExams[0]?.subjectId || 'giai_tich_1');
  const subjectExams = useMemo(
    () => mcExams.filter((e) => e.subjectId === selectedSubjectId),
    [mcExams, selectedSubjectId]
  );
  const [selectedExamUid, setSelectedExamUid] = useState(mcExams[0]?.uid || '');
  const [questionCount, setQuestionCount] = useState(10);
  const [durationMins, setDurationMins] = useState(10);
  const [maxPlayers, setMaxPlayers] = useState(10);

  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [room, setRoom] = useState(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [myAnswers, setMyAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(600);
  const [elapsedNow, setElapsedNow] = useState(0);

  useEffect(() => {
    if (subjectExams.length > 0 && !subjectExams.some((e) => e.uid === selectedExamUid)) {
      setSelectedExamUid(subjectExams[0].uid);
    }
  }, [subjectExams, selectedExamUid]);

  const roomQuestions = useMemo(() => {
    if (!room) return [];
    const exam = mcExams.find((e) => e.uid === room.examUid);
    if (!exam) return [];
    const map = new Map(exam.mcQuestions.map((q) => [q.id, q]));
    return (room.questionIds || []).map((id) => map.get(id)).filter(Boolean);
  }, [room, mcExams]);

  // Danh sách người chơi sắp xếp theo: 1) Số câu đúng giảm dần -> 2) Thời gian hoàn thành nhanh nhất
  const rankedPlayers = useMemo(() => {
    if (!room?.players) return [];
    return Object.values(room.players).sort((a, b) => {
      if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
      const aTime = a.finished && a.elapsedSeconds != null ? a.elapsedSeconds : Number.MAX_SAFE_INTEGER;
      const bTime = b.finished && b.elapsedSeconds != null ? b.elapsedSeconds : Number.MAX_SAFE_INTEGER;
      if (aTime !== bTime) return aTime - bTime;
      return (b.answered || 0) - (a.answered || 0);
    });
  }, [room?.players]);

  const myPlayer = user && room?.players ? room.players[user.uid] : null;
  const isHost = Boolean(user && room && room.hostUid === user.uid);

  // Lắng nghe phòng PvP realtime
  useEffect(() => {
    if (!room?.code) return;
    const unsub = subscribePvpRoom(room.code, (updated) => {
      setRoom(updated);
      if (updated.status === 'playing' && step === 'waiting') {
        setStep('playing');
      }
      if (updated.status === 'finished') {
        setStep('result');
      }
    });
    return () => unsub && unsub();
  }, [room?.code, step]);

  // Đồng hồ đếm ngược + tính thời gian đã làm trong phòng
  useEffect(() => {
    if (step !== 'playing' || !room?.startedAt) return;
    const tick = () => {
      const elapsed = Math.max(0, Math.floor((Date.now() - room.startedAt) / 1000));
      const rem = Math.max(0, (room.durationSeconds || 600) - elapsed);
      setElapsedNow(elapsed);
      setTimeLeft(rem);
      if (rem === 0 && user && myPlayer && !myPlayer.finished) {
        handleSubmitMyAnswers(elapsed);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [step, room?.startedAt, room?.durationSeconds, user?.uid, myPlayer?.finished]);

  const handleCreateRoom = async () => {
    if (!user) {
      onNeedAuth();
      return;
    }
    const exam = mcExams.find((e) => e.uid === selectedExamUid);
    if (!exam) {
      setError('Vui lòng chọn đề thi.');
      return;
    }
    setError('');
    setMyAnswers({});
    setCurrentIdx(0);

    const shuffled = [...exam.mcQuestions].sort(() => Math.random() - 0.5);
    const pickedIds = shuffled.slice(0, Math.min(questionCount, shuffled.length)).map((q) => q.id);

    try {
      const created = await createPvpRoom({
        host: user,
        exam,
        questionIds: pickedIds,
        durationSeconds: durationMins * 60,
        maxPlayers,
      });
      setRoom(created);
      setStep('waiting');
    } catch {
      setError('Không thể tạo phòng PvP lúc này.');
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    if (!user) {
      onNeedAuth();
      return;
    }
    setError('');
    setMyAnswers({});
    setCurrentIdx(0);

    try {
      const joined = await joinPvpRoom({ code: joinCode, player: user });
      setRoom(joined);
      setStep(joined.status === 'playing' ? 'playing' : 'waiting');
    } catch (err) {
      setError(err?.message || 'Không thể vào phòng PvP.');
    }
  };

  const handleCopyInvite = () => {
    if (!room?.code) return;
    const url = `${window.location.origin}${window.location.pathname}?pvp=${room.code}`;
    navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSelectOption = async (q, key) => {
    if (!user || !room || myPlayer?.finished || myAnswers[q.id]) return;
    const nextAnswers = { ...myAnswers, [q.id]: key };
    setMyAnswers(nextAnswers);

    const correctCount = roomQuestions.filter((item) => nextAnswers[item.id] === item.answer).length;
    const answeredCount = Object.keys(nextAnswers).length;
    const isLast = answeredCount >= roomQuestions.length;
    const elapsed = room.startedAt ? Math.max(1, Math.floor((Date.now() - room.startedAt) / 1000)) : elapsedNow;

    await updatePvpPlayer({
      code: room.code,
      uid: user.uid,
      score: correctCount,
      answered: answeredCount,
      finished: isLast,
      elapsedSeconds: isLast ? elapsed : null,
    });
  };

  const handleSubmitMyAnswers = async (forcedElapsed = null) => {
    if (!user || !room || myPlayer?.finished) return;
    const correctCount = roomQuestions.filter((item) => myAnswers[item.id] === item.answer).length;
    const elapsed =
      forcedElapsed != null
        ? forcedElapsed
        : room.startedAt
        ? Math.max(1, Math.floor((Date.now() - room.startedAt) / 1000))
        : elapsedNow;

    await updatePvpPlayer({
      code: room.code,
      uid: user.uid,
      score: correctCount,
      answered: Object.keys(myAnswers).length,
      finished: true,
      elapsedSeconds: elapsed,
    });
  };

  const activeQ = roomQuestions[currentIdx];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-5 backdrop-blur-xs">
      <div className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Users className="h-5 w-5" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-extrabold leading-tight sm:text-lg">
                  Phòng PvP Nhóm (Tối đa 10 người)
                </h2>
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold">
                  Giao hữu • Không tính xếp hạng
                </span>
              </div>
              <p className="text-[11px] text-emerald-100">
                Thi trực tiếp cùng lúc trong 1 phòng • Xếp hạng theo số câu đúng &amp; thời gian hoàn thành
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/15 p-1.5 text-white transition hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {/* STEP 1: LOBBY */}
          {step === 'lobby' && (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 sm:p-5">
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <Users className="h-4 w-4 text-emerald-600" />
                  Tạo phòng PvP mới
                </h3>

                <div className="mt-3.5 space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">Chọn môn thi</label>
                    <select
                      value={selectedSubjectId}
                      onChange={(e) => setSelectedSubjectId(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500"
                    >
                      {SUBJECTS.filter((s) => mcExams.some((e) => e.subjectId === s.id)).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">Chọn bộ đề</label>
                    <select
                      value={selectedExamUid}
                      onChange={(e) => setSelectedExamUid(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-500"
                    >
                      {subjectExams.map((e) => (
                        <option key={e.uid} value={e.uid}>
                          {e.exam_title} ({e.mcQuestions.length} câu)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-600">Số câu</label>
                      <select
                        value={questionCount}
                        onChange={(e) => setQuestionCount(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800"
                      >
                        <option value={5}>5 câu</option>
                        <option value={10}>10 câu</option>
                        <option value={15}>15 câu</option>
                        <option value={20}>20 câu</option>
                        <option value={30}>30 câu</option>
                        <option value={40}>40 câu (Max)</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-600">Thời gian</label>
                      <select
                        value={durationMins}
                        onChange={(e) => setDurationMins(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800"
                      >
                        <option value={5}>5 phút</option>
                        <option value={10}>10 phút</option>
                        <option value={15}>15 phút</option>
                        <option value={20}>20 phút</option>
                        <option value={30}>30 phút</option>
                        <option value={45}>45 phút</option>
                        <option value={60}>60 phút</option>
                        <option value={70}>70 phút</option>
                        <option value={90}>90 phút</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-600">Tối đa</label>
                      <select
                        value={maxPlayers}
                        onChange={(e) => setMaxPlayers(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800"
                      >
                        {[2, 4, 6, 8, 10].map((n) => (
                          <option key={n} value={n}>
                            {n} người
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCreateRoom}
                    className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-700"
                  >
                    <Users className="h-4 w-4" />
                    Tạo phòng PvP &amp; Lấy mã mời
                  </button>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                    <Link2 className="h-4 w-4 text-teal-600" />
                    Tham gia phòng PvP
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Nhập mã phòng 6 ký tự từ bạn bè để vào phòng thi trực tiếp (tối đa 10 người).
                  </p>

                  <form onSubmit={handleJoinRoom} className="mt-4 space-y-3">
                    <input
                      type="text"
                      maxLength={8}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="Nhập mã phòng (VD: PVP9K2)"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-center font-mono text-base font-extrabold tracking-widest text-slate-900 uppercase outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    />
                    <button
                      type="submit"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-800"
                    >
                      Vào phòng ngay
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </form>
                </div>

                {error && (
                  <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">
                    {error}
                  </p>
                )}

                <div className="mt-4 rounded-xl bg-white p-3 text-[11px] leading-relaxed text-slate-500 ring-1 ring-slate-200/80">
                  <strong className="text-slate-700">Chế độ giao hữu:</strong> Kết quả PvP chỉ xếp hạng theo điểm &amp; tốc độ ngay trong phòng, <strong>không ảnh hưởng</strong> đến điểm bảng xếp hạng chung.
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: WAITING ROOM */}
          {step === 'waiting' && room && (
            <div className="mx-auto max-w-2xl">
              <div className="text-center">
                <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
                  Phòng chờ PvP • {rankedPlayers.length}/{room.maxPlayers || 10} người
                </span>
                <h3 className="mt-2 text-lg font-extrabold text-slate-900">{room.examTitle}</h3>
                <p className="text-xs text-slate-500">
                  {room.questionIds?.length} câu hỏi • {Math.round((room.durationSeconds || 600) / 60)} phút • Không tính xếp hạng
                </p>

                <div className="mt-4 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/60 p-4">
                  <div className="text-xs font-semibold text-emerald-700">MÃ PHÒNG MỜI BẠN BÈ</div>
                  <div className="mt-1 font-mono text-3xl font-black tracking-[0.2em] text-emerald-950">
                    {room.code}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-bold text-emerald-700 shadow-xs ring-1 ring-emerald-200 transition hover:bg-emerald-50"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Đã sao chép link mời!' : 'Sao chép link mời vào phòng'}
                  </button>
                </div>
              </div>

              {/* Danh sách người chơi trong phòng (max 10) */}
              <div className="mt-5">
                <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                  Danh sách thành viên ({rankedPlayers.length}/{room.maxPlayers || 10})
                </h4>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {rankedPlayers.map((p) => (
                    <div
                      key={p.uid}
                      className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 shadow-xs"
                    >
                      {p.photoURL ? (
                        <img src={p.photoURL} alt={p.displayName} className="h-8 w-8 rounded-full" />
                      ) : (
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                          {p.displayName?.charAt(0)?.toUpperCase() || 'P'}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1 truncate text-xs font-bold text-slate-900">
                          {p.uid === room.hostUid && <Crown className="h-3.5 w-3.5 shrink-0 text-amber-500" />}
                          <span className="truncate">{p.displayName}</span>
                        </div>
                        <div className="text-[10px] font-semibold text-emerald-600">Sẵn sàng ✓</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {isHost ? (
                <button
                  type="button"
                  onClick={() => startPvpRoom(room.code)}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  <Play className="h-4 w-4" />
                  Bắt đầu trận PvP ngay ({rankedPlayers.length} người)
                </button>
              ) : (
                <p className="mt-6 text-center text-xs font-semibold text-slate-500">
                  Đang chờ chủ phòng bấm Bắt đầu...
                </p>
              )}
            </div>
          )}

          {/* STEP 3: LIVE BATTLE */}
          {step === 'playing' && room && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_270px]">
              {/* Cột trái: Câu hỏi */}
              <div className="space-y-4">
                {/* Thanh thời gian */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 font-mono text-xs font-bold text-white">
                      <Clock className="h-3.5 w-3.5" />
                      Còn {formatClock(timeLeft)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <Timer className="h-3.5 w-3.5" />
                      Thời gian làm: {formatClock(myPlayer?.finished ? myPlayer.elapsedSeconds : elapsedNow)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {!myPlayer?.finished && (
                      <button
                        type="button"
                        onClick={() => handleSubmitMyAnswers()}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        Nộp bài ({Object.keys(myAnswers).length}/{roomQuestions.length})
                      </button>
                    )}
                    {isHost && (
                      <button
                        type="button"
                        onClick={() => finishPvpRoom(room.code)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
                      >
                        <Flag className="h-3.5 w-3.5" />
                        Chốt phòng
                      </button>
                    )}
                  </div>
                </div>

                {myPlayer?.finished ? (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-8 text-center">
                    <div className="text-3xl">⏱️</div>
                    <h3 className="mt-2 text-base font-extrabold text-emerald-950">
                      Bạn đã nộp bài: {myPlayer.score}/{roomQuestions.length} câu đúng!
                    </h3>
                    <p className="mt-1 text-xs font-semibold text-emerald-800">
                      Thời gian hoàn thành: <strong>{formatClock(myPlayer.elapsedSeconds)}</strong>
                    </p>
                    <p className="mt-2 text-xs text-slate-500">
                      Theo dõi tiến độ trực tiếp ở bảng bên phải trong khi chờ các bạn khác nộp bài.
                    </p>
                  </div>
                ) : (
                  activeQ && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                      <div className="mb-3 flex items-center justify-between">
                        <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                          Câu {currentIdx + 1} / {roomQuestions.length}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={currentIdx === 0}
                            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-600 disabled:opacity-40"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" /> Trước
                          </button>
                          <button
                            type="button"
                            disabled={currentIdx >= roomQuestions.length - 1}
                            onClick={() => setCurrentIdx((i) => Math.min(roomQuestions.length - 1, i + 1))}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-white disabled:opacity-40"
                          >
                            Sau <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mb-4 text-[15px] leading-relaxed text-slate-800">
                        <MathText text={activeQ.question} multiline />
                      </div>

                      {activeQ.image && (
                        <figure className="mb-4 flex flex-col items-center rounded-xl border border-slate-100 bg-slate-50 p-3">
                          <img src={activeQ.image} alt={activeQ.imageCaption || ''} className="max-h-56 w-auto max-w-full object-contain" />
                          {activeQ.imageCaption && (
                            <figcaption className="mt-1.5 text-xs font-semibold text-slate-500">{activeQ.imageCaption}</figcaption>
                          )}
                        </figure>
                      )}

                      {activeQ.svg && (
                        <figure className="mb-4 flex flex-col items-center rounded-xl border border-slate-100 bg-slate-50 p-3">
                          <div
                            className="flex max-w-full justify-center overflow-x-auto [&_svg]:h-auto [&_svg]:max-h-56 [&_svg]:max-w-full"
                            dangerouslySetInnerHTML={{ __html: activeQ.svg }}
                          />
                          {activeQ.imageCaption && (
                            <figcaption className="mt-1.5 text-xs font-semibold text-slate-500">{activeQ.imageCaption}</figcaption>
                          )}
                        </figure>
                      )}

                      {activeQ.table && (Array.isArray(activeQ.table.rows) || Array.isArray(activeQ.table.headers)) && (
                        <div className="mb-4 flex flex-col items-center">
                          <div className="w-full overflow-x-auto rounded-xl border border-slate-200">
                            <table className="w-full border-collapse text-center text-xs sm:text-sm">
                              {Array.isArray(activeQ.table.headers) && activeQ.table.headers.length > 0 && (
                                <thead>
                                  <tr className="bg-slate-100/80 font-semibold text-slate-900">
                                    {activeQ.table.headers.map((cell, ci) => (
                                      <th key={ci} className="border border-slate-200 px-2.5 py-1.5 whitespace-nowrap">
                                        <MathText text={String(cell)} />
                                      </th>
                                    ))}
                                  </tr>
                                </thead>
                              )}
                              <tbody>
                                {(activeQ.table.rows || []).map((row, ri) => (
                                  <tr
                                    key={ri}
                                    className={!activeQ.table.headers && ri === 0 ? 'bg-slate-100/80 font-semibold text-slate-900' : 'bg-white text-slate-700'}
                                  >
                                    {row.map((cell, ci) => (
                                      <td
                                        key={ci}
                                        className={`border border-slate-200 px-2.5 py-1.5 whitespace-nowrap ${ci === 0 ? 'bg-slate-50 font-semibold text-slate-900' : ''}`}
                                      >
                                        <MathText text={String(cell)} />
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          {activeQ.table.caption && (
                            <span className="mt-1.5 text-xs font-semibold text-slate-500">{activeQ.table.caption}</span>
                          )}
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-2">
                        {activeQ.options.map((optText, idx) => {
                          const { key, label } = parseOption(optText, idx);
                          const chosen = myAnswers[activeQ.id];
                          const isChosen = chosen === key;
                          const isCorrectKey = activeQ.answer === key;

                          let cls = 'border-slate-200 bg-slate-50/70 hover:border-emerald-400 hover:bg-emerald-50/60';
                          if (chosen) {
                            if (isCorrectKey) cls = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                            else if (isChosen) cls = 'border-rose-500 bg-rose-50 text-rose-950';
                            else cls = 'border-slate-200 bg-slate-50 opacity-70';
                          }

                          return (
                            <button
                              key={key}
                              type="button"
                              disabled={Boolean(chosen)}
                              onClick={() => handleSelectOption(activeQ, key)}
                              className={`flex items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${cls}`}
                            >
                              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-xs font-bold text-slate-700">
                                {key}
                              </span>
                              <span className="min-w-0 flex-1 overflow-x-auto overflow-y-hidden py-0.5">
                                <MathText text={label} />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )
                )}
              </div>

              {/* Cột phải: Bảng điểm & thời gian live của phòng */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <h4 className="mb-3 flex items-center justify-between text-xs font-extrabold uppercase tracking-wide text-slate-700">
                  <span>Trực tiếp trong phòng</span>
                  <span className="text-emerald-700">{rankedPlayers.length} người</span>
                </h4>
                <div className="space-y-2">
                  {rankedPlayers.map((p, idx) => {
                    const isMe = p.uid === user?.uid;
                    return (
                      <div
                        key={p.uid}
                        className={`rounded-xl border px-3 py-2 text-xs ${
                          isMe ? 'border-emerald-300 bg-emerald-50/80' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-bold text-slate-900">
                            #{idx + 1} {p.displayName}
                          </span>
                          <span className="shrink-0 font-extrabold text-emerald-700">
                            {p.score}/{roomQuestions.length}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
                          <span>Đã làm: {p.answered}/{roomQuestions.length}</span>
                          <span className="font-mono font-semibold">
                            {p.finished ? `✓ ${formatClock(p.elapsedSeconds)}` : 'Đang làm...'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: FINAL ROOM RESULTS */}
          {step === 'result' && room && (
            <div className="mx-auto max-w-2xl py-2">
              <div className="text-center">
                <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-3xl">
                  <Trophy className="h-7 w-7 text-emerald-600" />
                </div>
                <h3 className="text-xl font-extrabold text-slate-900">Kết quả phòng PvP ({room.code})</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Xếp hạng theo số câu đúng nhiều nhất → thời gian hoàn thành nhanh nhất • Không tính điểm xếp hạng chung
                </p>
              </div>

              <div className="mt-5 space-y-2">
                {rankedPlayers.map((p, idx) => {
                  const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                  const isMe = p.uid === user?.uid;
                  return (
                    <div
                      key={p.uid}
                      className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
                        isMe ? 'border-emerald-300 bg-emerald-50/70' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-7 text-center text-base font-extrabold text-slate-500">{medal}</span>
                        <div>
                          <div className="text-sm font-bold text-slate-900">
                            {p.displayName} {isMe && <span className="text-xs text-emerald-700">(Bạn)</span>}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Đã làm {p.answered}/{roomQuestions.length} câu
                          </div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-base font-black text-emerald-700">
                          {p.score}/{roomQuestions.length} đúng
                        </div>
                        <div className="font-mono text-xs font-semibold text-slate-500">
                          ⏱ {p.elapsedSeconds != null ? formatClock(p.elapsedSeconds) : formatClock(room.durationSeconds)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setRoom(null);
                    setStep('lobby');
                  }}
                  className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-700"
                >
                  Tạo / Vào phòng mới
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-50"
                >
                  Đóng
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
