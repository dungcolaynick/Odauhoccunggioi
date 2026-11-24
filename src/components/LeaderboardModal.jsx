import { useState, useEffect } from 'react';
import { X, Trophy, Clock, Swords, Award } from 'lucide-react';
import {
  subscribeLeaderboard,
  getRankTier,
  formatStudyDuration,
  POINTS,
} from '../utils/rankSystem';

export default function LeaderboardModal({ currentUser, onClose }) {
  const [tab, setTab] = useState('score'); // 'score' | 'studySeconds'
  const [players, setPlayers] = useState([]);

  useEffect(() => {
    const unsub = subscribeLeaderboard(tab, setPlayers);
    return () => unsub && unsub();
  }, [tab]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="relative flex max-h-[88vh] w-full max-w-2xl flex-col rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5 sm:p-6">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">
              <Trophy className="h-3.5 w-3.5" />
              Bảng xếp hạng chung
            </div>
            <h2 className="mt-1.5 text-xl font-extrabold text-slate-900">
              Xếp hạng Học tập &amp; PK Đối kháng
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Chuyển tab Điểm xếp hạng vs Thời gian thi thử */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/60 px-5 py-3 sm:px-6">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setTab('score')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                tab === 'score' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              Điểm xếp hạng (Học + PK)
            </button>
            <button
              type="button"
              onClick={() => setTab('studySeconds')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                tab === 'studySeconds' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              Thời gian học (Thi thử)
            </button>
          </div>
        </div>

        {/* Quy tắc tính điểm gộp */}
        <div className="border-b border-slate-100 bg-blue-50/50 px-5 py-2.5 text-[11.5px] text-slate-600 sm:px-6">
          <span className="font-bold text-blue-800">Cách tính điểm gộp:</span>{' '}
          Ôn tập đúng <strong>+{POINTS.PRACTICE_CORRECT}đ</strong> • Thi thử đúng <strong>+{POINTS.EXAM_CORRECT}đ/câu</strong> •{' '}
          PK thắng <strong className="text-emerald-700">+{POINTS.PK_WIN_BONUS}đ (+{POINTS.PK_CORRECT_PER_Q}đ/câu)</strong> •{' '}
          PK thua <strong className="text-rose-600">{POINTS.PK_LOSE_PENALTY}đ</strong>
        </div>

        {/* Danh sách xếp hạng */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {players.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 py-12 text-center text-sm text-slate-500">
              Chưa có học viên nào trên bảng xếp hạng. Hãy đăng nhập và bắt đầu học hoặc PK ngay!
            </div>
          ) : (
            <div className="space-y-2">
              {players.map((p, idx) => {
                const isMe = currentUser?.uid === p.uid;
                const tier = getRankTier(p.score);
                const rankBadge =
                  idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;

                return (
                  <div
                    key={p.uid}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition ${
                      isMe
                        ? 'border-blue-300 bg-blue-50/70 ring-1 ring-blue-200'
                        : 'border-slate-200/80 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="w-8 text-center text-base font-extrabold text-slate-500">
                        {rankBadge}
                      </span>
                      {p.photoURL ? (
                        <img src={p.photoURL} alt={p.displayName} className="h-9 w-9 rounded-full border border-slate-200" />
                      ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-white">
                          {p.displayName?.charAt(0)?.toUpperCase() || 'H'}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-sm font-bold text-slate-900">
                            {p.displayName}
                          </span>
                          {isMe && (
                            <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              Bạn
                            </span>
                          )}
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${tier.color}`}>
                            {tier.emoji} {tier.label}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[11px] text-slate-500">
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
                          <div className="text-base font-extrabold text-blue-700">{p.score || 0} đ</div>
                          <div className="text-[11px] text-slate-400">Tổng điểm</div>
                        </>
                      ) : (
                        <>
                          <div className="text-base font-extrabold text-indigo-700">
                            {formatStudyDuration(p.studySeconds)}
                          </div>
                          <div className="text-[11px] text-slate-400">{p.score || 0} điểm</div>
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
