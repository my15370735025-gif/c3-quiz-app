import React from 'react';
import { X } from 'lucide-react';
import type { Question } from '../types/quiz';

export type SheetCellStatus = 'unanswered' | 'correct' | 'wrong' | 'answered';

interface AnswerSheetModalProps {
  open: boolean;
  onClose: () => void;
  questions: readonly Question[];
  currentIndex: number;
  onSelectIndex: (index: number) => void;
  getStatus: (question: Question) => SheetCellStatus;
  title?: string;
}

export const AnswerSheetModal: React.FC<AnswerSheetModalProps> = ({
  open,
  onClose,
  questions,
  currentIndex,
  onSelectIndex,
  getStatus,
  title = '答题卡'
}) => {
  if (!open) return null;

  let correctCount = 0;
  let wrongCount = 0;
  let answeredCount = 0;

  const statuses = questions.map((q) => {
    const s = getStatus(q);
    if (s === 'correct') correctCount += 1;
    else if (s === 'wrong') wrongCount += 1;
    else if (s === 'answered') answeredCount += 1;
    return s;
  });

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/45" onClick={onClose}>
      <div
        className="flex max-h-[82vh] flex-col rounded-t-2xl bg-white shadow-xl safe-pb"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
          <div>
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              共 {questions.length} 题
              {correctCount > 0 || wrongCount > 0 ? (
                <>
                  {' '}
                  · <span className="text-emerald-600">对 {correctCount}</span> ·{' '}
                  <span className="text-rose-500">错 {wrongCount}</span>
                </>
              ) : answeredCount > 0 ? (
                <> · 已答 {answeredCount} 题</>
              ) : null}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 active:bg-slate-100"
            aria-label="关闭答题卡"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-4 border-b border-slate-100 px-4 py-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600" /> 当前
          </span>
          {answeredCount > 0 && correctCount === 0 && wrongCount === 0 ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-100 border border-blue-400" /> 已答
            </span>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> 答对
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" /> 答错
              </span>
            </>
          )}
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-200" /> 未做
          </span>
        </div>

        <div className="overflow-y-auto p-4">
          <div className="grid grid-cols-6 gap-2.5 sm:grid-cols-8">
            {questions.map((q, idx) => {
              const status = statuses[idx];
              const isCurrent = idx === currentIndex;

              let style = 'bg-slate-100 text-slate-600 border-transparent';
              if (status === 'correct') {
                style = 'bg-emerald-50 text-emerald-700 border-emerald-200';
              } else if (status === 'wrong') {
                style = 'bg-rose-50 text-rose-600 border-rose-200';
              } else if (status === 'answered') {
                style = 'bg-blue-50 text-blue-700 border-blue-200';
              }

              if (isCurrent) {
                style = 'bg-blue-600 text-white border-blue-600 font-semibold shadow-sm';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    onSelectIndex(idx);
                    onClose();
                  }}
                  className={`flex h-10 items-center justify-center rounded-lg border text-sm transition active:scale-95 ${style}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
