import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  LayoutGrid,
  Send,
  XCircle
} from 'lucide-react';
import { AnswerSheetModal, type SheetCellStatus } from '../components/AnswerSheetModal';
import { QuestionCard } from '../components/QuestionCard';
import { useQuizStore } from '../store/useQuizStore';
import type { ExamHistoryItem, Question } from '../types/quiz';
import {
  MOCK_EXAM_CONFIGS,
  calculateExamScore,
  formatDuration,
  generateMockExam,
  getTypeLabel
} from '../utils/quizLogic';

interface MockExamPageProps {
  allQuestions: readonly Question[];
  onBack: () => void;
}

type ExamStage = 'intro' | 'testing' | 'result';

export const MockExamPage: React.FC<MockExamPageProps> = ({ allQuestions, onBack }) => {
  const { addExamHistory } = useQuizStore();

  const [stage, setStage] = useState<ExamStage>('intro');
  const [examMode, setExamMode] = useState<'standard' | 'quick'>('standard');
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, string[]>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [resultRecord, setResultRecord] = useState<ExamHistoryItem | null>(null);
  const [onlyShowWrong, setOnlyShowWrong] = useState(true);

  const submittedRef = useRef(false);
  const totalDurationSecondsRef = useRef(0);

  const startExam = (selectedMode: 'standard' | 'quick') => {
    const config = MOCK_EXAM_CONFIGS[selectedMode];
    const generated = generateMockExam(allQuestions, selectedMode);
    const totalSec = config.durationMinutes * 60;

    submittedRef.current = false;
    totalDurationSecondsRef.current = totalSec;

    setExamMode(selectedMode);
    setExamQuestions(generated);
    setCurrentIndex(0);
    setUserAnswers({});
    setSecondsLeft(totalSec);
    setResultRecord(null);
    setStage('testing');
  };

  const finishExam = useCallback(() => {
    if (submittedRef.current) return;
    submittedRef.current = true;

    const summary = calculateExamScore(
      examQuestions,
      userAnswers,
      MOCK_EXAM_CONFIGS[examMode].passScore
    );
    const elapsed = Math.max(1, totalDurationSecondsRef.current - secondsLeft);
    const item: ExamHistoryItem = {
      id: `exam_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      createdAt: Date.now(),
      mode: examMode,
      totalQuestions: summary.totalQuestions,
      answeredCount: summary.answeredCount,
      correctCount: summary.correctCount,
      wrongCount: summary.wrongCount,
      score: summary.score,
      passed: summary.passed,
      durationSeconds: elapsed,
      answers: summary.answers
    };

    addExamHistory(item);
    setResultRecord(item);
    setStage('result');
  }, [examQuestions, userAnswers, examMode, secondsLeft, addExamHistory]);

  // 倒计时逻辑
  useEffect(() => {
    if (stage !== 'testing') return;
    if (secondsLeft <= 0) {
      finishExam();
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, secondsLeft, finishExam]);

  const answeredCount = useMemo(
    () => examQuestions.filter((q) => (userAnswers[q.id]?.length ?? 0) > 0).length,
    [examQuestions, userAnswers]
  );

  const handleManualSubmit = () => {
    const unanswered = examQuestions.length - answeredCount;
    const msg =
      unanswered > 0
        ? `还有 ${unanswered} 道题未作答，确定现在交卷吗？`
        : '已完成全部题目，确定现在交卷吗？';
    if (window.confirm(msg)) {
      finishExam();
    }
  };

  const handleExitTesting = () => {
    if (window.confirm('当前模拟考试尚未交卷，确认直接退出吗？')) {
      onBack();
    }
  };

  const questionsMap = useMemo(() => {
    const map = new Map<number, Question>();
    for (const q of examQuestions) map.set(q.id, q);
    return map;
  }, [examQuestions]);

  // 1. 考前说明页
  if (stage === 'intro') {
    const selectedCfg = MOCK_EXAM_CONFIGS[examMode];
    const totalCount =
      selectedCfg.counts.single + selectedCfg.counts.multiple + selectedCfg.counts.judge;

    return (
      <div className="min-h-screen bg-[#f5f7fa] safe-pb">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-3 py-3 safe-pt">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-0.5 rounded-lg px-2 py-1 text-slate-700 active:bg-slate-100"
          >
            <ChevronLeft className="h-5 w-5" />
            <span className="text-sm font-medium">返回</span>
          </button>
          <span className="text-base font-semibold text-slate-900">模拟考试</span>
          <div className="w-14" />
        </header>

        <main className="mx-auto max-w-lg space-y-4 p-4">
          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <Award className="h-8 w-8" />
            </div>
            <h2 className="mt-3 text-center text-lg font-bold text-slate-900">
              C3 类全真模拟考试
            </h2>
            <p className="mt-1 text-center text-xs text-slate-500">
              从 2,965 道真题题库中按题型比例随机组卷
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setExamMode('standard')}
                className={`rounded-xl border p-3 text-left transition ${
                  examMode === 'standard'
                    ? 'border-blue-600 bg-blue-50/60 ring-1 ring-blue-600'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="text-sm font-bold text-slate-900">标准模拟考</div>
                <div className="mt-1 text-xs text-slate-500">100 题 · 90 分钟</div>
              </button>

              <button
                type="button"
                onClick={() => setExamMode('quick')}
                className={`rounded-xl border p-3 text-left transition ${
                  examMode === 'quick'
                    ? 'border-blue-600 bg-blue-50/60 ring-1 ring-blue-600'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="text-sm font-bold text-slate-900">快速测验</div>
                <div className="mt-1 text-xs text-slate-500">50 题 · 45 分钟</div>
              </button>
            </div>

            <div className="mt-5 space-y-2.5 rounded-xl bg-slate-50 p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">题型构成</span>
                <span className="font-medium text-slate-800">
                  单选 {selectedCfg.counts.single} + 多选 {selectedCfg.counts.multiple} + 判断{' '}
                  {selectedCfg.counts.judge}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">总题数 / 时长</span>
                <span className="font-medium text-slate-800">
                  {totalCount} 题 / {selectedCfg.durationMinutes} 分钟
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">合格标准</span>
                <span className="font-medium text-emerald-600">
                  满分 100 分（{selectedCfg.passScore} 分及格）
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">错题收录</span>
                <span className="font-medium text-slate-800">交卷后自动收录至错题本</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => startExam(examMode)}
              className="mt-6 w-full rounded-xl bg-blue-600 py-3.5 text-base font-semibold text-white shadow-md shadow-blue-500/20 active:bg-blue-700"
            >
              开始考试
            </button>
          </div>
        </main>
      </div>
    );
  }

  // 2. 考试进行页
  if (stage === 'testing' && examQuestions[currentIndex]) {
    const currentQ = examQuestions[currentIndex];
    const currentSelected = userAnswers[currentQ.id] ?? [];

    const handleExamSelect = (key: string) => {
      if (currentQ.type === 'multiple') {
        const exists = currentSelected.includes(key);
        const next = exists
          ? currentSelected.filter((k) => k !== key)
          : [...currentSelected, key];
        setUserAnswers((prev) => ({ ...prev, [currentQ.id]: next }));
      } else {
        setUserAnswers((prev) => ({ ...prev, [currentQ.id]: [key] }));
      }
    };

    const getExamSheetStatus = (q: Question): SheetCellStatus => {
      return (userAnswers[q.id]?.length ?? 0) > 0 ? 'answered' : 'unanswered';
    };

    return (
      <div className="flex min-h-screen flex-col bg-[#f5f7fa]">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-3 py-2.5 safe-pt">
          <button
            type="button"
            onClick={handleExitTesting}
            className="flex items-center gap-0.5 rounded-lg px-2 py-1 text-slate-700 active:bg-slate-100"
          >
            <ChevronLeft className="h-5 w-5" />
            <span className="text-sm font-medium">退出</span>
          </button>

          <div
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${
              secondsLeft <= 300 ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-blue-700'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>{formatDuration(secondsLeft)}</span>
          </div>

          <button
            type="button"
            onClick={handleManualSubmit}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white active:bg-emerald-700"
          >
            <Send className="h-3.5 w-3.5" />
            交卷
          </button>
        </header>

        <div className="border-b border-slate-100 bg-white/80 px-4 py-1.5 text-xs text-slate-500">
          <div className="mx-auto flex max-w-lg justify-between">
            <span>
              第 {currentIndex + 1} / {examQuestions.length} 题
            </span>
            <span>
              已答 {answeredCount} / {examQuestions.length}
            </span>
          </div>
        </div>

        <main className="mx-auto w-full max-w-lg flex-1 px-4 pt-4 pb-24">
          <QuestionCard
            question={currentQ}
            selected={currentSelected}
            revealed={false}
            examMode
            onSelectOption={handleExamSelect}
          />
        </main>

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

            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="flex flex-col items-center rounded-xl px-4 py-1 text-[11px] text-slate-600 active:bg-slate-100"
            >
              <LayoutGrid className="h-4 w-4" />
              <span className="mt-0.5">
                答题卡 ({answeredCount}/{examQuestions.length})
              </span>
            </button>

            {currentIndex < examQuestions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => i + 1)}
                className="flex items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-medium text-white active:bg-blue-700"
              >
                下一题
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleManualSubmit}
                className="flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-medium text-white active:bg-emerald-700"
              >
                提交交卷
              </button>
            )}
          </div>
        </footer>

        <AnswerSheetModal
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          questions={examQuestions}
          currentIndex={currentIndex}
          onSelectIndex={setCurrentIndex}
          getStatus={getExamSheetStatus}
          title="模拟考试答题卡"
        />
      </div>
    );
  }

  // 3. 成绩单与解析回顾页
  if (stage === 'result' && resultRecord) {
    const displayedItems = onlyShowWrong
      ? resultRecord.answers.filter((a) => !a.isCorrect)
      : resultRecord.answers;

    return (
      <div className="min-h-screen bg-[#f5f7fa] pb-12 safe-pb">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-200 bg-white px-3 py-3 safe-pt">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-0.5 rounded-lg px-2 py-1 text-slate-700 active:bg-slate-100"
          >
            <ChevronLeft className="h-5 w-5" />
            <span className="text-sm font-medium">首页</span>
          </button>
          <span className="text-base font-semibold text-slate-900">考试成绩单</span>
          <div className="w-14" />
        </header>

        <main className="mx-auto max-w-lg space-y-4 p-4">
          <div
            className={`rounded-2xl p-6 text-center text-white shadow-md ${
              resultRecord.passed
                ? 'bg-gradient-to-br from-emerald-500 to-teal-600'
                : 'bg-gradient-to-br from-rose-500 to-red-600'
            }`}
          >
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
              {resultRecord.passed ? '成绩合格' : '暂未及格'}
            </div>
            <div className="mt-3 text-5xl font-extrabold tracking-tight">
              {resultRecord.score}
              <span className="ml-1 text-lg font-medium">分</span>
            </div>
            <p className="mt-2 text-xs text-white/90">
              用时 {formatDuration(resultRecord.durationSeconds)} · 共{' '}
              {resultRecord.totalQuestions} 题
            </p>

            <div className="mt-5 grid grid-cols-3 divide-x divide-white/20 rounded-xl bg-white/15 py-2.5 text-xs">
              <div>
                <div className="text-base font-bold">{resultRecord.correctCount}</div>
                <div className="text-white/80">答对</div>
              </div>
              <div>
                <div className="text-base font-bold">{resultRecord.wrongCount}</div>
                <div className="text-white/80">答错</div>
              </div>
              <div>
                <div className="text-base font-bold">
                  {resultRecord.totalQuestions - resultRecord.answeredCount}
                </div>
                <div className="text-white/80">未答</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => startExam(examMode)}
              className="rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white active:bg-blue-700"
            >
              再考一次
            </button>
            <button
              type="button"
              onClick={onBack}
              className="rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 active:bg-slate-50"
            >
              返回首页
            </button>
          </div>

          <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">试卷解析</h3>
              <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setOnlyShowWrong(true)}
                  className={`rounded-md px-2.5 py-1 ${
                    onlyShowWrong ? 'bg-white text-rose-600 font-semibold shadow-xs' : 'text-slate-500'
                  }`}
                >
                  错题/未答 ({resultRecord.answers.filter((a) => !a.isCorrect).length})
                </button>
                <button
                  type="button"
                  onClick={() => setOnlyShowWrong(false)}
                  className={`rounded-md px-2.5 py-1 ${
                    !onlyShowWrong ? 'bg-white text-blue-600 font-semibold shadow-xs' : 'text-slate-500'
                  }`}
                >
                  全部 ({resultRecord.totalQuestions})
                </button>
              </div>
            </div>

            {displayedItems.length === 0 ? (
              <div className="py-8 text-center text-sm text-emerald-600">
                本次考试全部答对，太棒了！
              </div>
            ) : (
              <div className="space-y-3">
                {displayedItems.map((ans) => {
                  const q = questionsMap.get(ans.questionId);
                  if (!q) return null;
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-sm"
                    >
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-500">
                          {getTypeLabel(q.type)} · 原第 {q.sectionIndex} 题
                        </span>
                        {ans.isCorrect ? (
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-600">
                            <CheckCircle2 className="h-3.5 w-3.5" /> 正确
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-medium text-rose-500">
                            <XCircle className="h-3.5 w-3.5" />
                            {ans.selected.length > 0 ? '答错' : '未作答'}
                          </span>
                        )}
                      </div>
                      <p className="font-medium text-slate-800">{q.stem}</p>
                      <div className="mt-2 space-y-1 text-xs text-slate-600">
                        {q.options.map((o) => (
                          <div key={o.key}>
                            {o.key}. {o.text}
                          </div>
                        ))}
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-3 border-t border-slate-200/70 pt-2 text-xs">
                        <span>
                          正确答案：
                          <strong className="text-emerald-600">{ans.correct.join('、')}</strong>
                        </span>
                        <span>
                          您的答案：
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
          </div>
        </main>
      </div>
    );
  }

  return null;
};
