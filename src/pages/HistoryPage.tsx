import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Trophy,
  XCircle
} from 'lucide-react';
import { useQuizStore } from '../store/useQuizStore';
import type { ExamHistoryItem, Question } from '../types/quiz';
import { formatDuration, getTypeLabel } from '../utils/quizLogic';

interface HistoryPageProps {
  allQuestions: readonly Question[];
  onBack: () => void;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({ allQuestions, onBack }) => {
  const { state, clearExamHistory } = useQuizStore();
  const [selectedExam, setSelectedExam] = useState<ExamHistoryItem | null>(null);
  const [onlyWrong, setOnlyWrong] = useState(true);

  const questionsMap = useMemo(() => {
    const map = new Map<number, Question>();
    for (const q of allQuestions) map.set(q.id, q);
    return map;
  }, [allQuestions]);

  const overview = useMemo(() => {
    const list = state.examHistory;
    if (list.length === 0) {
      return { count: 0, best: 0, avg: 0, passCount: 0 };
    }
    const best = Math.max(...list.map((i) => i.score));
    const avg = Math.round(list.reduce((sum, i) => sum + i.score, 0) / list.length);
    const passCount = list.filter((i) => i.passed).length;
    return { count: list.length, best, avg, passCount };
  }, [state.examHistory]);

  const handleClear = () => {
    if (window.confirm('确定要清空所有模拟考试成绩记录吗？')) {
      clearExamHistory();
    }
  };

  // 查看单次考试详情
  if (selectedExam) {
    const displayed = onlyWrong
      ? selectedExam.answers.filter((a) => !a.isCorrect)
      : selectedExam.answers;

    return (
      <div className="min-h-screen bg-[#f5f7fa] pb-10 safe-pb">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-3 py-3 safe-pt">
          <button
            type="button"
            onClick={() => setSelectedExam(null)}
            className="flex items-center gap-0.5 rounded-lg px-2 py-1 text-slate-700 active:bg-slate-100"
          >
            <ChevronLeft className="h-5 w-5" />
            <span className="text-sm font-medium">记录列表</span>
          </button>
          <span className="text-base font-semibold text-slate-900">
            试卷回顾 ({selectedExam.score}分)
          </span>
          <div className="w-16" />
        </header>

        <main className="mx-auto max-w-lg space-y-3 p-4">
          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-400">
                  {new Date(selectedExam.createdAt).toLocaleString('zh-CN')}
                </div>
                <div className="mt-1 text-2xl font-extrabold text-slate-900">
                  {selectedExam.score} 分
                  <span
                    className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
                      selectedExam.passed
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'bg-rose-50 text-rose-500'
                    }`}
                  >
                    {selectedExam.passed ? '已及格' : '未及格'}
                  </span>
                </div>
              </div>
              <div className="text-right text-xs text-slate-500">
                <div>对 {selectedExam.correctCount} / {selectedExam.totalQuestions}</div>
                <div className="mt-1">用时 {formatDuration(selectedExam.durationSeconds)}</div>
              </div>
            </div>
          </div>

          <div className="flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-100 text-xs font-medium">
            <button
              type="button"
              onClick={() => setOnlyWrong(true)}
              className={`flex-1 rounded-lg py-2 ${
                onlyWrong ? 'bg-rose-500 text-white' : 'text-slate-600'
              }`}
            >
              错题/未答 ({selectedExam.answers.filter((a) => !a.isCorrect).length})
            </button>
            <button
              type="button"
              onClick={() => setOnlyWrong(false)}
              className={`flex-1 rounded-lg py-2 ${
                !onlyWrong ? 'bg-blue-600 text-white' : 'text-slate-600'
              }`}
            >
              全部题目 ({selectedExam.totalQuestions})
            </button>
          </div>

          {displayed.length === 0 ? (
            <div className="rounded-2xl bg-white p-8 text-center text-sm text-emerald-600 shadow-sm">
              该场考试无错题，全部答对！
            </div>
          ) : (
            <div className="space-y-2.5">
              {displayed.map((ans) => {
                const q = questionsMap.get(ans.questionId);
                if (!q) return null;
                return (
                  <div
                    key={q.id}
                    className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100 text-sm"
                  >
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-500">
                        {getTypeLabel(q.type)} · 原第 {q.sectionIndex} 题
                      </span>
                      {ans.isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5" /> 正确
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-500 font-medium">
                          <XCircle className="h-3.5 w-3.5" />{' '}
                          {ans.selected.length > 0 ? '答错' : '未答'}
                        </span>
                      )}
                    </div>
                    <p className="font-medium text-slate-900">{q.stem}</p>
                    <div className="mt-2 space-y-1 text-xs text-slate-600">
                      {q.options.map((o) => (
                        <div key={o.key}>
                          {o.key}. {o.text}
                        </div>
                      ))}
                    </div>
                    <div className="mt-2.5 flex gap-4 border-t border-slate-100 pt-2 text-xs">
                      <span>
                        标准答案：<strong className="text-emerald-600">{ans.correct.join('、')}</strong>
                      </span>
                      <span>
                        您的选择：
                        <strong className={ans.isCorrect ? 'text-emerald-600' : 'text-rose-500'}>
                          {ans.selected.length > 0 ? ans.selected.join('、') : '未答'}
                        </strong>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </main>
      </div>
    );
  }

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
        <span className="text-base font-semibold text-slate-900">成绩记录</span>
        {state.examHistory.length > 0 ? (
          <button
            type="button"
            onClick={handleClear}
            className="rounded-lg px-2 py-1 text-xs font-medium text-rose-500 active:bg-rose-50"
          >
            清空
          </button>
        ) : (
          <div className="w-10" />
        )}
      </header>

      <main className="mx-auto max-w-lg space-y-4 p-4">
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
          <div className="grid grid-cols-4 divide-x divide-slate-100 text-center">
            <div>
              <div className="text-lg font-bold text-slate-900">{overview.count}</div>
              <div className="mt-0.5 text-[11px] text-slate-500">模拟次数</div>
            </div>
            <div>
              <div className="text-lg font-bold text-blue-600">{overview.best}</div>
              <div className="mt-0.5 text-[11px] text-slate-500">最高分</div>
            </div>
            <div>
              <div className="text-lg font-bold text-slate-700">{overview.avg}</div>
              <div className="mt-0.5 text-[11px] text-slate-500">平均分</div>
            </div>
            <div>
              <div className="text-lg font-bold text-emerald-600">{overview.passCount}</div>
              <div className="mt-0.5 text-[11px] text-slate-500">及格次数</div>
            </div>
          </div>
        </div>

        {state.examHistory.length === 0 ? (
          <div className="rounded-2xl bg-white px-4 py-12 text-center shadow-sm ring-1 ring-slate-100">
            <Trophy className="mx-auto h-10 w-10 text-slate-300" />
            <p className="mt-3 text-sm font-medium text-slate-600">还没有模拟考试成绩记录</p>
            <p className="mt-1 text-xs text-slate-400">完成一次模拟考试后，成绩与错题回顾会保存在这里</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {state.examHistory.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedExam(item)}
                className="flex w-full items-center justify-between rounded-2xl bg-white p-4 text-left shadow-sm ring-1 ring-slate-100 transition active:scale-[0.99]"
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl text-base font-extrabold ${
                      item.passed
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'bg-rose-50 text-rose-500'
                    }`}
                  >
                    {item.score}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {item.mode === 'standard' ? '标准模拟 (100题)' : '快速测验 (50题)'}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          item.passed
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-600'
                        }`}
                      >
                        {item.passed ? '及格' : '未及格'}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-3 text-xs text-slate-400">
                      <span>{new Date(item.createdAt).toLocaleString('zh-CN')}</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Clock className="h-3 w-3" />
                        {formatDuration(item.durationSeconds)}
                      </span>
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
