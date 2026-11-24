import { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Swords,
  Copy,
  Check,
  Users,
  Bot,
  Clock,
  Trophy,
  ArrowRight,
  Play,
  Link2,
} from 'lucide-react';
import { SUBJECTS, parseOption } from '../utils/examLoader';
import {
  createPkRoom,
  joinPkRoom,
  startPkRoom,
  updatePkPlayerProgress,
  subscribePkRoom,
} from '../utils/pkRoomService';
import { POINTS, recordUserStats } from '../utils/rankSystem';
import MathText from './MathText';

function formatSecs(s) {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export default function PkBattleModal({
  user,
  exams,
  initialRoomCode = '',
  onNeedAuth,
  onUserUpdated,
  onClose,
}) {
  // Chỉ lấy các đề có câu trắc nghiệm
  const mcExams = useMemo(
    () =>
      exams
        .map((e) => ({
          ...e,
          mcQuestions: e.questions.filter((q) => q.type === 'trac_nghiem' && Array.isArray(q.options) && q.options.length > 0),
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

  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [room, setRoom] = useState(null);
  const [myRole, setMyRole] = useState('host'); // 'host' | 'guest'
  const [currentIdx, setCurrentIdx] = useState(0);
  const [myAnswers, setMyAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(600);
  const [rewardInfo, setRewardInfo] = useState(null);
  const settledRef = useRef(false);

  useEffect(() => {
    if (subjectExams.length > 0 && !subjectExams.some((e) => e.uid === selectedExamUid)) {
      setSelectedExamUid(subjectExams[0].uid);
    }
  }, [subjectExams, selectedExamUid]);

  // Lấy danh sách câu hỏi thực tế của phòng PK
  const roomQuestions = useMemo(() => {
    if (!room) return [];
    const exam = mcExams.find((e) => e.uid === room.examUid);
    if (!exam) return [];
    const map = new Map(exam.mcQuestions.map((q) => [q.id, q]));
    return (room.questionIds || []).map((id) => map.get(id)).filter(Boolean);
  }, [room, mcExams]);

  // Lắng nghe cập nhật phòng realtime
  useEffect(() => {
    if (!room?.code) return;
    const unsub = subscribePkRoom(room.code, room.vsBot, (updatedRoom) => {
      setRoom(updatedRoom);
      if (updatedRoom.status === 'playing' && step === 'waiting') {
        setStep('playing');
      }
      if (updatedRoom.status === 'finished') {
        setStep('result');
      }
    });
    return () => unsub && unsub();
  }, [room?.code, room?.vsBot, step]);

  // Đồng hồ đếm ngược trong trận PK
  useEffect(() => {
    if (step !== 'playing' || !room?.startedAt) return;
    const tick = () => {
      const elapsed = Math.floor((Date.now() - room.startedAt) / 1000);
      const rem = Math.max(0, (room.durationSeconds || 600) - elapsed);
      setTimeLeft(rem);
      if (rem === 0 && !room[myRole]?.finished) {
        handleFinishMyTurn();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [step, room?.startedAt, room?.durationSeconds]);

  // Mô phỏng Bot Bách Khoa làm bài khi đấu với Bot
  useEffect(() => {
    if (step !== 'playing' || !room?.vsBot || room.guest?.finished) return;
    const total = roomQuestions.length;
    if (total === 0) return;

    const timer = setInterval(() => {
      const currentAns = room.guest?.answered || 0;
      if (currentAns >= total) return;
      const nextAns = currentAns + 1;
      const gotRight = Math.random() < 0.7; // Bot đúng ~70%
      const nextScore = (room.guest?.score || 0) + (gotRight ? 1 : 0);
      updatePkPlayerProgress({
        code: room.code,
        role: 'guest',
        score: nextScore,
        answered: nextAns,
        finished: nextAns >= total,
        vsBot: true,
      });
    }, 4500);

    return () => clearInterval(timer);
  }, [step, room?.vsBot, room?.code, room?.guest?.answered, room?.guest?.score, room?.guest?.finished, roomQuestions.length]);

  // Chốt điểm xếp hạng gộp khi trận PK kết thúc
  useEffect(() => {
    if (step !== 'result' || !room || !user || settledRef.current) return;
    settledRef.current = true;

    const me = room[myRole];
    const opp = room[myRole === 'host' ? 'guest' : 'host'];
    const myScore = me?.score || 0;
    const oppScore = opp?.score || 0;

    let outcome = 'draw';
    let deltaScore = POINTS.PK_DRAW_BONUS + myScore * 2;

    if (myScore > oppScore) {
      outcome = 'win';
      deltaScore = POINTS.PK_WIN_BONUS + myScore * POINTS.PK_CORRECT_PER_Q;
    } else if (myScore < oppScore) {
      outcome = 'lose';
      deltaScore = POINTS.PK_LOSE_PENALTY;
    }

    const elapsedStudy = room.startedAt ? Math.min(room.durationSeconds, Math.max(10, Math.floor((Date.now() - room.startedAt) / 1000))) : 0;

    setRewardInfo({ outcome, deltaScore, myScore, oppScore });
    recordUserStats(user, {
      deltaScore,
      deltaStudySeconds: elapsedStudy,
      pkOutcome: outcome,
    }).then((updated) => {
      if (updated) onUserUpdated(updated);
    });
  }, [step, room, user, myRole]);

  const handleCreateRoom = async (vsBot = false) => {
    if (!user) {
      onNeedAuth();
      return;
    }
    const exam = mcExams.find((e) => e.uid === selectedExamUid);
    if (!exam) {
      setError('Vui lòng chọn đề thi để PK.');
      return;
    }
    setError('');
    settledRef.current = false;
    setRewardInfo(null);
    setMyAnswers({});
    setCurrentIdx(0);

    // Chọn ngẫu nhiên N câu hỏi từ đề
    const shuffled = [...exam.mcQuestions].sort(() => Math.random() - 0.5);
    const pickedIds = shuffled.slice(0, Math.min(questionCount, shuffled.length)).map((q) => q.id);

    try {
      const created = await createPkRoom({
        host: user,
        exam,
        questionIds: pickedIds,
        durationSeconds: durationMins * 60,
        vsBot,
      });
      setMyRole('host');
      setRoom(created);
      setStep(vsBot ? 'playing' : 'waiting');
    } catch {
      setError('Không thể tạo phòng PK lúc này.');
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    if (!user) {
      onNeedAuth();
      return;
    }
    setError('');
    settledRef.current = false;
    setRewardInfo(null);
    setMyAnswers({});
    setCurrentIdx(0);

    try {
      const joined = await joinPkRoom({ code: joinCode, guest: user });
      setMyRole(joined.host?.uid === user.uid ? 'host' : 'guest');
      setRoom(joined);
      setStep(joined.status === 'playing' ? 'playing' : 'waiting');
    } catch (err) {
      setError(err?.message || 'Không thể vào phòng PK.');
    }
  };

  const handleCopyInvite = () => {
    if (!room?.code) return;
    const url = `${window.location.origin}${window.location.pathname}?pk=${room.code}`;
    navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAnswerQuestion = async (q, key) => {
    if (myAnswers[q.id] || room?.[myRole]?.finished) return;
    const nextAnswers = { ...myAnswers, [q.id]: key };
    setMyAnswers(nextAnswers);

    const correctCount = roomQuestions.filter((item) => nextAnswers[item.id] === item.answer).length;
    const answeredCount = Object.keys(nextAnswers).length;
    const isLast = answeredCount >= roomQuestions.length;

    await updatePkPlayerProgress({
      code: room.code,
      role: myRole,
      score: correctCount,
      answered: answeredCount,
      finished: isLast,
      vsBot: room.vsBot,
    });

    if (isLast && room.vsBot) {
      // Kết thúc trận ngay nếu đấu với Bot và mình đã làm xong
      const oppScore = room.guest?.score || 0;
      await updatePkPlayerProgress({
        code: room.code,
        role: 'guest',
        score: oppScore,
        answered: roomQuestions.length,
        finished: true,
        vsBot: true,
      });
    }
  };

  const handleFinishMyTurn = async () => {
    if (!room) return;
    const correctCount = roomQuestions.filter((item) => myAnswers[item.id] === item.answer).length;
    await updatePkPlayerProgress({
      code: room.code,
      role: myRole,
      score: correctCount,
      answered: Object.keys(myAnswers).length,
      finished: true,
      vsBot: room.vsBot,
    });
    if (room.vsBot) {
      await updatePkPlayerProgress({
        code: room.code,
        role: 'guest',
        score: room.guest?.score || 0,
        answered: roomQuestions.length,
        finished: true,
        vsBot: true,
      });
    }
  };

  const me = room?.[myRole];
  const opp = room?.[myRole === 'host' ? 'guest' : 'host'];
  const activeQ = roomQuestions[currentIdx];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 sm:p-5 backdrop-blur-xs">
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-indigo-600 via-blue-600 to-violet-600 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <Swords className="h-5 w-5" />
            <div>
              <h2 className="text-base font-extrabold leading-tight sm:text-lg">Đấu trường PK 1v1</h2>
              <p className="text-[11px] text-blue-100">
                Thắng +{POINTS.PK_WIN_BONUS}đ (+{POINTS.PK_CORRECT_PER_Q}đ/câu) • Thua {POINTS.PK_LOSE_PENALTY}đ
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
              {/* Tạo phòng mới */}
              <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 sm:p-5">
                <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                  <Users className="h-4 w-4 text-blue-600" />
                  Tạo phòng mời bạn
                </h3>

                <div className="mt-3.5 space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-600">Chọn môn thi</label>
                    <select
                      value={selectedSubjectId}
                      onChange={(e) => setSelectedSubjectId(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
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
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500"
                    >
                      {subjectExams.map((e) => (
                        <option key={e.uid} value={e.uid}>
                          {e.exam_title} ({e.mcQuestions.length} câu)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-600">Số câu PK</label>
                      <select
                        value={questionCount}
                        onChange={(e) => setQuestionCount(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                      >
                        <option value={5}>5 câu (Nhanh)</option>
                        <option value={10}>10 câu (Chuẩn)</option>
                        <option value={15}>15 câu (Căng)</option>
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
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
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
                  </div>

                  <div className="flex flex-col gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => handleCreateRoom(false)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-blue-700"
                    >
                      <Swords className="h-4 w-4" />
                      Tạo phòng &amp; Lấy mã mời bạn
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCreateRoom(true)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 py-2 text-xs font-bold text-indigo-700 transition hover:bg-indigo-50"
                    >
                      <Bot className="h-4 w-4" />
                      Đấu thử ngay với Bot Bách Khoa
                    </button>
                  </div>
                </div>
              </div>

              {/* Vào phòng bằng mã */}
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5">
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                    <Link2 className="h-4 w-4 text-indigo-600" />
                    Vào phòng của bạn bè
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Nhập mã phòng 6 ký tự mà bạn của bạn vừa gửi để bắt đầu đấu trực tiếp.
                  </p>

                  <form onSubmit={handleJoinRoom} className="mt-4 space-y-3">
                    <input
                      type="text"
                      maxLength={8}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="Nhập mã phòng (VD: BK7X9A)"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-center font-mono text-base font-extrabold tracking-widest text-slate-900 uppercase outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                    />
                    <button
                      type="submit"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-800"
                    >
                      Vào phòng PK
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
                  <strong className="text-slate-700">Mẹo test nhanh trên máy:</strong> Tạo phòng ở tab này, copy link mời rồi mở thêm 1 tab mới để tự đấu PK 2 người realtime ngay!
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: WAITING ROOM */}
          {step === 'waiting' && room && (
            <div className="mx-auto max-w-lg text-center">
              <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                Phòng chờ PK
              </span>
              <h3 className="mt-2 text-lg font-extrabold text-slate-900">{room.examTitle}</h3>
              <p className="text-xs text-slate-500">
                {room.questionIds?.length} câu hỏi • {Math.round((room.durationSeconds || 600) / 60)} phút
              </p>

              {/* Mã phòng + Nút copy link */}
              <div className="mt-5 rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/60 p-4">
                <div className="text-xs font-semibold text-blue-700">MÃ PHÒNG MỜI BẠN</div>
                <div className="mt-1 font-mono text-3xl font-black tracking-[0.2em] text-blue-900">
                  {room.code}
                </div>
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-bold text-blue-700 shadow-xs ring-1 ring-blue-200 transition hover:bg-blue-50"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Đã sao chép link mời!' : 'Sao chép link mời bạn'}
                </button>
              </div>

              {/* 2 người chơi */}
              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
                  <div className="text-[11px] font-bold uppercase text-emerald-700">Chủ phòng</div>
                  <div className="mt-1 truncate text-sm font-extrabold text-slate-900">
                    {room.host?.displayName}
                  </div>
                  <div className="mt-1 text-xs font-semibold text-emerald-600">Sẵn sàng ✓</div>
                </div>
                <div
                  className={`rounded-2xl border p-4 ${
                    room.guest
                      ? 'border-emerald-200 bg-emerald-50/60'
                      : 'border-dashed border-slate-300 bg-slate-50'
                  }`}
                >
                  <div className="text-[11px] font-bold uppercase text-slate-500">Đối thủ</div>
                  <div className="mt-1 truncate text-sm font-extrabold text-slate-900">
                    {room.guest ? room.guest.displayName : 'Đang chờ bạn vào...'}
                  </div>
                  <div className="mt-1 text-xs font-semibold text-slate-400">
                    {room.guest ? 'Sẵn sàng ✓' : 'Gửi mã phòng cho bạn bè'}
                  </div>
                </div>
              </div>

              {myRole === 'host' && (
                <button
                  type="button"
                  disabled={!room.guest}
                  onClick={() => startPkRoom(room.code, room.vsBot)}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  <Play className="h-4 w-4" />
                  {room.guest ? 'Bắt đầu trận PK ngay!' : 'Chờ đối thủ vào phòng...'}
                </button>
              )}
            </div>
          )}

          {/* STEP 3: LIVE BATTLE */}
          {step === 'playing' && room && activeQ && (
            <div className="space-y-4">
              {/* Live VS Scoreboard */}
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="truncate text-blue-700">{me?.displayName} (Bạn)</span>
                    <span className="text-blue-700">{me?.score || 0} đúng</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${Math.round(((me?.answered || 0) / Math.max(1, roomQuestions.length)) * 100)}%` }}
                    />
                  </div>
                  <div className="mt-1 text-[10px] text-slate-500">
                    {me?.answered || 0}/{roomQuestions.length} câu
                  </div>
                </div>

                <div className="flex flex-col items-center px-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-1 font-mono text-xs font-bold text-white">
                    <Clock className="h-3 w-3" />
                    {formatSecs(timeLeft)}
                  </span>
                  <span className="mt-0.5 text-[10px] font-black text-slate-400">VS</span>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-rose-600">{opp?.score || 0} đúng</span>
                    <span className="truncate text-rose-700">{opp?.displayName || 'Đối thủ'}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-rose-500 transition-all"
                      style={{ width: `${Math.round(((opp?.answered || 0) / Math.max(1, roomQuestions.length)) * 100)}%` }}
                    />
                  </div>
                  <div className="mt-1 text-right text-[10px] text-slate-500">
                    {opp?.answered || 0}/{roomQuestions.length} câu
                  </div>
                </div>
              </div>

              {/* Nếu mình làm xong trước và đang chờ đối thủ */}
              {me?.finished ? (
                <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-8 text-center">
                  <h3 className="text-base font-extrabold text-blue-900">
                    Bạn đã hoàn thành ({me.score}/{roomQuestions.length} câu đúng)!
                  </h3>
                  <p className="mt-1 text-xs text-blue-700">
                    Đang chờ {opp?.displayName} nộp bài để tổng kết điểm PK...
                  </p>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                      Câu {currentIdx + 1} / {roomQuestions.length}
                    </span>
                    <button
                      type="button"
                      onClick={handleFinishMyTurn}
                      className="text-xs font-bold text-slate-400 hover:text-rose-600"
                    >
                      Nộp sớm
                    </button>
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

                      let cls = 'border-slate-200 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/60';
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
                          onClick={() => handleAnswerQuestion(activeQ, key)}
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

                  {myAnswers[activeQ.id] && currentIdx < roomQuestions.length - 1 && (
                    <div className="mt-4 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setCurrentIdx((i) => i + 1)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-blue-700"
                      >
                        Câu tiếp theo
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* STEP 4: RESULT */}
          {step === 'result' && room && rewardInfo && (
            <div className="mx-auto max-w-md py-4 text-center">
              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-3xl">
                {rewardInfo.outcome === 'win' ? '🏆' : rewardInfo.outcome === 'draw' ? '🤝' : '🔥'}
              </div>
              <h3 className="text-2xl font-extrabold text-slate-900">
                {rewardInfo.outcome === 'win'
                  ? 'Chiến thắng áp đảo!'
                  : rewardInfo.outcome === 'draw'
                  ? 'Hòa nhau kịch tính!'
                  : 'Thua sát nút — Phục thù thôi!'}
              </h3>

              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-black shadow-xs ring-1 bg-white">
                <Trophy className="h-4 w-4 text-amber-500" />
                <span className={rewardInfo.deltaScore >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                  {rewardInfo.deltaScore >= 0 ? `+${rewardInfo.deltaScore}` : rewardInfo.deltaScore} điểm xếp hạng
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4">
                  <div className="text-xs font-bold text-blue-700">{me?.displayName}</div>
                  <div className="mt-1 text-2xl font-black text-slate-900">
                    {rewardInfo.myScore}/{roomQuestions.length}
                  </div>
                </div>
                <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
                  <div className="text-xs font-bold text-rose-700">{opp?.displayName}</div>
                  <div className="mt-1 text-2xl font-black text-slate-900">
                    {rewardInfo.oppScore}/{roomQuestions.length}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setRoom(null);
                    setStep('lobby');
                  }}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-blue-700"
                >
                  Đấu trận mới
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
