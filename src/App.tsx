import React, { useState } from 'react';
import questionsData from './data/questions.json';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { MistakesPage } from './pages/MistakesPage';
import { MockExamPage } from './pages/MockExamPage';
import { PracticePage } from './pages/PracticePage';
import { QuizProvider } from './store/useQuizStore';
import type { PracticeMode, Question } from './types/quiz';

const QUESTIONS = questionsData as Question[];

type ViewState =
  | { name: 'home' }
  | {
      name: 'practice';
      mode: PracticeMode;
      reciteDefault?: boolean;
      customQuestions?: Question[];
      customTitle?: string;
      initialStartIndex?: number;
    }
  | { name: 'mock_exam' }
  | { name: 'mistakes' }
  | { name: 'history' };

export const App: React.FC = () => {
  const [view, setView] = useState<ViewState>({ name: 'home' });

  return (
    <QuizProvider>
      {view.name === 'home' && (
        <HomePage
          questions={QUESTIONS}
          onStartPractice={(mode, reciteDefault) =>
            setView({ name: 'practice', mode, reciteDefault })
          }
          onStartMockExam={() => setView({ name: 'mock_exam' })}
          onOpenMistakes={() => setView({ name: 'mistakes' })}
          onOpenHistory={() => setView({ name: 'history' })}
        />
      )}

      {view.name === 'practice' && (
        <PracticePage
          allQuestions={QUESTIONS}
          mode={view.mode}
          initialReciteMode={view.reciteDefault}
          customQuestions={view.customQuestions}
          customTitle={view.customTitle}
          initialStartIndex={view.initialStartIndex}
          onBack={() =>
            setView(view.mode === 'mistakes' && view.customQuestions ? { name: 'mistakes' } : { name: 'home' })
          }
        />
      )}

      {view.name === 'mock_exam' && (
        <MockExamPage allQuestions={QUESTIONS} onBack={() => setView({ name: 'home' })} />
      )}

      {view.name === 'mistakes' && (
        <MistakesPage
          allQuestions={QUESTIONS}
          onBack={() => setView({ name: 'home' })}
          onStartReview={(customQuestions, initialStartIndex, customTitle) =>
            setView({
              name: 'practice',
              mode: 'mistakes',
              customQuestions,
              initialStartIndex,
              customTitle
            })
          }
        />
      )}

      {view.name === 'history' && (
        <HistoryPage allQuestions={QUESTIONS} onBack={() => setView({ name: 'home' })} />
      )}
    </QuizProvider>
  );
};

export default App;
