import React, { useMemo, useState } from 'react';
import { ChevronLeft, Play, Shuffle, Trash2 } from 'lucide-react';
import { useQuizStore } from '../store/useQuizStore';
import type { Question, QuestionType } from '../types/quiz';
import { getTypeLabel, shuffleArray } from '../utils/quizLogic';

interface MistakesPageProps {
  allQuestions: readonly Question[];
  onBack: () => void;
  onStartReview: (questions: Question[], startIndex?: number, title?: string) => void;
}

export const MistakesPage: React.FC<MistakesPageProps> = ({
  allQuestions,
  onBack,
  onStartReview
}) => {
  const { state, removeMistake, clearMistakes, setAutoRemoveMistake } = useQuizStore();
  const [filterType, setFilterType] = useState<'all' | QuestionType>('all');

  const mistakeQuestions = useMemo(() => {
    const list = allQuestions.filter((q) => Boolean(state.mistakes[q.id]));
    if (filterType === 'all') return list;
    return list.filter((q) => q.type === filterType);
  }, [allQuestions, state.mistakes, filterType]);

  const counts = useMemo(() => {
    const c = { all: 0, single: 0, multiple: 0, judge: 0 };
    for (const q of allQuestions) {
      if (state.mistakes[q.id]) {
        c.all += 1;
        c[q.type] += 1;
      }
    }
    return c;
  }, [allQuestions, state.mistakes]);

  const handleClearAll = () => {
    if (window.confirm('确定要清空全部错题记录吗？')) {
      clearMistakes();
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7fa] pb-10 safe-pb">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-3 py-3 safe-pt">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-0.5 rounded-lg px-2 py-1 text-slate-700 active:bg-slate-100"
        >
          <ChevronLeft className="h-5 w-5" />
          <span className="text-sm font-medium">返回</span>
        </button>
        <span className="text-base font-semibold text-slate-900">错题本 ({counts.all})</span>
        {counts.all > 0 ? (
          <button
            type="button"
            onClick={handleClearAll}
            className="rounded-lg px-2 py-1 text-xs font-medium text-rose-500 active:bg-rose-50"
          >
            清空
          </button>
        ) : (
          <div className="w-10" />
        )}
      </header>

      <main className="mx-auto max-w-lg space-y-3 p-4">
        {/* 设置卡片：答对自动移出 */}
        <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-100">
          <div>
            <div className="text-sm font-semibold text-slate-800">答对自动移出错题本</div>
            <div className="text-xs text-slate-400">错题重练时答对后自动清除</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={state.autoRemoveMistake}
            onClick={() => setAutoRemoveMistake(!state.autoRemoveMistake)}
            className={`relative h-6 w-11 rounded-full transition-colors ${
              state.autoRemoveMistake ? 'bg-blue-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow transition-transform ${
                state.autoRemoveMistake ? 'translate-x-5.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {/* 题型筛选 */}
        <div className="grid grid-cols-4 gap-2 rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-slate-100 text-xs font-medium">
          {(
            [
              { key: 'all', label: `全部(${counts.all})` },
              { key: 'single', label: `单选(${counts.single})` },
              { key: 'multiple', label: `多选(${counts.multiple})` },
              { key: 'judge', label: `判断(${counts.judge})` }
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterType(tab.key)}
              className={`rounded-lg py-2 transition ${
                filterType === tab.key
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 active:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 练习按钮 */}
        {mistakeQuestions.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() =>
                onStartReview([...mistakeQuestions], 0, `错题重练 (${mistakeQuestions.length}题)`)
              }
              className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white shadow-sm active:bg-blue-700"
            >
              <Play className="h-4 w-4 fill-white" />
              顺序重练
            </button>
            <button
              type="button"
              onClick={() =>
                onStartReview(
                  shuffleArray(mistakeQuestions),
                  0,
                  `随机错题 (${mistakeQuestions.length}题)`
                )
              }
              className="flex items-center justify-center gap-1.5 rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white shadow-sm active:bg-violet-700"
            >
              <Shuffle className="h-4 w-4" />
              随机重练
            </button>
          </div>
        )}

        {/* 错题列表 */}
        {mistakeQuestions.length === 0 ? (
          <div className="rounded-2xl bg-white px-4 py-12 text-center shadow-sm ring-1 ring-slate-100">
            <p className="text-sm font-medium text-slate-600">暂无错题</p>
            <p className="mt-1 text-xs text-slate-400">继续保持！答错的题目会自动收集到这里</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {mistakeQuestions.map((q, idx) => {
              const entry = state.mistakes[q.id];
              return (
                <div
                  key={q.id}
                  className="flex items-start gap-3 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-100"
                >
                  <button
                    type="button"
                    onClick={() =>
                      onStartReview(
                        [...mistakeQuestions],
                        idx,
                        `错题重练 (${mistakeQuestions.length}题)`
                      )
                    }
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="mb-1 flex items-center gap-2 text-xs">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">
                        {getTypeLabel(q.type)}
                      </span>
                      <span className="text-slate-400">原第 {q.sectionIndex} 题</span>
                      <span className="font-medium text-rose-500">
                        错 {entry?.wrongCount ?? 1} 次
                      </span>
                    </div>
                    <p className="line-clamp-2 text-sm font-medium text-slate-800">{q.stem}</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => removeMistake(q.id)}
                    className="rounded-lg p-2 text-slate-400 active:bg-rose-50 active:text-rose-500"
                    aria-label="移出错题本"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
