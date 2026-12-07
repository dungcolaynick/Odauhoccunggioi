import React, { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, ChevronUp, ChevronDown, Swords, ShieldAlert, Crown } from 'lucide-react';
import UserAvatar from './UserAvatar';

const ATTACK_ICONS = ['⚡', '💥', '🔥', '📐', '✨'];

function getLiveBossTaunt(hpPct) {
  if (hpPct <= 0) return 'Á á... hết máu rồi! Tụi này giải nhanh quá!! 🏳️';
  if (hpPct <= 25) return 'Choáng váng quá... sắp gục thật rồi sao?! 💫';
  if (hpPct <= 60) return 'Hừm... gãi ngứa cũng đau phết đấy! 💦';
  return 'Nhìn gì? Làm hết nổi đề này không mà đòi qua môn?! 🦭';
}

export default function CoopBossBattleStage({
  mode = 'playing', // 'playing' | 'finished'
  members = [],
  teamAnswers = {},
  totalQuestions = 1,
  solvedCorrect = 0,
  accuracy = 0,
  memberAnsweredMap = {},
}) {
  const safeTotal = Math.max(1, totalQuestions || 1);
  const answeredCount = Object.keys(teamAnswers || {}).length;
  const isVictory = mode === 'finished' && answeredCount >= safeTotal && accuracy >= 50;

  const [collapsed, setCollapsed] = useState(false);
  const [sealImgError, setSealImgError] = useState(false);

  // Live attack state (khi đang làm bài)
  const [attackerUid, setAttackerUid] = useState('');
  const [attackSeq, setAttackSeq] = useState(0);
  const [attackEmoji, setAttackEmoji] = useState('💥');
  const [bossHitSeq, setBossHitSeq] = useState(0);
  const prevAnswersSnapshotRef = useRef({});

  // Finale animation state (khi kết thúc trận)
  // 'rush' -> 'ko' (nếu thắng) | 'rush' -> 'dizzy' -> 'counter' (nếu thua)
  const [finalePhase, setFinalePhase] = useState('rush');
  const [replayNonce, setReplayNonce] = useState(0);

  // Theo dõi câu trả lời mới nhất để kích hoạt hoạt họa tung đòn
  useEffect(() => {
    if (mode !== 'playing') return;
    const prev = prevAnswersSnapshotRef.current || {};
    let newestAns = null;

    Object.entries(teamAnswers || {}).forEach(([qIdx, ans]) => {
      if (!ans) return;
      const old = prev[qIdx];
      if (!old || old.answeredAt !== ans.answeredAt || old.selected !== ans.selected) {
        if (!newestAns || (ans.answeredAt || 0) >= (newestAns.answeredAt || 0)) {
          newestAns = ans;
        }
      }
    });

    prevAnswersSnapshotRef.current = { ...(teamAnswers || {}) };

    if (newestAns?.solvedByUid) {
      setAttackerUid(newestAns.solvedByUid);
      setAttackEmoji(ATTACK_ICONS[Math.floor(Math.random() * ATTACK_ICONS.length)]);
      setAttackSeq((s) => s + 1);
      setBossHitSeq((s) => s + 1);

      const timer = setTimeout(() => {
        setAttackerUid('');
      }, 600);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [mode, teamAnswers]);

  // Chuỗi hoạt họa kết thúc trận
  useEffect(() => {
    if (mode !== 'finished') return undefined;
    setFinalePhase('rush');

    if (isVictory) {
      const t1 = setTimeout(() => setFinalePhase('ko'), 1350);
      return () => clearTimeout(t1);
    }

    const t1 = setTimeout(() => setFinalePhase('dizzy'), 1250);
    const t2 = setTimeout(() => setFinalePhase('counter'), 2800);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [mode, isVictory, replayNonce]);

  // Tính % thanh máu hiển thị của Boss
  const bossHpPct = useMemo(() => {
    if (mode === 'playing') {
      const rem = Math.max(0, safeTotal - answeredCount);
      return Math.round((rem / safeTotal) * 100);
    }

    if (isVictory) {
      return finalePhase === 'rush' ? 18 : 0;
    }

    // Nếu chưa trả lời hết hoặc không đủ sát thương
    const baseRemain =
      answeredCount < safeTotal
        ? Math.max(18, Math.round(((safeTotal - solvedCorrect) / safeTotal) * 100))
        : Math.max(25, 100 - accuracy);

    if (finalePhase === 'rush') return Math.min(95, baseRemain + 20);
    if (finalePhase === 'dizzy') return baseRemain;
    // Khi Boss tỉnh dậy phản công -> hồi nộ lên chút
    return Math.min(100, Math.max(baseRemain + 15, 35));
  }, [mode, safeTotal, answeredCount, isVictory, finalePhase, solvedCorrect, accuracy]);

  const bossLabel = useMemo(() => {
    if (mode === 'playing') return getLiveBossTaunt(bossHpPct);
    if (isVictory) {
      return finalePhase === 'rush'
        ? 'Á á! Cả đội tụi nó lao lên cùng lúc rồi!! 😱'
        : 'K.O!! Đại Đế Hải Cẩu đã bị đánh bại hoàn toàn! 🏳️💥';
    }
    if (finalePhase === 'rush') return 'Hừ! Đòn đánh vẫn chưa đủ hạ gục ta đâu!';
    if (finalePhase === 'dizzy') return 'Ui da... choáng váng mặt mày quá... 😵‍💫💫';
    return 'TỈNH RỒI NÈ!! SÓNG THẦN HẢI CẨU BÉO QUÉT SẠCH!! 🌊💥';
  }, [mode, bossHpPct, isVictory, finalePhase]);

  const bossAnimClass = useMemo(() => {
    if (mode === 'playing') {
      return bossHitSeq > 0 ? 'animate-boss-hit' : '';
    }
    if (isVictory) {
      return finalePhase === 'rush'
        ? 'animate-boss-hit'
        : 'rotate-12 scale-90 opacity-60 grayscale transition-all duration-500';
    }
    if (finalePhase === 'rush') return 'animate-boss-hit';
    if (finalePhase === 'dizzy') return 'animate-boss-dizzy';
    return 'animate-boss-slam';
  }, [mode, bossHitSeq, isVictory, finalePhase]);

  const visibleMembers = members.slice(0, 5);

  return (
    <div className="rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] p-3 shadow-[4px_4px_0px_#D5C7A9]">
      {/* Top Bar: Tên Boss + Thanh Máu + Nút Thu gọn / Xem lại */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md border border-[#1E3528] bg-[#A61C1C] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-[#FAF7F0]">
            <Swords className="h-3 w-3 text-[#F6CE46]" />
            BOSS ĐẠI CƯƠNG
          </span>
          <span className="font-display text-sm font-bold uppercase tracking-wide text-[#1E3528]">
            Hải Cẩu Béo Khó Tính
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`rounded-md border px-2 py-0.5 text-[10px] font-black ${
              bossHpPct === 0
                ? 'border-[#2E5A36] bg-[#E5ECD8] text-[#2E5A36]'
                : 'border-[#A61C1C] bg-[#F8E2E2] text-[#A61C1C]'
            }`}
          >
            HP: {bossHpPct}%
          </span>

          {mode === 'finished' ? (
            <button
              type="button"
              onClick={() => setReplayNonce((n) => n + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#1E3528] bg-[#EAE1CE] px-2 py-0.5 text-[10px] font-extrabold text-[#1E3528] hover:bg-[#DFD3BA]"
              title="Phát lại hoạt họa kết thúc trận"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Xem lại hoạt họa</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="inline-flex items-center gap-0.5 rounded-lg border border-[#D5C7A9] bg-[#F4EFE2] px-2 py-0.5 text-[10px] font-bold text-[#1E3528] hover:border-[#1E3528]"
            >
              {collapsed ? (
                <>
                  <span>Mở sân đấu</span>
                  <ChevronDown className="h-3 w-3" />
                </>
              ) : (
                <>
                  <span>Thu gọn</span>
                  <ChevronUp className="h-3 w-3" />
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Thanh Máu Boss (Phẳng, không gradient) */}
      <div className="mt-2">
        <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#1E3528] bg-[#EAE1CE]">
          <div
            className={`h-full transition-all duration-500 ${
              bossHpPct <= 25 ? 'bg-[#D97706]' : 'bg-[#A61C1C]'
            }`}
            style={{ width: `${bossHpPct}%` }}
          />
        </div>
        {mode === 'playing' && (
          <div className="mt-1 flex items-center justify-between text-[10px] font-bold text-[#5C6352]">
            <span>Đã gây sát thương: {answeredCount}/{safeTotal} câu</span>
            <span>Trả lời hết đề để hạ gục Hải Cẩu!</span>
          </div>
        )}
      </div>

      {/* Sân đấu 2 bên: Đội Bạn Bè vs Boss Hải Cẩu */}
      {!collapsed && (
        <div className="relative mt-3 overflow-hidden rounded-xl border-2 border-[#1E3528] bg-[#F4EFE2] px-3 py-4 sm:px-5">
          {/* Nền sọc retro nhẹ phẳng */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
            {/* BÊN TRÁI: ĐỘI HÌNH BẠN BÈ (AVATAR THẬT) */}
            <div className="relative z-10 flex flex-wrap items-center justify-start gap-2 sm:gap-3">
              {visibleMembers.map((m, idx) => {
                const isAttacking =
                  (mode === 'playing' && attackerUid === m.uid) ||
                  (mode === 'finished' && finalePhase === 'rush');
                const isCelebrating = mode === 'finished' && isVictory && finalePhase === 'ko';
                const isKnockedOut = mode === 'finished' && !isVictory && finalePhase === 'counter';
                const hits = memberAnsweredMap[m.uid] ?? m.answeredCount ?? 0;

                return (
                  <div
                    key={m.uid || idx}
                    className={`relative flex flex-col items-center transition-transform ${
                      isAttacking
                        ? mode === 'playing'
                          ? 'animate-coop-lunge z-20'
                          : 'animate-coop-rush z-20'
                        : isCelebrating
                          ? 'animate-coop-celebrate'
                          : isKnockedOut
                            ? 'animate-coop-knockout opacity-75 grayscale-[30%]'
                            : ''
                    }`}
                    style={
                      isCelebrating
                        ? { animationDelay: `${idx * 90}ms` }
                        : isAttacking && mode === 'finished'
                          ? { animationDelay: `${idx * 70}ms` }
                          : undefined
                    }
                  >
                    {isCelebrating && (
                      <span className="mb-0.5 text-xs">👑</span>
                    )}
                    {isKnockedOut && (
                      <span className="mb-0.5 text-xs">💫</span>
                    )}
                    <div className="relative">
                      <UserAvatar user={m} size="sm" />
                      {hits > 0 && (
                        <span className="absolute -right-1.5 -bottom-1 rounded-full border border-[#1E3528] bg-[#F6CE46] px-1 text-[9px] font-black text-[#1E3528]">
                          {hits}
                        </span>
                      )}
                    </div>
                    <span className="mt-1 max-w-[54px] truncate text-[10px] font-extrabold text-[#1E3528]">
                      {m.displayName}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* GIỮA: HIỆU ỨNG ĐÒN ĐÁNH BAY NGANG / VS */}
            <div className="relative flex w-14 flex-col items-center justify-center sm:w-20">
              {mode === 'playing' && attackSeq > 0 && attackerUid && (
                <span
                  key={attackSeq}
                  className="animate-projectile-fly pointer-events-none absolute text-2xl select-none"
                >
                  {attackEmoji}
                </span>
              )}

              {mode === 'finished' && finalePhase === 'rush' && (
                <span className="animate-projectile-fly pointer-events-none text-2xl select-none">
                  💥⚡
                </span>
              )}

              {mode === 'finished' && isVictory && finalePhase === 'ko' ? (
                <span className="rounded-lg border-2 border-[#1E3528] bg-[#2E5A36] px-2 py-0.5 font-display text-xs font-black uppercase text-[#F6CE46] shadow-[2px_2px_0px_#1E3528]">
                  THẮNG!
                </span>
              ) : mode === 'finished' && !isVictory && finalePhase === 'counter' ? (
                <span className="rounded-lg border-2 border-[#1E3528] bg-[#A61C1C] px-2 py-0.5 font-display text-xs font-black uppercase text-[#FAF7F0] shadow-[2px_2px_0px_#1E3528]">
                  THUA!
                </span>
              ) : (
                <span className="rounded-full border-2 border-[#1E3528] bg-[#EAE1CE] px-2 py-0.5 font-display text-[11px] font-black text-[#A61C1C]">
                  VS
                </span>
              )}
            </div>

            {/* BÊN PHẢI: BOSS HẢI CẨU */}
            <div className="relative z-10 flex flex-col items-center justify-end sm:items-end">
              {/* Bong bóng lời thoại Boss */}
              <div
                className={`mb-2 max-w-[210px] rounded-xl border-2 px-2.5 py-1 text-center text-[10.5px] font-extrabold leading-snug shadow-[2px_2px_0px_#1E3528] ${
                  mode === 'finished' && !isVictory && finalePhase === 'counter'
                    ? 'border-[#1E3528] bg-[#A61C1C] text-[#FAF7F0]'
                    : 'border-[#1E3528] bg-[#FAF7F0] text-[#1E3528]'
                }`}
              >
                {bossLabel}
              </div>

              <div className="relative inline-block">
                {/* Floating damage text khi vừa trúng đòn */}
                {mode === 'playing' && bossHitSeq > 0 && attackerUid && (
                  <span
                    key={`dmg-${bossHitSeq}`}
                    className="animate-dmg-float pointer-events-none absolute -top-4 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-md border border-[#1E3528] bg-[#F6CE46] px-1.5 py-0.5 text-[10px] font-black text-[#A61C1C]"
                  >
                    -1 Đòn 💥
                  </span>
                )}

                {/* Sao choáng váng khi Boss sắp gục hoặc đang choáng */}
                {((mode === 'playing' && bossHpPct <= 25 && bossHpPct > 0) ||
                  (mode === 'finished' && !isVictory && finalePhase === 'dizzy')) && (
                  <div className="pointer-events-none absolute -top-3 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap text-base select-none">
                    💫 😵‍💫 💫
                  </div>
                )}

                {/* Dấu K.O khi đánh bại Boss */}
                {mode === 'finished' && isVictory && finalePhase === 'ko' && (
                  <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center">
                    <span className="-rotate-12 rounded-lg border-2 border-[#FAF7F0] bg-[#A61C1C] px-2.5 py-0.5 font-display text-lg font-black uppercase text-[#F6CE46] shadow-[3px_3px_0px_#1E3528]">
                      K.O! 💥
                    </span>
                  </div>
                )}

                {/* Khung ảnh Boss Hải Cẩu */}
                <div
                  key={mode === 'playing' ? `hit-${bossHitSeq}` : `fin-${finalePhase}-${replayNonce}`}
                  className={`relative h-24 w-32 overflow-hidden rounded-2xl border-2 border-[#1E3528] bg-[#D9E7F2] shadow-[3px_3px_0px_#1E3528] sm:h-28 sm:w-40 ${bossAnimClass}`}
                >
                  {!sealImgError ? (
                    <img
                      src="/images/coop/boss-seal.jpg"
                      alt="Boss Hải Cẩu Béo"
                      draggable={false}
                      onError={() => setSealImgError(true)}
                      className="h-full w-full object-cover object-[28%_55%]"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-[#D9E7F2] text-center">
                      <span className="text-4xl">🦭</span>
                      <span className="mt-0.5 text-[10px] font-black text-[#1E3528]">Hải Cẩu Boss</span>
                    </div>
                  )}

                  {/* Mắt đỏ rực khi Boss phản công */}
                  {mode === 'finished' && !isVictory && finalePhase === 'counter' && (
                    <span className="pointer-events-none absolute top-1.5 right-1.5 rounded bg-[#A61C1C] px-1.5 py-0.5 text-[9px] font-black text-[#F6CE46]">
                      NỘ 100% 🔥
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Thanh thông báo kết quả kịch tính bên dưới sân đấu khi xong trận */}
          {mode === 'finished' && (
            <div
              className={`mt-3 flex items-center justify-center gap-2 rounded-xl border-2 px-3 py-2 text-center text-xs font-extrabold ${
                isVictory && finalePhase === 'ko'
                  ? 'border-[#2E5A36] bg-[#E5ECD8] text-[#2E5A36]'
                  : !isVictory && finalePhase === 'counter'
                    ? 'border-[#A61C1C] bg-[#F8E2E2] text-[#A61C1C]'
                    : 'border-[#1E3528] bg-[#FAF7F0] text-[#1E3528]'
              }`}
            >
              {isVictory ? (
                finalePhase === 'ko' ? (
                  <>
                    <Crown className="h-4 w-4 text-[#D97706]" />
                    <span>
                      Chiến thắng! Đội bạn đã giải hết {answeredCount}/{safeTotal} câu và hạ gục Boss Hải Cẩu!
                    </span>
                  </>
                ) : (
                  <span>⚔️ Đội bạn đang tung đòn kết liễu Boss Hải Cẩu...</span>
                )
              ) : finalePhase === 'counter' ? (
                <>
                  <ShieldAlert className="h-4 w-4" />
                  <span>
                    {answeredCount < safeTotal
                      ? `Chưa làm hết đề (${answeredCount}/${safeTotal} câu) — Hải Cẩu chỉ choáng váng rồi tỉnh dậy đánh bại cả đội!`
                      : `Độ chính xác (${accuracy}%) chưa đủ hạ gục Boss — Hải Cẩu tỉnh dậy phản công cả đội!`}
                  </span>
                </>
              ) : finalePhase === 'dizzy' ? (
                <span>💫 Boss Hải Cẩu đang choáng váng... nhưng vẫn còn {bossHpPct}% máu!</span>
              ) : (
                <span>⚔️ Đội bạn đang tổng lực tấn công Boss Hải Cẩu...</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
