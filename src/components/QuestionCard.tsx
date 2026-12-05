import React from 'react';
import { AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import type { Question } from '../types/quiz';
import { getTypeLabel } from '../utils/quizLogic';

interface QuestionCardProps {
  question: Question;
  selected: string[];
  revealed: boolean;
  reciteMode?: boolean;
  onSelectOption: (key: string) => void;
  onSubmitMultiple?: () => void;
  /** 在模拟考中不立即判分，仅高亮已选 */
  examMode?: boolean;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  selected,
  revealed,
  reciteMode = false,
  onSelectOption,
  onSubmitMultiple,
  examMode = false
}) => {
  const showAnswer = reciteMode || revealed;
  const answerSet = new Set(question.answer);
  const selectedSet = new Set(selected);

  const typeBadgeColor =
    question.type === 'single'
      ? 'bg-blue-50 text-blue-600 border-blue-200'
      : question.type === 'multiple'
      ? 'bg-violet-50 text-violet-600 border-violet-200'
      : 'bg-amber-50 text-amber-700 border-amber-200';

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${typeBadgeColor}`}
        >
          {getTypeLabel(question.type)}
        </span>
        <span className="text-xs text-slate-400">
          原{getTypeLabel(question.type)}第 {question.sectionIndex} 题
        </span>
      </div>

      {question.notice && (
        <div className="mb-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
          <span>{question.notice}</span>
        </div>
      )}

      <h2 className="mb-4 text-[17px] leading-relaxed font-medium text-slate-900">
        {question.stem}
      </h2>

      <div className="space-y-2.5">
        {question.options.map((opt) => {
          const isSelected = selectedSet.has(opt.key);
          const isCorrectOption = answerSet.has(opt.key);

          let cardClass = 'border-slate-200 bg-white text-slate-800';
          let badgeClass = 'border-slate-300 bg-slate-50 text-slate-600';
          let icon: React.ReactNode = null;

          if (examMode && !showAnswer) {
            if (isSelected) {
              cardClass = 'border-blue-500 bg-blue-50/70 text-blue-950';
              badgeClass = 'border-blue-600 bg-blue-600 text-white';
            }
          } else if (showAnswer) {
            if (isCorrectOption && (reciteMode || isSelected || !examMode)) {
              cardClass = 'border-emerald-400 bg-emerald-50/70 text-emerald-950';
              badgeClass = 'border-emerald-600 bg-emerald-600 text-white';
              icon = <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />;
            } else if (isSelected && !isCorrectOption) {
              cardClass = 'border-rose-400 bg-rose-50/70 text-rose-950';
              badgeClass = 'border-rose-500 bg-rose-500 text-white';
              icon = <XCircle className="h-5 w-5 shrink-0 text-rose-500" />;
            }
          } else if (isSelected) {
            // 多选题未提交前的选中态
            cardClass = 'border-blue-500 bg-blue-50/70 text-blue-950';
            badgeClass = 'border-blue-600 bg-blue-600 text-white';
          }

          return (
            <button
              key={opt.key}
              type="button"
              disabled={!examMode && showAnswer}
              onClick={() => onSelectOption(opt.key)}
              className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition active:scale-[0.99] ${cardClass}`}
            >
              <span
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-sm font-semibold ${badgeClass}`}
              >
                {opt.key}
              </span>
              <span className="flex-1 text-[15px] leading-relaxed">{opt.text}</span>
              {icon && <span className="mt-0.5">{icon}</span>}
            </button>
          );
        })}
      </div>

      {question.type === 'multiple' && !showAnswer && onSubmitMultiple && (
        <button
          type="button"
          disabled={selected.length === 0}
          onClick={onSubmitMultiple}
          className="mt-4 w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white shadow-sm transition active:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400"
        >
          确认答案（已选 {selected.length > 0 ? selected.slice().sort().join('、') : '无'}）
        </button>
      )}

      {showAnswer && (
        <div className="mt-4 rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <div>
              <span className="text-slate-500">正确答案：</span>
              <span className="font-bold text-emerald-600">
                {question.answer.slice().sort().join('、')}
              </span>
            </div>
            {!reciteMode && selected.length > 0 && (
              <div>
                <span className="text-slate-500">您的选择：</span>
                <span
                  className={`font-semibold ${
                    question.answer.length === selected.length &&
                    question.answer.every((k) => selectedSet.has(k))
                      ? 'text-emerald-600'
                      : 'text-rose-500'
                  }`}
                >
                  {selected.slice().sort().join('、')}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
