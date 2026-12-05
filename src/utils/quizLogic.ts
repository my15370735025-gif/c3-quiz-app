import type { ExamAnswerItem, Question, QuestionType } from '../types/quiz';

/**
 * 判断作答选项是否与标准答案完全一致（忽略顺序与重复）
 */
export function isAnswerCorrect(question: Question, selected: string[]): boolean {
  if (!selected || selected.length === 0) return false;
  const expected = [...new Set(question.answer.map((s) => s.trim().toUpperCase()))].sort();
  const actual = [...new Set(selected.map((s) => s.trim().toUpperCase()))].sort();
  if (expected.length !== actual.length) return false;
  return expected.every((val, idx) => val === actual[idx]);
}

/**
 * Fisher-Yates 洗牌算法，返回新数组不修改原数组
 */
export function shuffleArray<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export interface MockExamConfig {
  mode: 'standard' | 'quick';
  counts: Record<QuestionType, number>;
  durationMinutes: number;
  passScore: number;
}

export const MOCK_EXAM_CONFIGS: Record<'standard' | 'quick', MockExamConfig> = {
  standard: {
    mode: 'standard',
    counts: { single: 60, multiple: 20, judge: 20 },
    durationMinutes: 90,
    passScore: 60
  },
  quick: {
    mode: 'quick',
    counts: { single: 30, multiple: 10, judge: 10 },
    durationMinutes: 45,
    passScore: 60
  }
};

/**
 * 按题型比例随机抽题生成模拟考试试卷（无重复题目）
 * 顺序按：单选 -> 多选 -> 判断
 */
export function generateMockExam(
  questions: readonly Question[],
  mode: 'standard' | 'quick' = 'standard'
): Question[] {
  const config = MOCK_EXAM_CONFIGS[mode];
  const byType: Record<QuestionType, Question[]> = {
    single: [],
    multiple: [],
    judge: []
  };

  for (const q of questions) {
    byType[q.type].push(q);
  }

  const pickedSingle = shuffleArray(byType.single).slice(0, config.counts.single);
  const pickedMultiple = shuffleArray(byType.multiple).slice(0, config.counts.multiple);
  const pickedJudge = shuffleArray(byType.judge).slice(0, config.counts.judge);

  return [...pickedSingle, ...pickedMultiple, ...pickedJudge];
}

export interface ExamScoreSummary {
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  score: number;
  passed: boolean;
  answers: ExamAnswerItem[];
}

/**
 * 计算模拟考试成绩（百分制，四舍五入，>= 60 分及格）
 */
export function calculateExamScore(
  examQuestions: readonly Question[],
  userAnswers: Record<number, string[]>,
  passScore = 60
): ExamScoreSummary {
  const totalQuestions = examQuestions.length;
  let answeredCount = 0;
  let correctCount = 0;
  let wrongCount = 0;
  const answers: ExamAnswerItem[] = [];

  for (const q of examQuestions) {
    const selected = userAnswers[q.id] ?? [];
    const hasAnswered = selected.length > 0;
    const correct = isAnswerCorrect(q, selected);

    if (hasAnswered) answeredCount += 1;
    if (correct) {
      correctCount += 1;
    } else if (hasAnswered) {
      wrongCount += 1;
    }

    answers.push({
      questionId: q.id,
      selected: [...selected].sort(),
      correct: [...q.answer].sort(),
      isCorrect: correct
    });
  }

  const unansweredCount = totalQuestions - answeredCount;
  const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return {
    totalQuestions,
    answeredCount,
    correctCount,
    wrongCount,
    unansweredCount,
    score,
    passed: score >= passScore,
    answers
  };
}

/**
 * 格式化耗时（秒 -> mm:ss 或 X分Y秒）
 */
export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getTypeLabel(type: QuestionType): string {
  switch (type) {
    case 'single':
      return '单选题';
    case 'multiple':
      return '多选题';
    case 'judge':
      return '判断题';
  }
}
