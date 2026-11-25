import { useState, useRef, useEffect } from 'react';

const FIRE_COUNT_KEY = 'mieu_ong_an_fire_count_v1';

const BLESSINGS = [
  'Chúc con qua môn điểm A+!',
  'Đề tủ trúng phóc, làm đâu đúng đó!',
  'Cầu được ước thấy, không rớt môn nào!',
  'Tâm tịnh đầu sáng, bấm máy không sai!',
  'Ông Ân độ con 9+ cuối kỳ nha!',
];

export default function MieuOngAn() {
  const [bubbles, setBubbles] = useState([]);
  const [fireCount, setFireCount] = useState(() => {
    try {
      return Number(localStorage.getItem(FIRE_COUNT_KEY)) || 0;
    } catch {
      return 0;
    }
  });
  const [blessing, setBlessing] = useState('Chạm gần đây để vái lạy, xin tí lửa qua môn');
  const nextIdRef = useRef(1);

  useEffect(() => {
    try {
      localStorage.setItem(FIRE_COUNT_KEY, String(fireCount));
    } catch {
      // Ignore storage errors
    }
  }, [fireCount]);

  const handleAskForFire = () => {
    const batchCount = 3;
    const newBubbles = Array.from({ length: batchCount }, (_, i) => {
      const id = nextIdRef.current++;
      const leftOffset = 18 + Math.random() * 64;
      const sway1 = `${Math.round((Math.random() - 0.5) * 34)}px`;
      const sway2 = `${Math.round((Math.random() - 0.5) * 52)}px`;
      const sway3 = `${Math.round((Math.random() - 0.5) * 44)}px`;
      const dur = `${(1.25 + Math.random() * 0.65).toFixed(2)}s`;
      const size = 20 + Math.round(Math.random() * 14);
      const delay = `${i * 75}ms`;
      return { id, leftOffset, sway1, sway2, sway3, dur, size, delay };
    });

    setBubbles((prev) => [...prev.slice(-24), ...newBubbles]);
    setFireCount((c) => c + 1);
    setBlessing(BLESSINGS[Math.floor(Math.random() * BLESSINGS.length)]);

    setTimeout(() => {
      const idsToRemove = new Set(newBubbles.map((b) => b.id));
      setBubbles((prev) => prev.filter((b) => !idsToRemove.has(b.id)));
    }, 2100);
  };

  return (
    <div className="cursor-pray mt-8 flex justify-end p-3 -m-3 xl:fixed xl:bottom-5 xl:right-5 xl:z-30 xl:m-0 xl:p-3">
      <div className="relative w-full max-w-[268px] rounded-xl border-2 border-[#1E3528] bg-[#FAF7F0] p-4 shadow-[4px_4px_0px_#1E3528] transition-transform duration-200 hover:-translate-y-0.5">
        {/* Bong bóng 🔥 bay lên */}
        <div className="pointer-events-none absolute inset-x-0 bottom-10 h-52 overflow-visible">
          {bubbles.map((b) => (
            <span
              key={b.id}
              className="animate-fire-bubble absolute bottom-0 select-none"
              style={{
                left: `${b.leftOffset}%`,
                fontSize: `${b.size}px`,
                animationDelay: b.delay,
                '--sway-1': b.sway1,
                '--sway-2': b.sway2,
                '--sway-3': b.sway3,
                '--dur': b.dur,
              }}
            >
              🔥
            </span>
          ))}
        </div>

        {/* Header miếu */}
        <div className="flex items-center justify-between gap-2 border-b border-[#D5C7A9] pb-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#A61C1C] text-lg text-[#FAF7F0]">
              ⛩️
            </span>
            <div>
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#1E3528]">
                Miếu ông Ân
              </h3>
              <p className="text-[11px] font-medium text-[#5C6352]">Góc tâm linh mùa thi</p>
            </div>
          </div>

          {fireCount > 0 && (
            <span className="rounded-md border border-[#D5C7A9] bg-[#EAE1CE] px-2 py-0.5 text-[11px] font-bold text-[#A61C1C]">
              🔥 {fireCount}
            </span>
          )}
        </div>

        <p className="mt-2.5 min-h-[32px] text-xs leading-relaxed text-[#3A4032]">{blessing}</p>

        <button
          type="button"
          onClick={handleAskForFire}
          className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#A61C1C] px-3.5 py-2.5 text-xs font-extrabold uppercase tracking-wide text-[#FAF7F0] transition active:translate-y-0.5 hover:bg-[#8B1616]"
        >
          <span className="text-sm">🤲</span>
          <span>Cho con tí lửa</span>
          <span className="text-sm">🔥</span>
        </button>
      </div>
    </div>
  );
}
