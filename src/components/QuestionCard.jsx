import { memo, useState, useEffect, useMemo } from 'react';
import {
  Bookmark,
  CheckCircle2,
  XCircle,
  Lightbulb,
  BookOpen,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Flag,
  Share2,
} from 'lucide-react';
import MathText from './MathText';
import { parseOption } from '../utils/examLoader';

function QuestionCard({
  question,
  record,
  mode,
  examSubmitted,
  autoShowSolution,
  globalShowSolutions,
  isFocused = false,
  onFocusQuestion,
  onSelectOption,
  onClearAnswer,
  onMarkEssay,
  onToggleFlag,
  onReportQuestion,
  onShareQuestion,
}) {
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [showSharedContext, setShowSharedContext] = useState(true);

  const isMultipleChoice = question.type === 'trac_nghiem';
  const parsedOptions = useMemo(
    () => (isMultipleChoice && Array.isArray(question.options) ? question.options.map((opt, i) => parseOption(opt, i)) : []),
    [isMultipleChoice, question.options]
  );
  const selected = record?.selected ?? null;
  const isFlagged = Boolean(record?.flagged);

  const isGraded = isMultipleChoice
    ? mode === 'practice'
      ? Boolean(selected)
      : Boolean(examSubmitted)
    : false;

  const isCorrect = isMultipleChoice && selected ? selected === question.answer : record?.essayStatus === 'correct';

  useEffect(() => {
    if (globalShowSolutions !== null) {
      setShowSolution(globalShowSolutions);
    }
  }, [globalShowSolutions]);

  useEffect(() => {
    if (mode === 'exam' && !examSubmitted) {
      setShowHint(false);
      setShowSolution(false);
      return;
    }
    if (mode === 'practice' && isMultipleChoice && selected && autoShowSolution) {
      setShowSolution(true);
    }
    if (mode === 'exam' && examSubmitted) {
      setShowSolution(true);
    }
  }, [mode, isMultipleChoice, selected, autoShowSolution, examSubmitted]);

  const cardBorder =
    isGraded && selected
      ? isCorrect
        ? 'border-[#3B5E3A]'
        : 'border-[#A61C1C]'
      : isFlagged
      ? 'border-[#B8860B]'
      : 'border-[#D5C7A9]';

  return (
    <article
      id={`q-${question.uid}`}
      onClick={() => onFocusQuestion && onFocusQuestion(question.uid)}
      className={`question-card-opt scroll-mt-24 rounded-xl border-2 bg-[#FAF7F0] p-5 sm:p-6 transition-colors ${cardBorder} ${
        isFocused ? 'ring-2 ring-[#4A5D23] ring-offset-2 ring-offset-[#F4EFE2]' : ''
      }`}
    >
      {/* Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#EAE1CE] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display inline-flex items-center rounded-md bg-[#1E3528] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FAF7F0]">
            Câu {question.number}
          </span>
          {!isMultipleChoice && (
            <span className="rounded-md border border-[#D5C7A9] bg-[#EAE1CE] px-2.5 py-0.5 text-[11px] font-semibold text-[#3E4537]">
              Tự luận
            </span>
          )}
          {question.chapter && (
            <span className="rounded-md bg-[#4A5D23] px-2.5 py-0.5 text-[11px] font-semibold text-[#FAF7F0]">
              {question.chapter}
            </span>
          )}

          {isGraded && selected && (
            <span
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-bold ${
                isCorrect
                  ? 'bg-[#E2EFE4] text-[#1E4620]'
                  : 'bg-[#F8E2E2] text-[#A61C1C]'
              }`}
            >
              {isCorrect ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
              {isCorrect ? 'Chính xác' : `Sai — Đáp án: ${question.answer}`}
            </span>
          )}

          {isGraded && !selected && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#EAE1CE] px-2.5 py-0.5 text-xs font-bold text-[#3E4537]">
              Chưa chọn — Đáp án: {question.answer}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {mode === 'practice' && selected && (
            <button
              type="button"
              onClick={() => {
                onClearAnswer(question.uid);
                setShowSolution(false);
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D5C7A9] bg-[#F4EFE2] px-2.5 py-1 text-xs font-semibold text-[#4A5240] transition hover:border-[#1E3528] hover:text-[#1E3528]"
              title="Làm lại câu này"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Chọn lại</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleFlag(question.uid)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
              isFlagged
                ? 'border-[#A61C1C] bg-[#A61C1C] text-[#FAF7F0]'
                : 'border-[#D5C7A9] bg-[#F4EFE2] text-[#4A5240] hover:border-[#A61C1C] hover:text-[#A61C1C]'
            }`}
            title="Đánh dấu cần ôn lại"
          >
            <Bookmark className={`h-3.5 w-3.5 ${isFlagged ? 'fill-current' : ''}`} />
            <span>{isFlagged ? 'Cần ôn lại' : 'Đánh dấu'}</span>
          </button>
          {onShareQuestion && (
            <button
              type="button"
              onClick={() => onShareQuestion(question)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D5C7A9] bg-[#E5ECD8] px-2 py-1 text-xs font-semibold text-[#1E3528] transition hover:border-[#1E3528] hover:bg-[#D7E3C3]"
              title="Chia sẻ câu hỏi này lên Chat Thế Giới để hỏi bạn bè"
            >
              <Share2 className="h-3.5 w-3.5 text-[#2E5A36]" />
              <span className="hidden sm:inline">Chia sẻ</span>
            </button>
          )}
          {onReportQuestion && (
            <button
              type="button"
              onClick={() => onReportQuestion(question)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D5C7A9] bg-[#F4EFE2] px-2 py-1 text-xs font-semibold text-[#5C6352] transition hover:border-[#A61C1C] hover:bg-[#F8E2E2] hover:text-[#A61C1C]"
              title="Báo lỗi sai đáp án hoặc lỗi công thức cho Admin"
            >
              <Flag className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Báo lỗi</span>
            </button>
          )}
        </div>
      </div>

      {/* Dữ kiện đề bài chung trích từ câu chính (không cần lướt lên xem lại đề) */}
      {Array.isArray(question.sharedContexts) && question.sharedContexts.length > 0 && (
        <div className="mb-4 rounded-xl border-2 border-[#C8B99B] bg-[#F4EFE2] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#4A5D23]">
              <span>📌</span>
              <span>
                Dữ kiện đề bài ({question.sharedContexts.map((c) => `Câu ${c.fromNumber}`).join(', ')})
              </span>
            </span>
            <button
              type="button"
              onClick={() => setShowSharedContext((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-md border border-[#C8B99B] bg-[#FAF7F0] px-2 py-0.5 text-[10.5px] font-bold text-[#1E3528] hover:bg-[#EAE1CE]"
            >
              {showSharedContext ? (
                <>
                  <ChevronUp className="h-3 w-3" /> Thu gọn
                </>
              ) : (
                <>
                  <ChevronDown className="h-3 w-3" /> Xem dữ kiện
                </>
              )}
            </button>
          </div>

          {showSharedContext && (
            <div className="mt-2.5 space-y-2.5 border-t border-[#D5C7A9] pt-2.5 text-[13.5px] leading-relaxed text-[#2B3329]">
              {question.sharedContexts.map((ctx) => (
                <div key={ctx.fromNumber} className="space-y-2">
                  {question.sharedContexts.length > 1 && (
                    <div className="text-[11px] font-extrabold text-[#1E3528]">• Từ Câu {ctx.fromNumber}:</div>
                  )}
                  <MathText text={ctx.text} multiline />
                  {ctx.image && (
                    <img
                      src={ctx.image}
                      alt={ctx.imageCaption || `Hình minh họa Câu ${ctx.fromNumber}`}
                      className="max-h-56 w-auto max-w-full rounded-lg border border-[#D5C7A9] bg-white p-2 object-contain"
                      loading="lazy"
                    />
                  )}
                  {!ctx.image && ctx.svg && (
                    <div
                      className="w-full overflow-x-auto rounded-lg border border-[#D5C7A9] bg-white p-2 [&_svg]:mx-auto [&_svg]:block [&_svg]:h-auto [&_svg]:max-h-60 [&_svg]:max-w-full"
                      dangerouslySetInnerHTML={{ __html: ctx.svg }}
                    />
                  )}
                  {ctx.table && (Array.isArray(ctx.table.rows) || Array.isArray(ctx.table.headers)) && (
                    <div className="w-full overflow-x-auto rounded-lg border border-[#C8B99B] bg-white">
                      <table className="w-full border-collapse text-center text-xs">
                        {Array.isArray(ctx.table.headers) && ctx.table.headers.length > 0 && (
                          <thead>
                            <tr className="bg-[#EAE1CE] font-bold text-[#1E3528]">
                              {ctx.table.headers.map((cell, cIdx) => (
                                <th key={cIdx} className="border border-[#C8B99B] px-2.5 py-1.5 whitespace-nowrap">
                                  <MathText text={String(cell)} />
                                </th>
                              ))}
                            </tr>
                          </thead>
                        )}
                        <tbody>
                          {(ctx.table.rows || []).map((row, rIdx) => (
                            <tr key={rIdx} className="bg-white text-[#1F241D]">
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="border border-[#D5C7A9] px-2.5 py-1.5">
                                  <MathText text={String(cell)} />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Nội dung câu hỏi */}
      <div className="mb-4 text-[15.5px] leading-relaxed text-[#1F241D]">
        <MathText text={question.question} multiline />
      </div>

      {/* Hình vẽ minh họa */}
      {question.image ? (
        <figure className="mb-5 flex flex-col items-center rounded-xl border border-[#D5C7A9] bg-white p-4">
          <img
            src={question.image}
            alt={question.imageCaption || `Hình minh họa Câu ${question.number}`}
            className="max-h-64 w-auto max-w-full object-contain"
            loading="lazy"
          />
          {question.imageCaption && (
            <figcaption className="mt-2 text-xs font-semibold text-[#5C6352]">
              {question.imageCaption}
            </figcaption>
          )}
        </figure>
      ) : question.svg ? (
        <figure className="mb-5 flex flex-col items-center rounded-xl border border-[#D5C7A9] bg-white p-4">
          <div
            className="w-full overflow-x-auto [&_svg]:mx-auto [&_svg]:block [&_svg]:h-auto [&_svg]:max-h-72 [&_svg]:max-w-full"
            dangerouslySetInnerHTML={{ __html: question.svg }}
          />
          {question.imageCaption && (
            <figcaption className="mt-2 text-xs font-semibold text-[#5C6352]">
              {question.imageCaption}
            </figcaption>
          )}
        </figure>
      ) : null}

      {/* Bảng dữ liệu */}
      {question.table && (Array.isArray(question.table.rows) || Array.isArray(question.table.headers)) && (
        <div className="mb-5 flex flex-col items-center">
          <div className="w-full overflow-x-auto rounded-xl border border-[#C8B99B] bg-white">
            <table className="w-full border-collapse text-center text-sm">
              {Array.isArray(question.table.headers) && question.table.headers.length > 0 && (
                <thead>
                  <tr className="bg-[#EAE1CE] font-bold text-[#1E3528]">
                    {question.table.headers.map((cell, cellIdx) => (
                      <th
                        key={cellIdx}
                        className="border border-[#C8B99B] px-3 py-2 whitespace-nowrap"
                      >
                        <MathText text={String(cell)} />
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody>
                {(question.table.rows || []).map((row, rowIdx) => (
                  <tr
                    key={rowIdx}
                    className={
                      !question.table.headers && rowIdx === 0
                        ? 'bg-[#EAE1CE] font-bold text-[#1E3528]'
                        : 'bg-white text-[#1F241D]'
                    }
                  >
                    {row.map((cell, cellIdx) => (
                      <td
                        key={cellIdx}
                        className={`border border-[#C8B99B] px-3 py-2 whitespace-nowrap ${
                          cellIdx === 0 ? 'bg-[#F4EFE2] font-bold text-[#1E3528]' : ''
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
          {question.table.caption && (
            <span className="mt-2 text-xs font-semibold text-[#5C6352]">{question.table.caption}</span>
          )}
        </div>
      )}

      {/* Trắc nghiệm */}
      {isMultipleChoice && parsedOptions.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5">
          {parsedOptions.map(({ key, label }) => {
            const isSelected = selected === key;
            const isAnswerKey = question.answer === key;

            let optionClasses =
              'border-[#D5C7A9] bg-[#F4EFE2]/75 text-[#1F241D] hover:border-[#4A5D23] hover:bg-[#EAE1CE]/85';
            let badgeClasses = 'border-[#B8AA8E] bg-[#FAF7F0] text-[#3E4537]';

            if (isGraded) {
              if (isAnswerKey) {
                optionClasses = 'border-[#2E5A36] bg-[#E2EFE4] text-[#142E19]';
                badgeClasses = 'border-[#2E5A36] bg-[#2E5A36] text-[#FAF7F0]';
              } else if (isSelected && !isAnswerKey) {
                optionClasses = 'border-[#A61C1C] bg-[#F8E2E2] text-[#5C0E0E]';
                badgeClasses = 'border-[#A61C1C] bg-[#A61C1C] text-[#FAF7F0]';
              } else {
                optionClasses = 'border-[#E2D8C3] bg-[#F4EFE2]/40 text-[#6E7464] opacity-80';
              }
            } else if (isSelected) {
              optionClasses = 'border-[#1E3528] bg-[#EAE1CE] text-[#1E3528]';
              badgeClasses = 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]';
            }

            const disabled = mode === 'exam' && examSubmitted;

            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={() => onSelectOption(question.uid, key, question.answer)}
                className={`group flex w-full items-start gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left text-[15px] transition ${optionClasses} ${
                  disabled ? 'cursor-default' : 'cursor-pointer'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-xs font-extrabold transition ${badgeClasses}`}
                >
                  {key}
                </span>
                <span className="min-w-0 flex-1 overflow-x-auto overflow-y-hidden py-1 leading-relaxed">
                  <MathText text={label} />
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Tự luận */}
      {!isMultipleChoice && (
        <div className="rounded-xl border-2 border-dashed border-[#C8B99B] bg-[#F4EFE2] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#4A5240]">
              Tự trình bày ra giấy rồi đối chiếu với lời giải chi tiết:
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onMarkEssay(question.uid, record?.essayStatus === 'correct' ? null : 'correct')}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                  record?.essayStatus === 'correct'
                    ? 'border-[#2E5A36] bg-[#2E5A36] text-[#FAF7F0]'
                    : 'border-[#C8B99B] bg-[#FAF7F0] text-[#3E4537] hover:border-[#2E5A36]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Đã làm được
              </button>
              <button
                type="button"
                onClick={() => onMarkEssay(question.uid, record?.essayStatus === 'wrong' ? null : 'wrong')}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                  record?.essayStatus === 'wrong'
                    ? 'border-[#A61C1C] bg-[#A61C1C] text-[#FAF7F0]'
                    : 'border-[#C8B99B] bg-[#FAF7F0] text-[#3E4537] hover:border-[#A61C1C]'
                }`}
              >
                <XCircle className="h-3.5 w-3.5" />
                Chưa làm được
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Nút gợi ý & lời giải chi tiết */}
      {(question.hint || question.solution) && (mode === 'practice' || examSubmitted) && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#EAE1CE] pt-3.5">
          {question.hint && (
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                showHint
                  ? 'border-[#4A5D23] bg-[#4A5D23] text-[#FAF7F0]'
                  : 'border-[#C8B99B] bg-[#F4EFE2] text-[#3E4537] hover:border-[#4A5D23]'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" />
              {showHint ? 'Ẩn gợi ý' : 'Xem gợi ý'}
            </button>
          )}

          {question.solution && (
            <button
              type="button"
              onClick={() => setShowSolution((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                showSolution
                  ? 'border-[#1E3528] bg-[#1E3528] text-[#FAF7F0]'
                  : 'border-[#C8B99B] bg-[#F4EFE2] text-[#1E3528] hover:border-[#1E3528]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              {showSolution ? 'Ẩn lời giải chi tiết' : 'Xem lời giải chi tiết'}
              {showSolution ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>
      )}

      {/* Khối gợi ý */}
      {showHint && question.hint && (
        <div className="mt-3 rounded-lg border border-[#C8B99B] border-l-4 border-l-[#4A5D23] bg-[#F4EFE2] p-4 text-sm text-[#1F241D]">
          <div className="font-display mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4A5D23]">
            <Lightbulb className="h-3.5 w-3.5" />
            Gợi ý hướng giải
          </div>
          <MathText text={question.hint} multiline />
        </div>
      )}

      {/* Khối lời giải chi tiết (viền trái đỏ Cộng giống tài liệu mẫu) */}
      {showSolution && question.solution && (mode === 'practice' || examSubmitted) && (
        <div className="mt-3 rounded-lg border border-[#D5C7A9] border-l-4 border-l-[#A61C1C] bg-[#EFE8D5] p-4 text-[14.5px] leading-relaxed text-[#1F241D]">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="font-display text-xs font-bold uppercase tracking-wider text-[#A61C1C]">
              Lời giải chi tiết
            </span>
            {isMultipleChoice && question.answer && (
              <span className="rounded bg-[#1E3528] px-2 py-0.5 text-xs font-bold text-[#FAF7F0]">
                Đáp án: {question.answer}
              </span>
            )}
          </div>
          <MathText text={question.solution} multiline />
        </div>
      )}
    </article>
  );
}

export default memo(QuestionCard);
