import React, { useMemo } from 'react';
import {
  Award,
  BookOpen,
  Bookmark,
  CheckCircle2,
  ClipboardList,
  Eye,
  Play,
  RotateCcw,
  Shuffle,
  Trash2
} from 'lucide-react';
import { useQuizStore } from '../store/useQuizStore';
import type { PracticeMode, Question, QuestionType } from '../types/quiz';

interface HomePageProps {
  questions: readonly Question[];
  onStartPractice: (mode: PracticeMode, reciteDefault?: boolean) => void;
  onStartMockExam: () => void;
  onOpenMistakes: () => void;
  onOpenHistory: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  questions,
  onStartPractice,
  onStartMockExam,
  onOpenMistakes,
  onOpenHistory
}) => {
  const { state, resetPracticeProgress } = useQuizStore();

  const stats = useMemo(() => {
    const total = questions.length;
    const byTypeCount: Record<QuestionType, number> = { single: 0, multiple: 0, judge: 0 };
    const byTypeDone: Record<QuestionType, number> = { single: 0, multiple: 0, judge: 0 };

    let doneTotal = 0;
    let correctTotal = 0;

    for (const q of questions) {
      byTypeCount[q.type] += 1;
      const rec = state.records[q.id];
      if (rec) {
        doneTotal += 1;
        byTypeDone[q.type] += 1;
        if (rec.isCorrect) correctTotal += 1;
      }
    }

    const accuracy = doneTotal > 0 ? Math.round((correctTotal / doneTotal) * 100) : 0;
    const mistakeCount = Object.keys(state.mistakes).length;
    const favCount = state.favorites.length;
    const bestScore =
      state.examHistory.length > 0
        ? Math.max(...state.examHistory.map((item) => item.score))
        : null;
    const latestExam = state.examHistory[0] ?? null;

    return {
      total,
      doneTotal,
      accuracy,
      mistakeCount,
      favCount,
      bestScore,
      latestExam,
      byTypeCount,
      byTypeDone
    };
  }, [questions, state.records, state.mistakes, state.favorites, state.examHistory]);

  const seqResumeNum = Math.min(state.lastIndex.sequential + 1, stats.total);

  const handleReset = () => {
    if (window.confirm('确定要清空顺序与专项的做题进度吗？（错题本、收藏夹与模拟成绩会保留）')) {
      resetPracticeProgress();
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7fa] pb-10 safe-pb">
      {/* 顶部蓝色驾考宝典风格 Header */}
      <div className="bg-gradient-to-br from-[#1677ff] to-[#0958d9] px-4 pt-5 pb-16 text-white safe-pt">
        <div className="mx-auto max-w-lg">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-tight">C3 刷题宝典</h1>
              <p className="mt-0.5 text-xs text-blue-100">广东省安管人员考试题库 · 全 {stats.total} 题</p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm active:bg-white/25"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重置进度
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto -mt-12 max-w-lg space-y-4 px-4">
        {/* 进度与数据总览卡 */}
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
          <div className="grid grid-cols-4 divide-x divide-slate-100 text-center">
            <div>
              <div className="text-lg font-bold text-slate-900">{stats.doneTotal}</div>
              <div className="mt-0.5 text-[11px] text-slate-500">已做 / {stats.total}</div>
            </div>
            <div>
              <div className="text-lg font-bold text-emerald-600">{stats.accuracy}%</div>
              <div className="mt-0.5 text-[11px] text-slate-500">正确率</div>
            </div>
            <button type="button" onClick={onOpenMistakes} className="focus:outline-none">
              <div className="text-lg font-bold text-rose-500">{stats.mistakeCount}</div>
              <div className="mt-0.5 text-[11px] text-slate-500">错题本</div>
            </button>
            <button type="button" onClick={onOpenHistory} className="focus:outline-none">
              <div className="text-lg font-bold text-blue-600">
                {stats.bestScore !== null ? `${stats.bestScore}分` : '--'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">最高模拟</div>
            </button>
          </div>

          <div className="mt-3.5">
            <div className="mb-1 flex justify-between text-xs text-slate-500">
              <span>总刷题进度</span>
              <span>{stats.total > 0 ? Math.round((stats.doneTotal / stats.total) * 100) : 0}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{
                  width: `${stats.total > 0 ? (stats.doneTotal / stats.total) * 100 : 0}%`
                }}
              />
            </div>
          </div>
        </div>

        {/* 核心主功能：顺序刷题 + 模拟考试 */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onStartPractice('sequential', false)}
            className="flex flex-col items-start justify-between rounded-2xl bg-gradient-to-br from-[#1677ff] to-[#2f54eb] p-4 text-left text-white shadow-md shadow-blue-500/20 transition active:scale-[0.98]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
              <Play className="h-5 w-5 fill-white" />
            </div>
            <div className="mt-4">
              <div className="text-base font-bold">顺序刷题</div>
              <div className="mt-0.5 text-xs text-blue-100">
                {state.lastIndex.sequential > 0 ? `继续第 ${seqResumeNum} 题` : `共 ${stats.total} 题`}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onStartMockExam}
            className="flex flex-col items-start justify-between rounded-2xl bg-gradient-to-br from-[#10b981] to-[#059669] p-4 text-left text-white shadow-md shadow-emerald-500/20 transition active:scale-[0.98]"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
              <Award className="h-5 w-5" />
            </div>
            <div className="mt-4">
              <div className="text-base font-bold">模拟考试</div>
              <div className="mt-0.5 text-xs text-emerald-100">
                {stats.latestExam ? `上次 ${stats.latestExam.score} 分` : '全真组卷 · 60分及格'}
              </div>
            </div>
          </button>
        </div>

        {/* 快捷模式网格 */}
        <div className="grid grid-cols-4 gap-2.5 rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-slate-100">
          <button
            type="button"
            onClick={() => onStartPractice('random', false)}
            className="flex flex-col items-center rounded-xl py-2.5 transition active:bg-slate-50"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <Shuffle className="h-5 w-5" />
            </span>
            <span className="mt-1.5 text-xs font-medium text-slate-700">随机刷题</span>
          </button>

          <button
            type="button"
            onClick={() => onStartPractice('sequential', true)}
            className="flex flex-col items-center rounded-xl py-2.5 transition active:bg-slate-50"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Eye className="h-5 w-5" />
            </span>
            <span className="mt-1.5 text-xs font-medium text-slate-700">背题模式</span>
          </button>

          <button
            type="button"
            onClick={onOpenMistakes}
            className="relative flex flex-col items-center rounded-xl py-2.5 transition active:bg-slate-50"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
              <Trash2 className="h-5 w-5" />
            </span>
            {stats.mistakeCount > 0 && (
              <span className="absolute top-1.5 right-3 rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] leading-none font-bold text-white">
                {stats.mistakeCount > 99 ? '99+' : stats.mistakeCount}
              </span>
            )}
            <span className="mt-1.5 text-xs font-medium text-slate-700">错题本</span>
          </button>

          <button
            type="button"
            onClick={onOpenHistory}
            className="flex flex-col items-center rounded-xl py-2.5 transition active:bg-slate-50"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
              <ClipboardList className="h-5 w-5" />
            </span>
            <span className="mt-1.5 text-xs font-medium text-slate-700">成绩记录</span>
          </button>
        </div>

        {/* 题型专项练习 */}
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">题型专项练习</h2>
            <button
              type="button"
              onClick={() => onStartPractice('favorites', false)}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 active:opacity-75"
            >
              <Bookmark className="h-3.5 w-3.5" />
              收藏夹 ({stats.favCount})
            </button>
          </div>

          <div className="space-y-2.5">
            {(
              [
                {
                  mode: 'single' as const,
                  title: '单选题专项',
                  desc: '每题 4 个备选答案',
                  color: 'text-blue-600 bg-blue-50',
                  bar: 'bg-blue-500',
                  done: stats.byTypeDone.single,
                  total: stats.byTypeCount.single
                },
                {
                  mode: 'multiple' as const,
                  title: '多选题专项',
                  desc: '多选需全部选对得分',
                  color: 'text-violet-600 bg-violet-50',
                  bar: 'bg-violet-500',
                  done: stats.byTypeDone.multiple,
                  total: stats.byTypeCount.multiple
                },
                {
                  mode: 'judge' as const,
                  title: '判断题专项',
                  desc: '快速判断正误',
                  color: 'text-amber-600 bg-amber-50',
                  bar: 'bg-amber-500',
                  done: stats.byTypeDone.judge,
                  total: stats.byTypeCount.judge
                }
              ] as const
            ).map((sec) => {
              const pct = sec.total > 0 ? Math.round((sec.done / sec.total) * 100) : 0;
              return (
                <button
                  key={sec.mode}
                  type="button"
                  onClick={() => onStartPractice(sec.mode, false)}
                  className="flex w-full items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3 text-left transition active:scale-[0.99] active:bg-slate-100"
                >
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${sec.color}`}>
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-800">{sec.title}</span>
                      <span className="text-xs font-medium text-slate-500">
                        {sec.done} / {sec.total}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                        <div className={`h-full rounded-full ${sec.bar}`} style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-8 text-right text-[11px] text-slate-400">{pct}%</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 底部说明 */}
        <div className="flex items-center justify-center gap-1.5 pt-1 text-xs text-slate-400">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
          <span>全部题库与练习记录均已离线保存在本地</span>
        </div>
      </div>
    </div>
  );
};
