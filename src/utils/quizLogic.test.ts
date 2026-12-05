import { describe, expect, it } from 'vitest';
import type { Question } from '../types/quiz';
import {
  calculateExamScore,
  formatDuration,
  generateMockExam,
  isAnswerCorrect,
  shuffleArray
} from './quizLogic';

function makeQuestion(
  id: number,
  type: Question['type'],
  answer: string[]
): Question {
  return {
    id,
    type,
    sectionIndex: id,
    stem: `测试题干 #${id}`,
    options: [
      { key: 'A', text: '选项A' },
      { key: 'B', text: '选项B' },
      { key: 'C', text: '选项C' },
      { key: 'D', text: '选项D' }
    ],
    answer
  };
}

describe('quizLogic', () => {
  it('正确判分单选题、判断题和多选题（忽略选项顺序）', () => {
    const singleQ = makeQuestion(1, 'single', ['C']);
    expect(isAnswerCorrect(singleQ, ['C'])).toBe(true);
    expect(isAnswerCorrect(singleQ, ['c'])).toBe(true);
    expect(isAnswerCorrect(singleQ, ['A'])).toBe(false);
    expect(isAnswerCorrect(singleQ, [])).toBe(false);

    const judgeQ = makeQuestion(2, 'judge', ['A']);
    expect(isAnswerCorrect(judgeQ, ['A'])).toBe(true);
    expect(isAnswerCorrect(judgeQ, ['B'])).toBe(false);

    const multiQ = makeQuestion(3, 'multiple', ['A', 'B', 'D']);
    expect(isAnswerCorrect(multiQ, ['D', 'A', 'B'])).toBe(true);
    expect(isAnswerCorrect(multiQ, ['A', 'B'])).toBe(false);
    expect(isAnswerCorrect(multiQ, ['A', 'B', 'C', 'D'])).toBe(false);
  });

  it('shuffleArray 保留全部元素且不修改原数组', () => {
    const source = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    const shuffled = shuffleArray(source);
    expect(shuffled).toHaveLength(source.length);
    expect([...shuffled].sort((a, b) => a - b)).toEqual(source);
    expect(source).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('generateMockExam 按比例不重复抽取标准 100 题与快速 50 题试卷', () => {
    const bank: Question[] = [
      ...Array.from({ length: 120 }, (_, i) => makeQuestion(i + 1, 'single', ['A'])),
      ...Array.from({ length: 50 }, (_, i) => makeQuestion(200 + i, 'multiple', ['A', 'B'])),
      ...Array.from({ length: 50 }, (_, i) => makeQuestion(400 + i, 'judge', ['A']))
    ];

    const standard = generateMockExam(bank, 'standard');
    expect(standard).toHaveLength(100);
    expect(new Set(standard.map((q) => q.id)).size).toBe(100);
    expect(standard.filter((q) => q.type === 'single')).toHaveLength(60);
    expect(standard.filter((q) => q.type === 'multiple')).toHaveLength(20);
    expect(standard.filter((q) => q.type === 'judge')).toHaveLength(20);

    const quick = generateMockExam(bank, 'quick');
    expect(quick).toHaveLength(50);
    expect(new Set(quick.map((q) => q.id)).size).toBe(50);
    expect(quick.filter((q) => q.type === 'single')).toHaveLength(30);
    expect(quick.filter((q) => q.type === 'multiple')).toHaveLength(10);
    expect(quick.filter((q) => q.type === 'judge')).toHaveLength(10);
  });

  it('calculateExamScore 准确计算分数、正确/错误/未答数量与及格判定', () => {
    const exam = [
      makeQuestion(1, 'single', ['A']),
      makeQuestion(2, 'single', ['B']),
      makeQuestion(3, 'multiple', ['A', 'C']),
      makeQuestion(4, 'judge', ['A']),
      makeQuestion(5, 'judge', ['B'])
    ];

    const passSummary = calculateExamScore(exam, {
      1: ['A'], // 对
      2: ['C'], // 错
      3: ['C', 'A'], // 对
      4: ['A'] // 对
      // 5 未答
    });

    expect(passSummary.totalQuestions).toBe(5);
    expect(passSummary.answeredCount).toBe(4);
    expect(passSummary.correctCount).toBe(3);
    expect(passSummary.wrongCount).toBe(1);
    expect(passSummary.unansweredCount).toBe(1);
    expect(passSummary.score).toBe(60);
    expect(passSummary.passed).toBe(true);

    const failSummary = calculateExamScore(exam, {
      1: ['A'],
      2: ['A'],
      3: ['A']
    });
    expect(failSummary.score).toBe(20);
    expect(failSummary.passed).toBe(false);
  });

  it('formatDuration 正确格式化秒数', () => {
    expect(formatDuration(0)).toBe('00:00');
    expect(formatDuration(65)).toBe('01:05');
    expect(formatDuration(5400)).toBe('90:00');
  });
});
