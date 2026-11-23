import { useState, useEffect } from 'react';
import {
  Bookmark,
  CheckCircle2,
  XCircle,
  Lightbulb,
  BookOpen,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from 'lucide-react';
import MathText from './MathText';
import { parseOption } from '../utils/examLoader';

export default function QuestionCard({
  question,
  record,
  mode,
  examSubmitted,
  autoShowSolution,
  globalShowSolutions,
  onSelectOption,
  onClearAnswer,
  onMarkEssay,
  onToggleFlag,
}) {
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);

  const isMultipleChoice = question.type === 'trac_nghiem';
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
        ? 'border-emerald-200 ring-1 ring-emerald-100'
        : 'border-rose-200 ring-1 ring-rose-100'
      : isFlagged
      ? 'border-amber-200 ring-1 ring-amber-100'
      : 'border-slate-200/90';

  return (
    <article
      id={`q-${question.uid}`}
      className={`scroll-mt-24 rounded-2xl border bg-white p-5 sm:p-6 shadow-xs transition-all ${cardBorder}`}
    >
      {/* Header gọn gàng: chỉ hiện Câu 1, Câu 2... và trạng thái */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
            Câu {question.number}
          </span>
          {!isMultipleChoice && (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
              Tự luận
            </span>
          )}
          {question.chapter && (
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700">
              {question.chapter}
            </span>
          )}

          {isGraded && selected && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isCorrect ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
              }`}
            >
              {isCorrect ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
              {isCorrect ? 'Chính xác' : `Sai — Đáp án đúng: ${question.answer}`}
            </span>
          )}

          {isGraded && !selected && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              Chưa chọn — Đáp án đúng: {question.answer}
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
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-700"
              title="Làm lại câu này"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Chọn lại</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleFlag(question.uid)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
              isFlagged
                ? 'border-amber-300 bg-amber-50 text-amber-700'
                : 'border-slate-200 bg-white text-slate-500 hover:border-amber-200 hover:text-amber-600'
            }`}
            title="Đánh dấu cần ôn lại"
          >
            <Bookmark className={`h-3.5 w-3.5 ${isFlagged ? 'fill-amber-500 text-amber-500' : ''}`} />
            <span>{isFlagged ? 'Cần ôn lại' : 'Đánh dấu'}</span>
          </button>
        </div>
      </div>

      {/* Nội dung câu hỏi */}
      <div className="mb-4 text-[15.5px] leading-relaxed text-slate-800">
        <MathText text={question.question} multiline />
      </div>

      {/* Hình vẽ minh họa (SVG inline hoặc file ảnh) */}
      {question.svg && (
        <figure className="mb-5 flex flex-col items-center rounded-xl border border-slate-100 bg-slate-50/60 p-4">
          <div
            className="flex max-w-full justify-center overflow-x-auto [&_svg]:h-auto [&_svg]:max-h-64 [&_svg]:max-w-full"
            dangerouslySetInnerHTML={{ __html: question.svg }}
          />
          {question.imageCaption && (
            <figcaption className="mt-2 text-xs font-semibold text-slate-500">
              {question.imageCaption}
            </figcaption>
          )}
        </figure>
      )}

      {question.image && (
        <figure className="mb-5 flex flex-col items-center rounded-xl border border-slate-100 bg-slate-50/60 p-4">
          <img
            src={question.image}
            alt={question.imageCaption || `Hình minh họa Câu ${question.number}`}
            className="max-h-64 w-auto max-w-full object-contain"
            loading="lazy"
          />
          {question.imageCaption && (
            <figcaption className="mt-2 text-xs font-semibold text-slate-500">
              {question.imageCaption}
            </figcaption>
          )}
        </figure>
      )}

      {/* Bảng dữ liệu (hỗ trợ cả { headers, rows } và { rows }) */}
      {question.table && (Array.isArray(question.table.rows) || Array.isArray(question.table.headers)) && (
        <div className="mb-5 flex flex-col items-center">
          <div className="w-full overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full border-collapse text-center text-sm">
              {Array.isArray(question.table.headers) && question.table.headers.length > 0 && (
                <thead>
                  <tr className="bg-slate-100/80 font-semibold text-slate-900">
                    {question.table.headers.map((cell, cellIdx) => (
                      <th
                        key={cellIdx}
                        className={`border border-slate-200 px-3 py-2 whitespace-nowrap ${
                          cellIdx === 0 ? 'bg-slate-50 font-semibold text-slate-900' : ''
                        }`}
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
                        ? 'bg-slate-100/80 font-semibold text-slate-900'
                        : 'bg-white text-slate-700'
                    }
                  >
                    {row.map((cell, cellIdx) => (
                      <td
                        key={cellIdx}
                        className={`border border-slate-200 px-3 py-2 whitespace-nowrap ${
                          cellIdx === 0 ? 'bg-slate-50 font-semibold text-slate-900' : ''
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
            <span className="mt-2 text-xs font-semibold text-slate-500">{question.table.caption}</span>
          )}
        </div>
      )}

      {/* Trắc nghiệm */}
      {isMultipleChoice && Array.isArray(question.options) && (
        <div className="grid grid-cols-1 gap-2.5">
          {question.options.map((optText, idx) => {
            const { key, label } = parseOption(optText, idx);
            const isSelected = selected === key;
            const isAnswerKey = question.answer === key;

            let optionClasses =
              'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-blue-300 hover:bg-blue-50/60';
            let badgeClasses = 'border-slate-300 bg-white text-slate-600';

            if (isGraded) {
              if (isAnswerKey) {
                optionClasses = 'border-emerald-400 bg-emerald-50/90 text-emerald-950';
                badgeClasses = 'border-emerald-600 bg-emerald-600 text-white';
              } else if (isSelected && !isAnswerKey) {
                optionClasses = 'border-rose-400 bg-rose-50/90 text-rose-950';
                badgeClasses = 'border-rose-600 bg-rose-600 text-white';
              } else {
                optionClasses = 'border-slate-200/80 bg-slate-50/40 text-slate-500 opacity-80';
              }
            } else if (isSelected) {
              optionClasses = 'border-blue-500 bg-blue-50 text-blue-950 ring-1 ring-blue-200';
              badgeClasses = 'border-blue-600 bg-blue-600 text-white';
            }

            const disabled = mode === 'exam' && examSubmitted;

            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={() => onSelectOption(question.uid, key, question.answer)}
                className={`group flex w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left text-[15px] transition ${optionClasses} ${
                  disabled ? 'cursor-default' : 'cursor-pointer'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition ${badgeClasses}`}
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
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Tự trình bày ra giấy rồi đối chiếu với lời giải chi tiết:
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onMarkEssay(question.uid, record?.essayStatus === 'correct' ? null : 'correct')}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  record?.essayStatus === 'correct'
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Đã làm được
              </button>
              <button
                type="button"
                onClick={() => onMarkEssay(question.uid, record?.essayStatus === 'wrong' ? null : 'wrong')}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                  record?.essayStatus === 'wrong'
                    ? 'border-rose-400 bg-rose-50 text-rose-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-rose-300'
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
      {(question.hint || question.solution) && (mode === 'practice' || examSubmitted || !isMultipleChoice) && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5">
          {question.hint && (
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                showHint
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:text-amber-700'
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
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                showSolution
                  ? 'border-blue-300 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:text-blue-700'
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
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950">
          <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-700">
            <Lightbulb className="h-3.5 w-3.5" />
            Gợi ý hướng giải
          </div>
          <MathText text={question.hint} multiline />
        </div>
      )}

      {/* Khối lời giải chi tiết */}
      {showSolution && question.solution && (mode === 'practice' || examSubmitted || !isMultipleChoice) && (
        <div className="mt-3 rounded-xl border border-blue-100 border-l-4 border-l-blue-600 bg-slate-50/90 p-4 text-[14.5px] leading-relaxed text-slate-700">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-blue-700">Lời giải chi tiết</span>
            {isMultipleChoice && question.answer && (
              <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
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
