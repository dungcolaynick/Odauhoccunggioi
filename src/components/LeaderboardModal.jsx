import { useState, useEffect } from 'react';
import { X, Trophy, Clock, Swords, Award } from 'lucide-react';
import {
  subscribeLeaderboard,
  getRankTier,
  formatStudyDuration,
  POINTS,
} from '../utils/rankSystem';

export default function LeaderboardModal({ currentUser, onClose }) {
  const [tab, setTab] = useState('score');
  const [players, setPlayers] = useState([]);

  useEffect(() => {
    const unsub = subscribeLeaderboard(tab, setPlayers);
    return () => unsub && unsub();
  }, [tab]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#142018]/65 p-4">
      <div className="animate-modal-pop relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] shadow-[6px_6px_0px_#1E3528]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 bg-[#1E3528] px-5 py-4 text-[#FAF7F0] sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#A61C1C] text-[#FAF7F0]">
              <Trophy className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold uppercase tracking-wider">
                Bảng Vàng Xếp Hạng
              </h2>
              <p className="text-[11px] text-[#D5C7A9]">
                Gộp chung thành tích Học bài, Thi thử &amp; PK 1v1
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#4A5D23] bg-[#294636] p-1.5 text-[#FAF7F0] transition hover:bg-[#A61C1C]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Chuyển tab */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5C7A9] bg-[#EAE1CE] px-5 py-3 sm:px-6">
          <div className="inline-flex rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] p-1">
            <button
              type="button"
              onClick={() => setTab('score')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                tab === 'score' ? 'bg-[#1E3528] text-[#FAF7F0]' : 'text-[#3E4537] hover:text-[#1E3528]'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              Điểm xếp hạng (Học + PK)
            </button>
            <button
              type="button"
              onClick={() => setTab('studySeconds')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                tab === 'studySeconds' ? 'bg-[#A61C1C] text-[#FAF7F0]' : 'text-[#3E4537] hover:text-[#1E3528]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Thời gian học (Thi thử)
            </button>
          </div>
        </div>

        {/* Quy tắc */}
        <div className="border-b border-[#D5C7A9] bg-[#F4EFE2] px-5 py-2.5 text-[11.5px] text-[#3E4537] sm:px-6">
          <span className="font-bold uppercase text-[#A61C1C]">Quy đổi điểm:</span>{' '}
          Ôn tập đúng <strong>+{POINTS.PRACTICE_CORRECT}đ</strong> • Thi thử đúng <strong>+{POINTS.EXAM_CORRECT}đ/câu</strong> •{' '}
          PK thắng <strong className="text-[#2E5A36]">+{POINTS.PK_WIN_BONUS}đ (+{POINTS.PK_CORRECT_PER_Q}đ/câu)</strong> •{' '}
          PK thua <strong className="text-[#A61C1C]">{POINTS.PK_LOSE_PENALTY}đ</strong>
        </div>

        {/* Danh sách */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {players.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-[#C8B99B] bg-[#F4EFE2] py-12 text-center text-sm text-[#5C6352]">
              Chưa có học viên nào trên bảng vàng. Hãy đăng nhập và bắt đầu luyện đề ngay!
            </div>
          ) : (
            <div className="space-y-2.5">
              {players.map((p, idx) => {
                const isMe = currentUser?.uid === p.uid;
                const tier = getRankTier(p.score);
                const rankBadge =
                  idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;

                return (
                  <div
                    key={p.uid}
                    className={`flex items-center justify-between gap-3 rounded-xl border-2 px-4 py-3 transition ${
                      isMe
                        ? 'border-[#1E3528] bg-[#EAE1CE]'
                        : 'border-[#D5C7A9] bg-white hover:border-[#4A5D23]'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="font-display w-8 text-center text-base font-bold text-[#3E4537]">
                        {rankBadge}
                      </span>
                      {p.photoURL ? (
                        <img src={p.photoURL} alt={p.displayName} className="h-9 w-9 rounded-lg border border-[#1E3528]" />
                      ) : (
                        <div className="font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1E3528] text-xs font-bold text-[#FAF7F0]">
                          {p.displayName?.charAt(0)?.toUpperCase() || 'H'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-[#1F241D]">
                            {p.displayName}
                          </span>
                          {isMe && (
                            <span className="rounded bg-[#A61C1C] px-2 py-0.5 text-[10px] font-bold text-[#FAF7F0]">
                              Bạn
                            </span>
                          )}
                          <span className={`rounded border px-2 py-0.5 text-[10px] font-bold ${tier.color}`}>
                            {tier.emoji} {tier.label}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[11px] text-[#5C6352]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" /> {formatStudyDuration(p.studySeconds)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Swords className="h-3 w-3" /> {p.pkWins || 0}T - {p.pkLosses || 0}B
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      {tab === 'score' ? (
                        <>
                          <div className="font-display text-lg font-bold text-[#A61C1C]">{p.score || 0} đ</div>
                          <div className="text-[11px] text-[#5C6352]">Tổng điểm</div>
                        </>
                      ) : (
                        <>
                          <div className="font-display text-lg font-bold text-[#1E3528]">
                            {formatStudyDuration(p.studySeconds)}
                          </div>
                          <div className="text-[11px] text-[#5C6352]">{p.score || 0} điểm</div>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
