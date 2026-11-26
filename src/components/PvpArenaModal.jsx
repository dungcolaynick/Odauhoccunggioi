import { memo, useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Users,
  Copy,
  Check,
  Clock,
  Trophy,
  ArrowRight,
  ArrowUp,
  Play,
  Link2,
  Crown,
  Timer,
  Flag,
  Send,
  CheckCircle2,
  XCircle,
  UserX,
} from 'lucide-react';
import { SUBJECTS, parseOption } from '../utils/examLoader';
import {
  createPvpRoom,
  joinPvpRoom,
  startPvpRoom,
  updatePvpPlayer,
  finishPvpRoom,
  kickPvpPlayer,
  subscribePvpRoom,
  canUseCloud,
} from '../utils/pvpRoomService';
import { signInWithGoogle } from '../utils/rankSystem';
import { isFirebaseConfigured } from '../lib/firebase';
import MathText from './MathText';

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

const QuestionVisuals = memo(function QuestionVisuals({ question }) {
  const imageSrc = question.image || question.sharedImage || null;
  const svgMarkup = !imageSrc ? question.svg || question.sharedSvg || null : null;
  const imageCaption = question.imageCaption || question.sharedImageCaption || null;
  const tableData = question.table || question.sharedTable || null;

  return (
    <>
      {imageSrc && (
        <figure className="mb-4 flex flex-col items-center rounded-xl border border-[#D5C7A9] bg-white p-3">
          <img
            src={imageSrc}
            alt={imageCaption || ''}
            className="max-h-60 w-auto max-w-full object-contain"
          />
          {imageCaption && (
            <figcaption className="mt-1.5 text-xs font-semibold text-[#5C6352]">
              {imageCaption}
            </figcaption>
          )}
        </figure>
      )}

      {svgMarkup && (
        <figure className="mb-4 flex flex-col items-center rounded-xl border border-[#D5C7A9] bg-white p-3">
          <div
            className="w-full overflow-x-auto [&_svg]:mx-auto [&_svg]:block [&_svg]:h-auto [&_svg]:max-h-64 [&_svg]:max-w-full"
            dangerouslySetInnerHTML={{ __html: svgMarkup }}
          />
          {imageCaption && (
            <figcaption className="mt-1.5 text-xs font-semibold text-[#5C6352]">
              {imageCaption}
            </figcaption>
          )}
        </figure>
      )}

      {tableData && (Array.isArray(tableData.rows) || Array.isArray(tableData.headers)) && (
        <div className="mb-4 flex flex-col items-center">
          <div className="w-full overflow-x-auto rounded-xl border border-[#C8B99B] bg-white">
            <table className="w-full border-collapse text-center text-xs sm:text-sm">
              {Array.isArray(tableData.headers) && tableData.headers.length > 0 && (
                <thead>
                  <tr className="bg-[#EAE1CE] font-bold text-[#1E3528]">
                    {tableData.headers.map((cell, ci) => (
                      <th key={ci} className="border border-[#C8B99B] px-2.5 py-1.5 whitespace-nowrap">
                        <MathText text={String(cell)} />
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody>
                {(tableData.rows || []).map((row, ri) => (
                  <tr
                    key={ri}
                    className={
                      !tableData.headers && ri === 0
                        ? 'bg-[#EAE1CE] font-bold text-[#1E3528]'
                        : 'bg-white text-[#1F241D]'
                    }
                  >
                    {row.map((cell, ci) => (
                      <td
                        key={ci}
                        className={`border border-[#C8B99B] px-2.5 py-1.5 whitespace-nowrap ${
                          ci === 0 ? 'bg-[#F4EFE2] font-bold text-[#1E3528]' : ''
                        }`}
                      >
                        <MathText text={String(cell)} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {tableData.caption && (
            <span className="mt-1.5 text-xs font-semibold text-[#5C6352]">{tableData.caption}</span>
          )}
        </div>
      )}
    </>
  );
});

export default function PvpArenaModal({
  user,
  exams,
  initialRoomCode = '',
  onNeedAuth,
  onUserUpdated,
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
  const [durationMins, setDurationMins] = useState(15);
  const [maxPlayers, setMaxPlayers] = useState(10);

  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [room, setRoom] = useState(null);
  const [myAnswers, setMyAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(900);
  const [elapsedNow, setElapsedNow] = useState(0);

  const myAnswersRef = useRef({});
  const submittingRef = useRef(false);
  const scrollSheetRef = useRef(null);

  useEffect(() => {
    myAnswersRef.current = myAnswers;
  }, [myAnswers]);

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

  useEffect(() => {
    if (!room?.code) return;
    const unsub = subscribePvpRoom(room.code, (updated) => {
      if (user?.uid && updated.hostUid !== user.uid && updated.players && !updated.players[user.uid]) {
        setRoom(null);
        setStep('lobby');
        setError('Bạn đã bị Chủ phòng mời ra khỏi phòng PvP.');
        return;
      }
      setRoom(updated);
      if (updated.status === 'playing' && step === 'waiting') {
        setStep('playing');
      }
      if (updated.status === 'finished') {
        setStep('result');
      }
    });
    return () => unsub && unsub();
  }, [room?.code, step, user?.uid]);

  const handleSubmitMyAnswers = async (forcedElapsed = null) => {
    if (!user || !room || submittingRef.current || myPlayer?.finished) return;
    submittingRef.current = true;
    try {
      const answersSnapshot = myAnswersRef.current;
      const correctCount = roomQuestions.filter((item) => answersSnapshot[item.id] === item.answer).length;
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
        answered: Object.keys(answersSnapshot).length,
        finished: true,
        elapsedSeconds: elapsed,
      });
    } finally {
      submittingRef.current = false;
    }
  };

  // Đếm ngược & TỰ ĐỘNG NỘP BÀI KHI HẾT GIỜ
  useEffect(() => {
    if (step !== 'playing' || !room?.startedAt) return;
    const tick = () => {
      const elapsed = Math.max(0, Math.floor((Date.now() - room.startedAt) / 1000));
      const rem = Math.max(0, (room.durationSeconds || 900) - elapsed);
      setElapsedNow(elapsed);
      setTimeLeft(rem);
      if (rem === 0 && user && !myPlayer?.finished) {
        handleSubmitMyAnswers(room.durationSeconds || elapsed);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [step, room?.startedAt, room?.durationSeconds, user?.uid, myPlayer?.finished, roomQuestions.length]);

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
    submittingRef.current = false;
    setMyAnswers({});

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
    } catch (err) {
      setError(err?.message || 'Không thể tạo phòng PvP lúc này.');
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    if (!user) {
      onNeedAuth();
      return;
    }
    setError('');
    submittingRef.current = false;
    setMyAnswers({});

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

  // Chọn 1 lần duy nhất -> khóa ngay lập tức (không cho chọn lại!)
  const handleSelectOption = async (q, key) => {
    if (!user || !room || myPlayer?.finished) return;
    if (myAnswersRef.current[q.id]) return;
    const nextAnswers = { ...myAnswersRef.current, [q.id]: key };
    setMyAnswers(nextAnswers);
    myAnswersRef.current = nextAnswers;

    const correctCount = roomQuestions.filter((item) => nextAnswers[item.id] === item.answer).length;
    const answeredCount = Object.keys(nextAnswers).length;

    await updatePvpPlayer({
      code: room.code,
      uid: user.uid,
      score: correctCount,
      answered: answeredCount,
      finished: false,
      elapsedSeconds: null,
    });
  };

  const jumpToQuestion = (idx) => {
    const el = document.getElementById(`pvp-q-${idx}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const answeredTotal = Object.keys(myAnswers).length;
  const cloudActive = canUseCloud();

  const handleInlineGoogleLogin = async () => {
    setError('');
    if (window.location.hostname === '127.0.0.1') {
      const targetUrl = `http://localhost:${window.location.port || '5173'}${window.location.pathname}${
        joinCode ? `?pvp=${joinCode}` : window.location.search
      }`;
      window.location.href = targetUrl;
      return;
    }
    try {
      const profile = await signInWithGoogle();
      if (onUserUpdated) onUserUpdated(profile);
    } catch (err) {
      if (err?.code === 'auth/popup-blocked') {
        setError('Trình duyệt chặn Popup đăng nhập Google. Hãy cho phép Popup ở thanh địa chỉ rồi thử lại nhé!');
      } else {
        setError('Không thể đăng nhập Google ở cửa sổ này. Hãy thử mở trên Chrome/Edge bình thường nhé.');
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#142018]/70 p-2 sm:p-4">
      <div className="animate-modal-pop relative flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border-2 border-[#1E3528] bg-[#F4EFE2] shadow-[8px_8px_0px_#1E3528]">
        {/* Header phẳng kiểu Cộng */}
        <div className="flex shrink-0 items-center justify-between border-b-2 border-[#1E3528] bg-[#4A5D23] px-5 py-3.5 text-[#FAF7F0]">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1E3528] text-[#FAF7F0]">
              <Users className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-bold uppercase tracking-wider sm:text-xl">
                  Phòng PvP Nhóm (Tối Đa 10 Người)
                </h2>
                <span className="rounded bg-[#1E3528] px-2 py-0.5 text-[10px] font-bold uppercase text-[#D9BE87]">
                  Giao hữu • Không tính hạng
                </span>
              </div>
              <p className="text-[11px] text-[#EAE1CE]">
                Cuộn dọc làm hết đề • Tính thời gian hoàn thành • Hết giờ tự nộp
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {step === 'playing' && (
              <div
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-mono text-sm font-bold ${
                  timeLeft <= 60
                    ? 'border-[#FAF7F0] bg-[#A61C1C] text-[#FAF7F0]'
                    : 'border-[#1E3528] bg-[#FAF7F0] text-[#1E3528]'
                }`}
              >
                <Clock className="h-4 w-4" />
                {formatClock(timeLeft)}
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#1E3528] bg-[#1E3528] p-1.5 text-[#FAF7F0] transition hover:bg-[#A61C1C]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div ref={scrollSheetRef} className="flex-1 overflow-y-auto p-4 sm:p-6">
          {/* STEP 1: LOBBY */}
          {step === 'lobby' && (
            <div className="mx-auto max-w-4xl space-y-4">
              {isFirebaseConfigured && !cloudActive && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#A61C1C] bg-[#FAF7F0] p-4 shadow-[4px_4px_0px_#D5C7A9]">
                  <div className="text-xs leading-relaxed text-[#1F241D]">
                    <span className="mr-2 inline-block rounded bg-[#A61C1C] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#FAF7F0]">
                      Chế độ Cục bộ
                    </span>
                    Bạn đang dùng tên tạm <strong className="text-[#1E3528]">{user?.displayName}</strong> nên chưa kết nối máy chủ Online. Để <strong>tạo hoặc vào mã phòng PvP của bạn bè</strong> khác trình duyệt/máy, hãy đăng nhập Google!
                  </div>
                  <button
                    type="button"
                    onClick={handleInlineGoogleLogin}
                    className="shrink-0 rounded-xl border-2 border-[#1E3528] bg-[#1E3528] px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide text-[#FAF7F0] transition hover:bg-[#A61C1C]"
                  >
                    {window.location.hostname === '127.0.0.1'
                      ? 'Mở localhost & Đăng nhập Google'
                      : 'Đăng nhập bằng Google ngay'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-5 shadow-[4px_4px_0px_#D5C7A9]">
                <h3 className="font-display flex items-center gap-2 text-lg font-bold uppercase tracking-wide text-[#1E3528]">
                  <Users className="h-5 w-5 text-[#4A5D23]" />
                  Tạo phòng PvP mới
                </h3>

                <div className="mt-4 space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase text-[#3E4537]">Môn thi</label>
                    <select
                      value={selectedSubjectId}
                      onChange={(e) => setSelectedSubjectId(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-3 py-2 text-xs font-bold text-[#1F241D] outline-none focus:border-[#1E3528]"
                    >
                      {SUBJECTS.filter((s) => mcExams.some((e) => e.subjectId === s.id)).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase text-[#3E4537]">Bộ đề</label>
                    <select
                      value={selectedExamUid}
                      onChange={(e) => setSelectedExamUid(e.target.value)}
                      className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-3 py-2 text-xs font-bold text-[#1F241D] outline-none focus:border-[#1E3528]"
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
                      <label className="mb-1 block text-xs font-bold uppercase text-[#3E4537]">Số câu</label>
                      <select
                        value={questionCount}
                        onChange={(e) => setQuestionCount(Number(e.target.value))}
                        className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-2.5 py-2 text-xs font-bold text-[#1F241D]"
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
                      <label className="mb-1 block text-xs font-bold uppercase text-[#3E4537]">Thời gian</label>
                      <select
                        value={durationMins}
                        onChange={(e) => setDurationMins(Number(e.target.value))}
                        className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-2.5 py-2 text-xs font-bold text-[#1F241D]"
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
                      <label className="mb-1 block text-xs font-bold uppercase text-[#3E4537]">Tối đa</label>
                      <select
                        value={maxPlayers}
                        onChange={(e) => setMaxPlayers(Number(e.target.value))}
                        className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-2.5 py-2 text-xs font-bold text-[#1F241D]"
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
                    className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#4A5D23] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-[#FAF7F0] transition hover:bg-[#3A4A1B]"
                  >
                    <Users className="h-4 w-4" />
                    Tạo phòng PvP &amp; Lấy mã mời
                  </button>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-5 shadow-[4px_4px_0px_#D5C7A9]">
                <div>
                  <h3 className="font-display flex items-center gap-2 text-lg font-bold uppercase tracking-wide text-[#1E3528]">
                    <Link2 className="h-5 w-5 text-[#A61C1C]" />
                    Tham gia phòng PvP
                  </h3>
                  <p className="mt-1 text-xs text-[#5C6352]">
                    Nhập mã phòng 6 ký tự từ bạn bè để vào thi chung (tối đa 10 người).
                  </p>

                  <form onSubmit={handleJoinRoom} className="mt-4 space-y-3">
                    <input
                      type="text"
                      maxLength={8}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="NHẬP MÃ PHÒNG"
                      className="w-full rounded-xl border-2 border-[#1E3528] bg-white px-3.5 py-2.5 text-center font-mono text-base font-extrabold tracking-widest text-[#1E3528] uppercase outline-none focus:border-[#4A5D23]"
                    />
                    <button
                      type="submit"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E3528] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-[#FAF7F0] transition hover:bg-[#15261C]"
                    >
                      Vào phòng ngay
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </form>
                </div>

                {error && (
                  <p className="mt-3 rounded-xl border border-[#A61C1C] bg-[#F8E2E2] px-3 py-2 text-xs font-bold text-[#A61C1C]">
                    {error}
                  </p>
                )}

                <div className="mt-4 rounded-xl border-l-4 border-l-[#4A5D23] bg-[#EAE1CE] p-3 text-xs leading-relaxed text-[#3E4537]">
                  <strong className="text-[#1E3528]">Giao hữu nhóm:</strong> Ai đúng nhiều câu nhất và nộp nhanh nhất sẽ đứng đầu phòng. Không cộng/trừ điểm bảng xếp hạng chung!
                </div>
              </div>
              </div>
            </div>
          )}

          {/* STEP 2: WAITING ROOM */}
          {step === 'waiting' && room && (
            <div className="mx-auto max-w-2xl rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-6 shadow-[4px_4px_0px_#D5C7A9]">
              <div className="text-center">
                <span className="inline-block rounded bg-[#4A5D23] px-3 py-1 text-xs font-bold uppercase text-[#FAF7F0]">
                  Phòng chờ PvP • {rankedPlayers.length}/{room.maxPlayers || 10} người
                </span>
                <h3 className="font-display mt-2 text-xl font-bold uppercase text-[#1E3528]">{room.examTitle}</h3>
                <p className="text-xs text-[#5C6352]">
                  {room.questionIds?.length} câu hỏi • {Math.round((room.durationSeconds || 600) / 60)} phút
                </p>

                <div className="mt-4 rounded-xl border-2 border-dashed border-[#4A5D23] bg-[#F4EFE2] p-4">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#4A5D23]">Mã phòng mời bạn bè</div>
                  <div className="mt-1 font-mono text-3xl font-black tracking-[0.22em] text-[#1E3528]">
                    {room.code}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E3528] bg-white px-3.5 py-1.5 text-xs font-bold text-[#1E3528] transition hover:bg-[#EAE1CE]"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-[#2E5A36]" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Đã sao chép link mời!' : 'Sao chép link mời vào phòng'}
                  </button>
                </div>
              </div>

              <div className="mt-5">
                <h4 className="font-display mb-2.5 text-xs font-bold uppercase tracking-wider text-[#5C6352]">
                  Danh sách thành viên ({rankedPlayers.length}/{room.maxPlayers || 10})
                </h4>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {rankedPlayers.map((p) => (
                    <div
                      key={p.uid}
                      className="flex items-center gap-2.5 rounded-xl border-2 border-[#D5C7A9] bg-[#F4EFE2] px-3 py-2"
                    >
                      {p.photoURL ? (
                        <img src={p.photoURL} alt={p.displayName} className="h-8 w-8 rounded-lg border border-[#1E3528]" />
                      ) : (
                        <div className="font-display flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1E3528] text-xs font-bold text-[#FAF7F0]">
                          {p.displayName?.charAt(0)?.toUpperCase() || 'P'}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1 truncate text-xs font-bold text-[#1E3528]">
                          {p.uid === room.hostUid && <Crown className="h-3.5 w-3.5 shrink-0 text-[#A61C1C]" />}
                          <span className="truncate">{p.displayName}</span>
                        </div>
                        <div className="text-[10px] font-bold text-[#4A5D23]">Sẵn sàng ✓</div>
                      </div>
                      {isHost && p.uid !== room.hostUid && (
                        <button
                          type="button"
                          onClick={() => kickPvpPlayer({ code: room.code, targetUid: p.uid })}
                          className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-[#A61C1C] bg-[#F8E2E2] px-1.5 py-1 text-[10px] font-extrabold text-[#A61C1C] transition hover:bg-[#A61C1C] hover:text-[#FAF7F0]"
                          title={`Kick ${p.displayName} khỏi phòng`}
                        >
                          <UserX className="h-3 w-3" />
                          <span>Kick</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {isHost ? (
                <button
                  type="button"
                  onClick={() => startPvpRoom(room.code)}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#A61C1C] px-5 py-3 text-sm font-extrabold uppercase tracking-wide text-[#FAF7F0] transition hover:bg-[#8B1616]"
                >
                  <Play className="h-4 w-4" />
                  Bắt đầu trận PvP ngay ({rankedPlayers.length} người)
                </button>
              ) : (
                <p className="mt-6 text-center text-xs font-bold text-[#5C6352]">
                  Đang chờ chủ phòng bấm Bắt đầu...
                </p>
              )}
            </div>
          )}

          {/* STEP 3: PLAYING — Tờ đề cuộn dọc + Cột phải Tên thành viên & Bảng câu */}
          {step === 'playing' && room && (
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_285px]">
              {/* CỘT TRÁI */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] px-4 py-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#4A5D23]">
                      <Timer className="h-4 w-4" />
                      Thời gian làm: {formatClock(myPlayer?.finished ? myPlayer.elapsedSeconds : elapsedNow)}
                    </span>
                    <span className="text-xs text-[#5C6352]">•</span>
                    <span className="text-xs font-bold text-[#1E3528]">
                      Đã chọn: {answeredTotal}/{roomQuestions.length}
                    </span>
                  </div>

                  {isHost && (
                    <button
                      type="button"
                      onClick={() => finishPvpRoom(room.code)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#A61C1C] bg-[#F8E2E2] px-2.5 py-1 text-xs font-bold text-[#A61C1C] hover:bg-[#A61C1C] hover:text-[#FAF7F0]"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Chốt phòng
                    </button>
                  )}
                </div>

                {myPlayer?.finished ? (
                  <div className="rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-10 text-center">
                    <h3 className="font-display text-xl font-bold uppercase text-[#1E3528]">
                      Bạn đã nộp bài trong {formatClock(myPlayer.elapsedSeconds)}!
                    </h3>
                    <p className="mt-2 text-sm text-[#5C6352]">
                      Đang chờ các thành viên còn lại nộp bài (hoặc chủ phòng bấm Chốt phòng) để mở bảng điểm &amp; đáp án chi tiết.
                    </p>
                  </div>
                ) : (
                  <>
                    {roomQuestions.map((q, idx) => {
                      const chosen = myAnswers[q.id];
                      return (
                        <article
                          key={q.id}
                          id={`pvp-q-${idx}`}
                          className="question-card-opt scroll-mt-4 rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-4 sm:p-5"
                        >
                          <div className="mb-3 flex items-center justify-between border-b border-[#EAE1CE] pb-2.5">
                            <span className="font-display rounded bg-[#1E3528] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FAF7F0]">
                              Câu {idx + 1}
                            </span>
                            {chosen && (
                              <span className="rounded bg-[#EAE1CE] px-2.5 py-0.5 text-xs font-bold text-[#1E3528]">
                                Đã chọn: {chosen}
                              </span>
                            )}
                          </div>

                          <div className="mb-4 text-[15px] leading-relaxed text-[#1F241D]">
                            <MathText text={q.question} multiline />
                          </div>

                          <QuestionVisuals question={q} />

                          <div className="grid grid-cols-1 gap-2">
                            {q.options.map((optText, optIdx) => {
                              const { key, label } = parseOption(optText, optIdx);
                              const isSelected = chosen === key;
                              const isLocked = Boolean(chosen);
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  disabled={isLocked}
                                  onClick={() => handleSelectOption(q, key)}
                                  className={`flex items-start gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left text-sm transition ${
                                    isSelected
                                      ? 'border-[#1E3528] bg-[#EAE1CE] font-semibold text-[#1E3528]'
                                      : isLocked
                                        ? 'cursor-not-allowed border-[#D5C7A9] bg-[#F4EFE2]/40 text-[#6A705E] opacity-65'
                                        : 'border-[#D5C7A9] bg-[#F4EFE2]/70 text-[#1F241D] hover:border-[#4A5D23] hover:bg-[#EAE1CE]/60'
                                  }`}
                                >
                                  <span
                                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-extrabold ${
                                      isSelected
                                        ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                                        : 'border-[#B8AA8E] bg-[#FAF7F0] text-[#3E4537]'
                                    }`}
                                  >
                                    {key}
                                  </span>
                                  <span className="min-w-0 flex-1 overflow-x-auto overflow-y-hidden py-0.5 leading-relaxed">
                                    <MathText text={label} />
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </article>
                      );
                    })}

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] p-4">
                      <button
                        type="button"
                        onClick={() => scrollSheetRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
                        className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#1E3528] bg-[#F4EFE2] px-3.5 py-2 text-xs font-bold text-[#1E3528] hover:bg-[#EAE1CE]"
                      >
                        <ArrowUp className="h-4 w-4" />
                        Lên đầu trang
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSubmitMyAnswers()}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#A61C1C] px-6 py-2.5 text-sm font-extrabold uppercase tracking-wide text-[#FAF7F0] transition hover:bg-[#8B1616]"
                      >
                        <Send className="h-4 w-4" />
                        Nộp bài ({answeredTotal}/{roomQuestions.length})
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* CỘT PHẢI: Tên thành viên & Bảng câu hỏi */}
              <aside className="order-first lg:order-last lg:sticky lg:top-0 space-y-4">
                <div className="rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] p-4 shadow-[4px_4px_0px_#D5C7A9]">
                  <h4 className="font-display mb-2.5 flex items-center justify-between border-b border-[#D5C7A9] pb-2 text-sm font-bold uppercase tracking-wider text-[#1E3528]">
                    <span>Thành viên phòng</span>
                    <span className="text-xs text-[#4A5D23]">{rankedPlayers.length} người</span>
                  </h4>

                  <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                    {rankedPlayers.map((p, idx) => {
                      const isMe = p.uid === user?.uid;
                      return (
                        <div
                          key={p.uid}
                          className={`rounded-lg border px-2.5 py-2 text-xs ${
                            isMe ? 'border-[#1E3528] bg-[#EAE1CE]' : 'border-[#D5C7A9] bg-[#F4EFE2]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 font-bold text-[#1E3528]">
                            <span className="truncate">
                              {idx + 1}. {p.displayName}
                            </span>
                            <span className="shrink-0 font-mono text-[11px] text-[#4A5D23]">
                              {p.finished ? `✓ ${formatClock(p.elapsedSeconds)}` : `${p.answered || 0}/${roomQuestions.length}`}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {!myPlayer?.finished && (
                    <>
                      <h5 className="font-display mt-4 mb-2 text-xs font-bold uppercase tracking-wider text-[#5C6352]">
                        Chọn nhanh câu hỏi
                      </h5>
                      <div className="grid grid-cols-5 gap-1.5">
                        {roomQuestions.map((q, idx) => {
                          const done = Boolean(myAnswers[q.id]);
                          return (
                            <button
                              key={q.id}
                              type="button"
                              onClick={() => jumpToQuestion(idx)}
                              className={`flex h-8 items-center justify-center rounded-md border text-xs font-bold transition ${
                                done
                                  ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                                  : 'border-[#C8B99B] bg-[#F4EFE2] text-[#3E4537] hover:border-[#1E3528]'
                              }`}
                            >
                              {idx + 1}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSubmitMyAnswers()}
                        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#A61C1C] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-[#FAF7F0] transition hover:bg-[#8B1616]"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Nộp bài ngay
                      </button>
                    </>
                  )}
                </div>
              </aside>
            </div>
          )}

          {/* STEP 4: FINAL ROOM RESULTS + XEM LẠI BÀI LÀM */}
          {step === 'result' && room && (
            <div className="mx-auto max-w-4xl space-y-6">
              <div className="rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-6 shadow-[4px_4px_0px_#D5C7A9]">
                <div className="text-center">
                  <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-[#1E3528] text-[#FAF7F0]">
                    <Trophy className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-[#1E3528]">
                    Bảng Tổng Kết Phòng PvP ({room.code})
                  </h3>
                  <p className="mt-1 text-xs text-[#5C6352]">
                    Xếp hạng theo số câu đúng nhiều nhất → thời gian hoàn thành nhanh nhất • Không tính điểm hạng chung
                  </p>
                </div>

                <div className="mt-5 space-y-2">
                  {rankedPlayers.map((p, idx) => {
                    const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                    const isMe = p.uid === user?.uid;
                    return (
                      <div
                        key={p.uid}
                        className={`flex items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 ${
                          isMe ? 'border-[#1E3528] bg-[#EAE1CE]' : 'border-[#D5C7A9] bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-display w-7 text-center text-base font-bold text-[#1E3528]">{medal}</span>
                          <div>
                            <div className="text-sm font-bold text-[#1E3528]">
                              {p.displayName} {isMe && <span className="text-xs text-[#A61C1C]">(Bạn)</span>}
                            </div>
                            <div className="text-[11px] text-[#5C6352]">
                              Đã làm {p.answered}/{roomQuestions.length} câu
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="font-display text-lg font-bold text-[#2E5A36]">
                            {p.score}/{roomQuestions.length} đúng
                          </div>
                          <div className="font-mono text-xs font-bold text-[#5C6352]">
                            ⏱ {p.elapsedSeconds != null ? formatClock(p.elapsedSeconds) : formatClock(room.durationSeconds)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setRoom(null);
                      setStep('lobby');
                    }}
                    className="rounded-xl bg-[#4A5D23] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wide text-[#FAF7F0] hover:bg-[#3A4A1B]"
                  >
                    Tạo / Vào phòng mới
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border-2 border-[#1E3528] bg-white px-5 py-2.5 text-xs font-bold uppercase text-[#1E3528] hover:bg-[#EAE1CE]"
                  >
                    Đóng
                  </button>
                </div>
              </div>

              {/* Xem lại toàn bộ câu hỏi & lời giải */}
              <div className="space-y-4">
                <h4 className="font-display text-lg font-bold uppercase tracking-wider text-[#1E3528]">
                  Xem lại bài làm &amp; Đáp án chi tiết ({roomQuestions.length} câu)
                </h4>

                {roomQuestions.map((q, idx) => {
                  const chosen = myAnswers[q.id];
                  const isCorrect = chosen === q.answer;
                  return (
                    <article
                      key={q.id}
                      className={`rounded-xl border-2 bg-[#FAF7F0] p-5 ${
                        isCorrect ? 'border-[#2E5A36]' : 'border-[#A61C1C]'
                      }`}
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#EAE1CE] pb-2.5">
                        <span className="font-display rounded bg-[#1E3528] px-3 py-1 text-xs font-bold uppercase text-[#FAF7F0]">
                          Câu {idx + 1}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded px-2.5 py-0.5 text-xs font-bold ${
                            isCorrect ? 'bg-[#E2EFE4] text-[#1E4620]' : 'bg-[#F8E2E2] text-[#A61C1C]'
                          }`}
                        >
                          {isCorrect ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                          {isCorrect
                            ? `Đúng (${chosen})`
                            : chosen
                            ? `Bạn chọn ${chosen} — Đáp án đúng: ${q.answer}`
                            : `Chưa chọn — Đáp án đúng: ${q.answer}`}
                        </span>
                      </div>

                      <div className="mb-3 text-[15px] leading-relaxed text-[#1F241D]">
                        <MathText text={q.question} multiline />
                      </div>

                      <QuestionVisuals question={q} />

                      <div className="grid grid-cols-1 gap-2">
                        {q.options.map((optText, optIdx) => {
                          const { key, label } = parseOption(optText, optIdx);
                          const isAns = q.answer === key;
                          const isPick = chosen === key;
                          let cls = 'border-[#E2D8C3] bg-[#F4EFE2]/50 text-[#5C6352]';
                          if (isAns) cls = 'border-[#2E5A36] bg-[#E2EFE4] font-semibold text-[#142E19]';
                          else if (isPick) cls = 'border-[#A61C1C] bg-[#F8E2E2] text-[#5C0E0E]';

                          return (
                            <div key={key} className={`flex items-start gap-3 rounded-xl border-2 px-3.5 py-2 text-sm ${cls}`}>
                              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current text-xs font-extrabold">
                                {key}
                              </span>
                              <span className="min-w-0 flex-1 overflow-x-auto overflow-y-hidden py-0.5">
                                <MathText text={label} />
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      {q.solution && (
                        <div className="mt-3 rounded-lg border border-[#D5C7A9] border-l-4 border-l-[#A61C1C] bg-[#EFE8D5] p-3.5 text-sm leading-relaxed text-[#1F241D]">
                          <div className="font-display mb-1 text-xs font-bold uppercase tracking-wider text-[#A61C1C]">
                            Lời giải chi tiết
                          </div>
                          <MathText text={q.solution} multiline />
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
