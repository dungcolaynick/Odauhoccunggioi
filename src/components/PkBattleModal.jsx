import { memo, useState, useEffect, useMemo, useRef } from 'react';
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
  ArrowUp,
  Play,
  Link2,
  CheckCircle2,
  XCircle,
  Send,
} from 'lucide-react';
import { SUBJECTS, parseOption } from '../utils/examLoader';
import {
  createPkRoom,
  joinPkRoom,
  startPkRoom,
  updatePkPlayerProgress,
  subscribePkRoom,
  canUseCloud,
} from '../utils/pkRoomService';
import { POINTS, recordUserStats, signInWithGoogle } from '../utils/rankSystem';
import { isFirebaseConfigured } from '../lib/firebase';
import MathText from './MathText';

function formatSecs(s) {
  const sec = Math.max(0, Math.floor(s || 0));
  const m = Math.floor(sec / 60);
  const r = sec % 60;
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

export default function PkBattleModal({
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

  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const [room, setRoom] = useState(null);
  const [myRole, setMyRole] = useState('host');
  const [myAnswers, setMyAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(900);
  const [rewardInfo, setRewardInfo] = useState(null);

  const myAnswersRef = useRef({});
  const submittingRef = useRef(false);
  const settledRef = useRef(false);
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

  // Lắng nghe phòng PK realtime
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

  // Nộp bài (thủ công hoặc tự động khi hết giờ)
  const submitMyExam = async () => {
    if (!room || submittingRef.current || room[myRole]?.finished) return;
    submittingRef.current = true;
    try {
      const answersSnapshot = myAnswersRef.current;
      const correctCount = roomQuestions.filter((q) => answersSnapshot[q.id] === q.answer).length;
      const answeredCount = Object.keys(answersSnapshot).length;

      await updatePkPlayerProgress({
        code: room.code,
        role: myRole,
        score: correctCount,
        answered: answeredCount,
        finished: true,
        vsBot: room.vsBot,
      });

      if (room.vsBot) {
        // Khi người chơi nộp bài (hoặc hết giờ), Bot cũng chốt điểm hiện tại của Bot (cộng nhẹ phần câu sát thời điểm nộp)
        const botAnswered = room.guest?.answered || 0;
        const botScore = room.guest?.score || 0;
        await updatePkPlayerProgress({
          code: room.code,
          role: 'guest',
          score: botScore,
          answered: botAnswered,
          finished: true,
          vsBot: true,
        });
      }
    } finally {
      submittingRef.current = false;
    }
  };

  // Đồng hồ đếm ngược + TỰ ĐỘNG NỘP BÀI KHI HẾT GIỜ
  useEffect(() => {
    if (step !== 'playing' || !room?.startedAt) return;
    const tick = () => {
      const elapsed = Math.floor((Date.now() - room.startedAt) / 1000);
      const rem = Math.max(0, (room.durationSeconds || 900) - elapsed);
      setTimeLeft(rem);
      if (rem === 0) {
        submitMyExam();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [step, room?.startedAt, room?.durationSeconds, room?.code, myRole, roomQuestions.length]);

  // Bot Bách Khoa làm bài tốc độ người thật (~22–32 giây / câu, tỉ lệ đúng ~65%)
  useEffect(() => {
    if (step !== 'playing' || !room?.vsBot || room.guest?.finished) return;
    const total = roomQuestions.length;
    if (total === 0) return;

    // Tính nhịp hợp lý theo tổng thời gian (trung bình 24s/câu, tối thiểu 16s/câu)
    const avgMs = Math.max(16000, Math.min(32000, Math.floor(((room.durationSeconds || 600) * 800) / total)));
    const delayMs = avgMs + Math.floor((Math.random() - 0.5) * 6000);

    const timer = setTimeout(() => {
      const currentAns = room.guest?.answered || 0;
      if (currentAns >= total || room.guest?.finished) return;
      const nextAns = currentAns + 1;
      const gotRight = Math.random() < 0.65;
      const nextScore = (room.guest?.score || 0) + (gotRight ? 1 : 0);
      updatePkPlayerProgress({
        code: room.code,
        role: 'guest',
        score: nextScore,
        answered: nextAns,
        finished: nextAns >= total,
        vsBot: true,
      });
    }, delayMs);

    return () => clearTimeout(timer);
  }, [
    step,
    room?.vsBot,
    room?.code,
    room?.durationSeconds,
    room?.guest?.answered,
    room?.guest?.score,
    room?.guest?.finished,
    roomQuestions.length,
  ]);

  // Chốt điểm xếp hạng gộp khi cả hai hoàn thành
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

    const elapsedStudy = room.startedAt
      ? Math.min(room.durationSeconds, Math.max(10, Math.floor((Date.now() - room.startedAt) / 1000)))
      : 0;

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
    submittingRef.current = false;
    setRewardInfo(null);
    setMyAnswers({});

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
    } catch (err) {
      setError(err?.message || 'Không thể tạo phòng PK lúc này.');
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
    submittingRef.current = false;
    setRewardInfo(null);
    setMyAnswers({});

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

  // Chọn 1 lần duy nhất -> khóa ngay lập tức (không cho chọn lại!)
  const handleChooseOption = async (q, key) => {
    if (!room || room[myRole]?.finished) return;
    if (myAnswersRef.current[q.id]) return;
    const nextAnswers = { ...myAnswersRef.current, [q.id]: key };
    setMyAnswers(nextAnswers);
    myAnswersRef.current = nextAnswers;

    const correctCount = roomQuestions.filter((item) => nextAnswers[item.id] === item.answer).length;
    const answeredCount = Object.keys(nextAnswers).length;

    await updatePkPlayerProgress({
      code: room.code,
      role: myRole,
      score: correctCount,
      answered: answeredCount,
      finished: false,
      vsBot: room.vsBot,
    });
  };

  const jumpToQuestion = (idx) => {
    const el = document.getElementById(`pk-q-${idx}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const me = room?.[myRole];
  const opp = room?.[myRole === 'host' ? 'guest' : 'host'];
  const answeredTotal = Object.keys(myAnswers).length;
  const cloudActive = canUseCloud();

  const handleInlineGoogleLogin = async () => {
    setError('');
    if (window.location.hostname === '127.0.0.1') {
      const targetUrl = `http://localhost:${window.location.port || '5173'}${window.location.pathname}${
        joinCode ? `?pk=${joinCode}` : window.location.search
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
        <div className="flex shrink-0 items-center justify-between border-b-2 border-[#1E3528] bg-[#1E3528] px-5 py-3.5 text-[#FAF7F0]">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#A61C1C] text-[#FAF7F0]">
              <Swords className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold uppercase tracking-wider sm:text-xl">
                Đấu Trường PK 1v1
              </h2>
              <p className="text-[11px] text-[#D5C7A9]">
                Thắng +{POINTS.PK_WIN_BONUS}đ (+{POINTS.PK_CORRECT_PER_Q}đ/câu) • Thua {POINTS.PK_LOSE_PENALTY}đ • Hết giờ tự nộp
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {step === 'playing' && (
              <div
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-mono text-sm font-bold ${
                  timeLeft <= 60
                    ? 'border-[#FAF7F0] bg-[#A61C1C] text-[#FAF7F0]'
                    : 'border-[#4A5D23] bg-[#FAF7F0] text-[#1E3528]'
                }`}
              >
                <Clock className="h-4 w-4" />
                {formatSecs(timeLeft)}
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#4A5D23] bg-[#294636] p-1.5 text-[#FAF7F0] transition hover:bg-[#A61C1C]"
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
                    Bạn đang dùng tên tạm <strong className="text-[#1E3528]">{user?.displayName}</strong> (vẫn đấu được với <strong>Bot Bách Khoa</strong>). Để <strong>tạo hoặc vào mã phòng Online với bạn bè</strong>, hãy đăng nhập Google!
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
                  <Users className="h-5 w-5 text-[#A61C1C]" />
                  Tạo phòng mời bạn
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

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-xs font-bold uppercase text-[#3E4537]">Số câu PK</label>
                      <select
                        value={questionCount}
                        onChange={(e) => setQuestionCount(Number(e.target.value))}
                        className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-3 py-2 text-xs font-bold text-[#1F241D]"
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
                        className="w-full rounded-xl border-2 border-[#C8B99B] bg-white px-3 py-2 text-xs font-bold text-[#1F241D]"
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

                  <div className="flex flex-col gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => handleCreateRoom(false)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#A61C1C] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-[#FAF7F0] transition hover:bg-[#8B1616]"
                    >
                      <Swords className="h-4 w-4" />
                      Tạo phòng &amp; Lấy mã mời bạn
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCreateRoom(true)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#1E3528] bg-[#EAE1CE] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-[#1E3528] transition hover:bg-[#1E3528] hover:text-[#FAF7F0]"
                    >
                      <Bot className="h-4 w-4" />
                      Đấu với Bot Bách Khoa
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-5 shadow-[4px_4px_0px_#D5C7A9]">
                <div>
                  <h3 className="font-display flex items-center gap-2 text-lg font-bold uppercase tracking-wide text-[#1E3528]">
                    <Link2 className="h-5 w-5 text-[#4A5D23]" />
                    Vào phòng của bạn bè
                  </h3>
                  <p className="mt-1 text-xs text-[#5C6352]">
                    Nhập mã phòng 6 ký tự từ bạn bè để vào bàn đấu trực tiếp.
                  </p>

                  <form onSubmit={handleJoinRoom} className="mt-4 space-y-3">
                    <input
                      type="text"
                      maxLength={8}
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="NHẬP MÃ PHÒNG"
                      className="w-full rounded-xl border-2 border-[#1E3528] bg-white px-3.5 py-2.5 text-center font-mono text-base font-extrabold tracking-widest text-[#1E3528] uppercase outline-none focus:border-[#A61C1C]"
                    />
                    <button
                      type="submit"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1E3528] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-[#FAF7F0] transition hover:bg-[#15261C]"
                    >
                      Vào phòng PK
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </form>
                </div>

                {error && (
                  <p className="mt-3 rounded-xl border border-[#A61C1C] bg-[#F8E2E2] px-3 py-2 text-xs font-bold text-[#A61C1C]">
                    {error}
                  </p>
                )}

                <div className="mt-4 rounded-xl border-l-4 border-l-[#A61C1C] bg-[#EAE1CE] p-3 text-xs leading-relaxed text-[#3E4537]">
                  <strong className="text-[#1E3528]">Thể thức thi thật:</strong> Toàn bộ câu hỏi cuộn dọc trên một tờ đề, không lộ đáp án giữa chừng. Nộp bài xong mới chấm điểm và mở toàn bộ lời giải!
                </div>
              </div>
              </div>
            </div>
          )}

          {/* STEP 2: WAITING ROOM */}
          {step === 'waiting' && room && (
            <div className="mx-auto max-w-lg rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-6 text-center shadow-[4px_4px_0px_#D5C7A9]">
              <span className="inline-block rounded bg-[#4A5D23] px-3 py-1 text-xs font-bold uppercase text-[#FAF7F0]">
                Phòng chờ PK 1v1
              </span>
              <h3 className="font-display mt-2 text-xl font-bold uppercase text-[#1E3528]">{room.examTitle}</h3>
              <p className="text-xs text-[#5C6352]">
                {room.questionIds?.length} câu hỏi • {Math.round((room.durationSeconds || 600) / 60)} phút
              </p>

              <div className="mt-5 rounded-xl border-2 border-dashed border-[#A61C1C] bg-[#F4EFE2] p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-[#A61C1C]">Mã phòng mời bạn</div>
                <div className="mt-1 font-mono text-3xl font-black tracking-[0.22em] text-[#1E3528]">
                  {room.code}
                </div>
                <button
                  type="button"
                  onClick={handleCopyInvite}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E3528] bg-white px-3.5 py-1.5 text-xs font-bold text-[#1E3528] transition hover:bg-[#EAE1CE]"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-[#2E5A36]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Đã sao chép link mời!' : 'Sao chép link mời bạn'}
                </button>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl border-2 border-[#1E3528] bg-[#EAE1CE] p-4">
                  <div className="text-[11px] font-bold uppercase text-[#4A5D23]">Chủ phòng</div>
                  <div className="mt-1 truncate text-sm font-extrabold text-[#1E3528]">
                    {room.host?.displayName}
                  </div>
                  <div className="mt-1 text-xs font-bold text-[#2E5A36]">Sẵn sàng ✓</div>
                </div>
                <div
                  className={`rounded-xl border-2 p-4 ${
                    room.guest
                      ? 'border-[#1E3528] bg-[#EAE1CE]'
                      : 'border-dashed border-[#C8B99B] bg-[#F4EFE2]'
                  }`}
                >
                  <div className="text-[11px] font-bold uppercase text-[#5C6352]">Đối thủ</div>
                  <div className="mt-1 truncate text-sm font-extrabold text-[#1E3528]">
                    {room.guest ? room.guest.displayName : 'Đang chờ vào...'}
                  </div>
                  <div className="mt-1 text-xs font-bold text-[#5C6352]">
                    {room.guest ? 'Sẵn sàng ✓' : 'Gửi mã cho bạn'}
                  </div>
                </div>
              </div>

              {myRole === 'host' && (
                <button
                  type="button"
                  disabled={!room.guest}
                  onClick={() => startPkRoom(room.code, room.vsBot)}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#A61C1C] px-5 py-3 text-sm font-extrabold uppercase tracking-wide text-[#FAF7F0] transition hover:bg-[#8B1616] disabled:cursor-not-allowed disabled:bg-[#C8B99B]"
                >
                  <Play className="h-4 w-4" />
                  {room.guest ? 'Bắt đầu trận PK!' : 'Chờ đối thủ vào phòng...'}
                </button>
              )}
            </div>
          )}

          {/* STEP 3: PLAYING — Tờ đề cuộn dọc toàn bộ câu hỏi + Cột phải Tên & Bảng câu */}
          {step === 'playing' && room && (
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
              {/* CỘT TRÁI: Tờ đề cuộn dọc toàn bộ câu hỏi */}
              <div className="space-y-4">
                <div className="rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] px-4 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-[#A61C1C]">
                        Đề thi đối kháng • {roomQuestions.length} câu
                      </span>
                      <h3 className="font-display text-base font-bold uppercase text-[#1E3528]">
                        {room.examTitle}
                      </h3>
                    </div>
                    <span className="rounded-lg bg-[#EAE1CE] px-3 py-1 text-xs font-bold text-[#1E3528]">
                      Đã chọn: {answeredTotal}/{roomQuestions.length}
                    </span>
                  </div>
                </div>

                {me?.finished ? (
                  <div className="rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-10 text-center">
                    <h3 className="font-display text-xl font-bold uppercase text-[#1E3528]">
                      Bạn đã nộp bài ({answeredTotal}/{roomQuestions.length} câu)!
                    </h3>
                    <p className="mt-2 text-sm text-[#5C6352]">
                      Đang chờ <strong>{opp?.displayName}</strong> hoàn thành để công bố đáp án &amp; kết quả tổng...
                    </p>
                  </div>
                ) : (
                  <>
                    {roomQuestions.map((q, idx) => {
                      const chosen = myAnswers[q.id];
                      return (
                        <article
                          key={q.id}
                          id={`pk-q-${idx}`}
                          className="question-card-opt scroll-mt-4 rounded-xl border-2 border-[#D5C7A9] bg-[#FAF7F0] p-4 sm:p-5"
                        >
                          <div className="mb-3 flex items-center justify-between border-b border-[#EAE1CE] pb-2.5">
                            <span className="font-display rounded bg-[#1E3528] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FAF7F0]">
                              Câu {idx + 1}
                            </span>
                            {chosen && (
                              <span className="rounded bg-[#EAE1CE] px-2.5 py-0.5 text-xs font-bold text-[#1E3528]">
                                🔒 Đã chốt: {chosen}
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
                                  onClick={() => handleChooseOption(q, key)}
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

                    {/* Thanh Nộp bài cuối tờ đề */}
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
                        onClick={submitMyExam}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#A61C1C] px-6 py-2.5 text-sm font-extrabold uppercase tracking-wide text-[#FAF7F0] transition hover:bg-[#8B1616]"
                      >
                        <Send className="h-4 w-4" />
                        Nộp bài ({answeredTotal}/{roomQuestions.length})
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* CỘT PHẢI: Tên đối thủ & Bảng nhảy câu hỏi (đúng bố cục phác thảo) */}
              <aside className="order-first lg:order-last lg:sticky lg:top-0 space-y-4">
                <div className="rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] p-4 shadow-[4px_4px_0px_#D5C7A9]">
                  <h4 className="font-display mb-3 border-b border-[#D5C7A9] pb-2 text-sm font-bold uppercase tracking-wider text-[#1E3528]">
                    Tiến độ hai bên
                  </h4>

                  <div className="space-y-3">
                    <div className="rounded-lg border border-[#1E3528] bg-[#EAE1CE] p-2.5">
                      <div className="flex items-center justify-between text-xs font-bold text-[#1E3528]">
                        <span className="truncate">{me?.displayName} (Bạn)</span>
                        <span>{answeredTotal}/{roomQuestions.length}</span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded bg-[#D5C7A9]">
                        <div
                          className="h-full bg-[#1E3528] transition-all"
                          style={{ width: `${Math.round((answeredTotal / Math.max(1, roomQuestions.length)) * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#D5C7A9] bg-[#F4EFE2] p-2.5">
                      <div className="flex items-center justify-between text-xs font-bold text-[#A61C1C]">
                        <span className="truncate">{opp?.displayName || 'Đối thủ'}</span>
                        <span>
                          {opp?.finished ? 'Đã nộp ✓' : `${opp?.answered || 0}/${roomQuestions.length}`}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded bg-[#D5C7A9]">
                        <div
                          className="h-full bg-[#A61C1C] transition-all"
                          style={{
                            width: `${Math.round(((opp?.answered || 0) / Math.max(1, roomQuestions.length)) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {!me?.finished && (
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
                        onClick={submitMyExam}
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

          {/* STEP 4: RESULT + XEM LẠI TOÀN BỘ BÀI LÀM & ĐÁP ÁN */}
          {step === 'result' && room && rewardInfo && (
            <div className="mx-auto max-w-4xl space-y-6">
              {/* Tổng kết tỷ số */}
              <div className="rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-6 text-center shadow-[4px_4px_0px_#D5C7A9]">
                <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-xl bg-[#1E3528] text-2xl text-[#FAF7F0]">
                  {rewardInfo.outcome === 'win' ? '🏆' : rewardInfo.outcome === 'draw' ? '🤝' : '🔥'}
                </div>
                <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-[#1E3528]">
                  {rewardInfo.outcome === 'win'
                    ? 'Chiến Thắng Áp Đảo!'
                    : rewardInfo.outcome === 'draw'
                    ? 'Bất Phân Thắng Bại!'
                    : 'Thua Sát Nút — Phục Thù Thôi!'}
                </h3>

                <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border-2 border-[#1E3528] bg-[#EAE1CE] px-4 py-1 text-sm font-extrabold">
                  <Trophy className="h-4 w-4 text-[#A61C1C]" />
                  <span className={rewardInfo.deltaScore >= 0 ? 'text-[#2E5A36]' : 'text-[#A61C1C]'}>
                    {rewardInfo.deltaScore >= 0 ? `+${rewardInfo.deltaScore}` : rewardInfo.deltaScore} điểm xếp hạng
                  </span>
                </div>

                <div className="mx-auto mt-5 grid max-w-lg grid-cols-2 gap-3">
                  <div className="rounded-xl border-2 border-[#1E3528] bg-[#EAE1CE] p-4">
                    <div className="truncate text-xs font-bold uppercase text-[#1E3528]">{me?.displayName}</div>
                    <div className="font-display mt-1 text-3xl font-bold text-[#1E3528]">
                      {rewardInfo.myScore}/{roomQuestions.length}
                    </div>
                  </div>
                  <div className="rounded-xl border-2 border-[#A61C1C] bg-[#F8E2E2] p-4">
                    <div className="truncate text-xs font-bold uppercase text-[#A61C1C]">{opp?.displayName}</div>
                    <div className="font-display mt-1 text-3xl font-bold text-[#A61C1C]">
                      {rewardInfo.oppScore}/{roomQuestions.length}
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setRoom(null);
                      setStep('lobby');
                    }}
                    className="rounded-xl bg-[#A61C1C] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wide text-[#FAF7F0] hover:bg-[#8B1616]"
                  >
                    Đấu ván mới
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

              {/* Xem lại chi tiết từng câu hỏi + đáp án + lời giải */}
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
