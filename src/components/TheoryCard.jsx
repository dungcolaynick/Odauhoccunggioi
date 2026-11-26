import { memo, useState } from 'react';
import { BookMarked, ChevronDown, ChevronUp } from 'lucide-react';
import MathText from './MathText';

function TheoryCard({ theory }) {
  const [open, setOpen] = useState(true);
  if (!theory) return null;

  return (
    <section className="rounded-2xl border-2 border-[#1E3528] bg-[#FAF7F0] shadow-[4px_4px_0px_#D5C7A9]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-[#F4EFE2] sm:px-5"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1E3528] text-[#FAF7F0]">
            <BookMarked className="h-4 w-4" />
          </span>
          <div>
            <span className="block text-[10px] font-extrabold uppercase tracking-widest text-[#A61C1C]">
              Tóm tắt kiến thức &amp; Công thức
            </span>
            <h3 className="font-display text-sm font-bold uppercase tracking-wide text-[#1E3528] sm:text-base">
              {theory.title || 'Lý thuyết trọng tâm'}
            </h3>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-lg border border-[#C8B99B] bg-[#EAE1CE] px-2.5 py-1 text-xs font-bold text-[#1E3528]">
          {open ? 'Thu gọn' : 'Xem lý thuyết'}
          {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </span>
      </button>

      {open && (
        <div className="space-y-4 border-t-2 border-[#D5C7A9] px-4 py-4 text-sm leading-relaxed text-[#1F241D] sm:px-5">
          {theory.general_form && (
            <div className="rounded-xl border-l-4 border-l-[#A61C1C] bg-[#EFE8D5] px-4 py-3 font-medium">
              <MathText text={theory.general_form} />
            </div>
          )}

          {theory.step_1 && (
            <div className="space-y-2.5 rounded-xl border border-[#D5C7A9] bg-white p-4">
              <div className="font-bold text-[#1E3528]">
                <MathText text={theory.step_1.title} />
              </div>
              {theory.step_1.characteristic_equation && (
                <div className="text-xs text-[#3E4537] sm:text-sm">
                  <MathText text={theory.step_1.characteristic_equation} />
                </div>
              )}
              {Array.isArray(theory.step_1.cases) && (
                <div className="grid grid-cols-1 gap-2 pt-1">
                  {theory.step_1.cases.map((c, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-[#EAE1CE] bg-[#FAF7F0] px-3.5 py-2.5 text-xs sm:text-sm"
                    >
                      <div className="font-semibold text-[#4A5D23]">
                        <MathText text={c.condition} />
                      </div>
                      <div className="mt-1 overflow-x-auto overflow-y-hidden py-0.5 font-medium text-[#1E3528]">
                        <MathText text={c.general_solution} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {theory.step_2 && (
            <div className="space-y-3 rounded-xl border border-[#D5C7A9] bg-white p-4">
              <div className="font-bold text-[#1E3528]">
                <MathText text={theory.step_2.title} />
              </div>

              {[theory.step_2.case_1, theory.step_2.case_2].filter(Boolean).map((cs, cIdx) => (
                <div
                  key={cIdx}
                  className="space-y-1.5 rounded-lg border border-[#EAE1CE] bg-[#FAF7F0] p-3.5 text-xs sm:text-sm"
                >
                  <div className="font-bold text-[#A61C1C]">
                    Trường hợp {cIdx + 1}: <MathText text={cs.form_f} />
                  </div>
                  <div className="overflow-x-auto overflow-y-hidden py-0.5 font-semibold text-[#1E3528]">
                    Dạng nghiệm riêng: <MathText text={cs.form_yr} />
                  </div>
                  {Array.isArray(cs.parameters) && (
                    <div className="space-y-1 pt-1 text-[#3E4537]">
                      {cs.parameters.map((line, lIdx) => (
                        <div key={lIdx}>
                          <MathText text={line} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {theory.step_3 && (
            <div className="rounded-xl border border-[#B8C79C] bg-[#E5ECD8] px-4 py-3">
              <div className="font-bold text-[#1E3528]">
                <MathText text={theory.step_3.title} />
              </div>
              {theory.step_3.formula && (
                <div className="mt-1 font-medium text-[#2F3E12]">
                  <MathText text={theory.step_3.formula} />
                </div>
              )}
            </div>
          )}

          {Array.isArray(theory.sections) && theory.sections.length > 0 && (
            <div className="space-y-3">
              {theory.sections.map((sec, sIdx) => (
                <div key={sIdx} className="space-y-2.5 rounded-xl border border-[#D5C7A9] bg-white p-4">
                  {sec.topic && (
                    <div className="font-bold text-[#1E3528]">
                      <MathText text={sec.topic} />
                    </div>
                  )}
                  {sec.formula && (
                    <div className="overflow-x-auto overflow-y-hidden rounded-lg border border-[#EAE1CE] bg-[#FAF7F0] px-3.5 py-2 font-medium text-[#1E3528]">
                      <MathText text={sec.formula} />
                    </div>
                  )}
                  {Array.isArray(sec.contents) && sec.contents.length > 0 && (
                    <div className="space-y-2 pt-0.5">
                      {sec.contents.map((item, cIdx) => (
                        <div
                          key={cIdx}
                          className="space-y-1.5 rounded-lg border border-[#EAE1CE] bg-[#FAF7F0] px-3.5 py-2.5 text-xs sm:text-sm"
                        >
                          {item.case && (
                            <div className="font-semibold text-[#4A5D23]">
                              <MathText text={item.case} />
                            </div>
                          )}
                          {item.formula && (
                            <div className="overflow-x-auto overflow-y-hidden py-0.5 font-medium text-[#1E3528]">
                              <MathText text={item.formula} />
                            </div>
                          )}
                          {item.note && (
                            <div className="overflow-x-auto overflow-y-hidden border-l-2 border-l-[#A61C1C] pl-2.5 text-[#3E4537]">
                              <MathText text={item.note} />
                            </div>
                          )}
                          {Array.isArray(item.subcases) && item.subcases.length > 0 && (
                            <div className="space-y-1 pt-0.5 text-[#3E4537]">
                              {item.subcases.map((sub, subIdx) => (
                                <div key={subIdx} className="overflow-x-auto overflow-y-hidden py-0.5">
                                  <MathText text={sub} />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {Array.isArray(theory.important_notes) && theory.important_notes.length > 0 && (
            <div className="rounded-xl border-l-4 border-l-[#4A5D23] bg-[#EAE1CE] px-4 py-3 text-xs sm:text-sm">
              <div className="mb-1 font-bold uppercase tracking-wide text-[#1E3528]">Lưu ý quan trọng</div>
              <div className="space-y-1 text-[#1F241D]">
                {theory.important_notes.map((note, nIdx) => (
                  <div key={nIdx}>
                    <MathText text={note} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export default memo(TheoryCard);
