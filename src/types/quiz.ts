export type QuestionType = 'single' | 'multiple' | 'judge';

export interface QuestionOption {
  key: string;
  text: string;
}

export interface Question {
  id: number;
  type: QuestionType;
  sectionIndex: number;
  stem: string;
  options: QuestionOption[];
  answer: string[];
  notice?: string;
}

export interface AnswerRecord {
  questionId: number;
  selected: string[];
  isCorrect: boolean;
  answeredAt: number;
}

export interface MistakeEntry {
  questionId: number;
  wrongCount: number;
  lastWrongAt: number;
}

export interface ExamAnswerItem {
  questionId: number;
  selected: string[];
  correct: string[];
  isCorrect: boolean;
}

export interface ExamHistoryItem {
  id: string;
  createdAt: number;
  mode: 'standard' | 'quick';
  totalQuestions: number;
  answeredCount: number;
  correctCount: number;
  wrongCount: number;
  score: number;
  passed: boolean;
  durationSeconds: number;
  answers: ExamAnswerItem[];
}

export type PracticeMode =
  | 'sequential'
  | 'random'
  | 'single'
  | 'multiple'
  | 'judge'
  | 'mistakes'
  | 'favorites';
