import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Trash2
} from 'lucide-react';
import { AnswerSheetModal, type SheetCellStatus } from '../components/AnswerSheetModal';
import { QuestionCard } from '../components/QuestionCard';
import { type ProgressTrackMode, useQuizStore } from '../store/useQuizStore';
import type { PracticeMode, Question } from '../types/quiz';
import { isAnswerCorrect, shuffleArray } from '../utils/quizLogic';

interface PracticePageProps {
  allQuestions: readonly Question[];
  mode: PracticeMode;
  initialReciteMode?: boolean;
  customQuestions?: readonly Question[];
  customTitle?: string;
  initialStartIndex?: number;
  onBack: () => void;
}

const MODE_TITLES: Record<PracticeMode, string> = {
  sequential: '顺序刷题',
  random: '随机刷题',
  single: '单选题专项',
  multiple: '多选题专项',
  judge: '判断题专项',
  mistakes: '错题重练',
  favorites: '我的收藏'
};

function isTrackableMode(mode: PracticeMode): mode is ProgressTrackMode {
  return mode === 'sequential' || mode === 'single' || mode === 'multiple' || mode === 'judge';
}

export const PracticePage: React.FC<PracticePageProps> = ({
  allQuestions,
  mode,
  initialReciteMode = false,
  customQuestions,
  customTitle,
  initialStartIndex,
  onBack
}) => {
  const { state, recordAnswer, toggleFavorite, removeMistake, setLastIndex } = useQuizStore();

  // 会话初始化题目列表，避免错题答对自动移出时列表索引跳变
  const [sessionQuestions] = useState<readonly Question[]>(() => {
    if (customQuestions) return customQuestions;
    switch (mode) {
      case 'sequential':
        return allQuestions;
      case 'random':
        return shuffleArray(allQuestions);
      case 'single':
        return allQuestions.filter((q) => q.type === 'single');
      case 'multiple':
        return allQuestions.filter((q) => q.type === 'multiple');
      case 'judge':
        return allQuestions.filter((q) => q.type === 'judge');
      case 'mistakes':
        return allQuestions.filter((q) => Boolean(state.mistakes[q.id]));
      case 'favorites': {
        const favSet = new Set(state.favorites);
        return allQuestions.filter((q) => favSet.has(q.id));
      }
    }
  });

  const [currentIndex, setCurrentIndex] = useState<number>(() => {
    if (sessionQuestions.length === 0) return 0;
    if (typeof initialStartIndex === 'number') {
      return Math.min(Math.max(0, initialStartIndex), sessionQuestions.length - 1);
    }
    if (isTrackableMode(mode) && !customQuestions) {
      const saved = state.lastIndex[mode] ?? 0;
      return Math.min(Math.max(0, saved), sessionQuestions.length - 1);
    }
    return 0;
  });

  const [reciteMode, setReciteMode] = useState<boolean>(initialReciteMode);
  const [sheetOpen, setSheetOpen] = useState<boolean>(false);
  const [sessionAnswers, setSessionAnswers] = useState<
    Record<number, { selected: string[]; submitted: boolean }>
  >({});

  // 记录顺序及专项断点位置
  useEffect(() => {
    if (isTrackableMode(mode) && !customQuestions && sessionQuestions.length > 0) {
      setLastIndex(mode, currentIndex);
    }
  }, [mode, customQuestions, currentIndex, sessionQuestions.length, setLastIndex]);

  // 键盘左右翻题支持
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        setCurrentIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'ArrowRight') {
        setCurrentIndex((prev) => Math.min(sessionQuestions.length - 1, prev + 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sessionQuestions.length]);

  const currentQuestion = sessionQuestions[currentIndex];
  const favSet = useMemo(() => new Set(state.favorites), [state.favorites]);

  if (!currentQuestion) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f5f7fa]">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-3 py-3 safe-pt">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1 rounded-lg px-2 py-1 text-slate-700 active:bg-slate-100"
          >
            <ChevronLeft className="h-5 w-5" />
            <span className="text-sm font-medium">返回</span>
          </button>
          <span className="text-base font-semibold text-slate-900">
            {customTitle || MODE_TITLES[mode]}
          </span>
          <div className="w-14" />
        </header>
        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
          <p className="text-sm text-slate-500">当前列表暂无题目</p>
          <button
            type="button"
            onClick={onBack}
            className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white"
          >
            返回上一页
          </button>
        </div>
      </div>
    );
  }

  const currentState = sessionAnswers[currentQuestion.id] ?? { selected: [], submitted: false };
  const isFav = favSet.has(currentQuestion.id);
  const isMistakeMode = mode === 'mistakes';
  const stillInMistakes = Boolean(state.mistakes[currentQuestion.id]);
  const historicalRecord = state.records[currentQuestion.id];

  const handleSelectOption = (key: string) => {
    if (reciteMode || currentState.submitted) return;

    if (currentQuestion.type === 'multiple') {
      const exists = currentState.selected.includes(key);
      const nextSelected = exists
        ? currentState.selected.filter((k) => k !== key)
        : [...currentState.selected, key];
      setSessionAnswers((prev) => ({
        ...prev,
        [currentQuestion.id]: { selected: nextSelected, submitted: false }
      }));
    } else {
      const nextSelected = [key];
      setSessionAnswers((prev) => ({
        ...prev,
        [currentQuestion.id]: { selected: nextSelected, submitted: true }
      }));
      recordAnswer(currentQuestion, nextSelected, { isMistakeReview: isMistakeMode });
    }
  };

  const handleSubmitMultiple = () => {
    if (currentState.selected.length === 0 || currentState.submitted) return;
    setSessionAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: { selected: currentState.selected, submitted: true }
    }));
    recordAnswer(currentQuestion, currentState.selected, { isMistakeReview: isMistakeMode });
  };

  const getSheetStatus = (q: Question): SheetCellStatus => {
    const sess = sessionAnswers[q.id];
    if (sess?.submitted) {
      return isAnswerCorrect(q, sess.selected) ? 'correct' : 'wrong';
    }
    if (!isMistakeMode && mode !== 'random') {
      const rec = state.records[q.id];
      if (rec) return rec.isCorrect ? 'correct' : 'wrong';
    }
    return 'unanswered';
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f7fa]">
      {/* 顶部导航与答题/背题切换 */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-3 py-2.5 safe-pt">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-0.5 rounded-lg px-2 py-1.5 text-slate-700 active:bg-slate-100"
        >
          <ChevronLeft className="h-5 w-5" />
          <span className="text-sm font-medium">返回</span>
        </button>

        <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setReciteMode(false)}
            className={`rounded-md px-3.5 py-1.5 transition ${
              !reciteMode ? 'bg-white text-blue-600 shadow-xs font-semibold' : 'text-slate-600'
            }`}
          >
            答题
          </button>
          <button
            type="button"
            onClick={() => setReciteMode(true)}
            className={`rounded-md px-3.5 py-1.5 transition ${
              reciteMode ? 'bg-white text-blue-600 shadow-xs font-semibold' : 'text-slate-600'
            }`}
          >
            背题
          </button>
        </div>

        <div className="min-w-[70px] text-right text-xs font-medium text-slate-500">
          {currentIndex + 1} / {sessionQuestions.length}
        </div>
      </header>

      {/* 副标题进度条 */}
      <div className="bg-white/80 px-4 py-1.5 text-xs text-slate-500 border-b border-slate-100">
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <span>{customTitle || MODE_TITLES[mode]}</span>
          {historicalRecord && !currentState.submitted && (
            <span className={historicalRecord.isCorrect ? 'text-emerald-600' : 'text-rose-500'}>
              历史记录：{historicalRecord.isCorrect ? '上次答对' : '上次答错'}
            </span>
          )}
        </div>
      </div>

      {/* 主题目区 */}
      <main className="mx-auto w-full max-w-lg flex-1 px-4 pt-4 pb-24">
        <QuestionCard
          question={currentQuestion}
          selected={currentState.selected}
          revealed={currentState.submitted}
          reciteMode={reciteMode}
          onSelectOption={handleSelectOption}
          onSubmitMultiple={handleSubmitMultiple}
        />

        {isMistakeMode && currentState.submitted && isAnswerCorrect(currentQuestion, currentState.selected) && !stillInMistakes && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-700">
            已答对！该题已从错题本中自动移出。
          </div>
        )}
      </main>

      {/* 底部操作栏 */}
      <footer className="fixed right-0 bottom-0 left-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur-sm safe-pb">
        <div className="mx-auto flex max-w-lg items-center justify-between px-3 py-2.5">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 active:bg-slate-100 disabled:text-slate-300"
          >
            <ChevronLeft className="h-4 w-4" />
            上一题
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleFavorite(currentQuestion.id)}
              className={`flex flex-col items-center rounded-xl px-3 py-1 text-[11px] transition active:bg-slate-100 ${
                isFav ? 'text-amber-500 font-semibold' : 'text-slate-500'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isFav ? 'fill-amber-400' : ''}`} />
              <span className="mt-0.5">{isFav ? '已收藏' : '收藏'}</span>
            </button>

            {isMistakeMode && stillInMistakes && (
              <button
                type="button"
                onClick={() => removeMistake(currentQuestion.id)}
                className="flex flex-col items-center rounded-xl px-3 py-1 text-[11px] text-rose-500 transition active:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
                <span className="mt-0.5">移出</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="flex flex-col items-center rounded-xl px-3 py-1 text-[11px] text-slate-600 transition active:bg-slate-100"
            >
              <LayoutGrid className="h-4 w-4" />
              <span className="mt-0.5">答题卡</span>
            </button>
          </div>

          <button
            type="button"
            disabled={currentIndex >= sessionQuestions.length - 1}
            onClick={() =>
              setCurrentIndex((i) => Math.min(sessionQuestions.length - 1, i + 1))
            }
            className="flex items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs active:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400"
          >
            下一题
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </footer>

      <AnswerSheetModal
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        questions={sessionQuestions}
        currentIndex={currentIndex}
        onSelectIndex={setCurrentIndex}
        getStatus={getSheetStatus}
        title={`${customTitle || MODE_TITLES[mode]} · 答题卡`}
      />
    </div>
  );
};
