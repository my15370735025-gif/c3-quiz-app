import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AnswerRecord,
  ExamHistoryItem,
  MistakeEntry,
  Question
} from '../types/quiz';
import { isAnswerCorrect } from '../utils/quizLogic';

const STORAGE_KEY = 'c3_quiz_state_v1';

export type ProgressTrackMode = 'sequential' | 'single' | 'multiple' | 'judge';

export interface QuizState {
  records: Record<number, AnswerRecord>;
  mistakes: Record<number, MistakeEntry>;
  favorites: number[];
  autoRemoveMistake: boolean;
  lastIndex: Record<ProgressTrackMode, number>;
  examHistory: ExamHistoryItem[];
}

const DEFAULT_STATE: QuizState = {
  records: {},
  mistakes: {},
  favorites: [],
  autoRemoveMistake: true,
  lastIndex: {
    sequential: 0,
    single: 0,
    multiple: 0,
    judge: 0
  },
  examHistory: []
};

function loadInitialState(): QuizState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<QuizState>;
    return {
      records: parsed.records ?? {},
      mistakes: parsed.mistakes ?? {},
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      autoRemoveMistake:
        typeof parsed.autoRemoveMistake === 'boolean' ? parsed.autoRemoveMistake : true,
      lastIndex: {
        sequential: parsed.lastIndex?.sequential ?? 0,
        single: parsed.lastIndex?.single ?? 0,
        multiple: parsed.lastIndex?.multiple ?? 0,
        judge: parsed.lastIndex?.judge ?? 0
      },
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : []
    };
  } catch {
    return DEFAULT_STATE;
  }
}

interface QuizContextValue {
  state: QuizState;
  recordAnswer: (
    question: Question,
    selected: string[],
    options?: { isMistakeReview?: boolean }
  ) => boolean;
  toggleFavorite: (questionId: number) => void;
  removeMistake: (questionId: number) => void;
  clearMistakes: () => void;
  setAutoRemoveMistake: (enabled: boolean) => void;
  setLastIndex: (mode: ProgressTrackMode, index: number) => void;
  addExamHistory: (item: ExamHistoryItem) => void;
  clearExamHistory: () => void;
  resetPracticeProgress: () => void;
}

const QuizContext = createContext<QuizContextValue | null>(null);

export const QuizProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<QuizState>(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // 忽略隐私模式或配额异常
    }
  }, [state]);

  const recordAnswer = useCallback(
    (question: Question, selected: string[], options?: { isMistakeReview?: boolean }) => {
      const correct = isAnswerCorrect(question, selected);
      const now = Date.now();

      setState((prev) => {
        const nextRecords = {
          ...prev.records,
          [question.id]: {
            questionId: question.id,
            selected: [...selected].sort(),
            isCorrect: correct,
            answeredAt: now
          }
        };

        const nextMistakes = { ...prev.mistakes };
        if (!correct) {
          const existing = nextMistakes[question.id];
          nextMistakes[question.id] = {
            questionId: question.id,
            wrongCount: (existing?.wrongCount ?? 0) + 1,
            lastWrongAt: now
          };
        } else if (options?.isMistakeReview && prev.autoRemoveMistake) {
          delete nextMistakes[question.id];
        }

        return {
          ...prev,
          records: nextRecords,
          mistakes: nextMistakes
        };
      });

      return correct;
    },
    []
  );

  const toggleFavorite = useCallback((questionId: number) => {
    setState((prev) => {
      const exists = prev.favorites.includes(questionId);
      const nextFavorites = exists
        ? prev.favorites.filter((id) => id !== questionId)
        : [questionId, ...prev.favorites];
      return { ...prev, favorites: nextFavorites };
    });
  }, []);

  const removeMistake = useCallback((questionId: number) => {
    setState((prev) => {
      const nextMistakes = { ...prev.mistakes };
      delete nextMistakes[questionId];
      return { ...prev, mistakes: nextMistakes };
    });
  }, []);

  const clearMistakes = useCallback(() => {
    setState((prev) => ({ ...prev, mistakes: {} }));
  }, []);

  const setAutoRemoveMistake = useCallback((enabled: boolean) => {
    setState((prev) => ({ ...prev, autoRemoveMistake: enabled }));
  }, []);

  const setLastIndex = useCallback((mode: ProgressTrackMode, index: number) => {
    setState((prev) => ({
      ...prev,
      lastIndex: {
        ...prev.lastIndex,
        [mode]: Math.max(0, index)
      }
    }));
  }, []);

  const addExamHistory = useCallback((item: ExamHistoryItem) => {
    setState((prev) => {
      const nextMistakes = { ...prev.mistakes };
      const now = Date.now();
      for (const ans of item.answers) {
        if (!ans.isCorrect && ans.selected.length > 0) {
          const existing = nextMistakes[ans.questionId];
          nextMistakes[ans.questionId] = {
            questionId: ans.questionId,
            wrongCount: (existing?.wrongCount ?? 0) + 1,
            lastWrongAt: now
          };
        }
      }
      return {
        ...prev,
        mistakes: nextMistakes,
        examHistory: [item, ...prev.examHistory]
      };
    });
  }, []);

  const clearExamHistory = useCallback(() => {
    setState((prev) => ({ ...prev, examHistory: [] }));
  }, []);

  const resetPracticeProgress = useCallback(() => {
    setState((prev) => ({
      ...prev,
      records: {},
      lastIndex: { sequential: 0, single: 0, multiple: 0, judge: 0 }
    }));
  }, []);

  return React.createElement(
    QuizContext.Provider,
    {
      value: {
        state,
        recordAnswer,
        toggleFavorite,
        removeMistake,
        clearMistakes,
        setAutoRemoveMistake,
        setLastIndex,
        addExamHistory,
        clearExamHistory,
        resetPracticeProgress
      }
    },
    children
  );
};

export function useQuizStore(): QuizContextValue {
  const ctx = useContext(QuizContext);
  if (!ctx) {
    throw new Error('useQuizStore 必须在 QuizProvider 内使用');
  }
  return ctx;
}
