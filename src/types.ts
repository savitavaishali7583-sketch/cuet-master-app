export type Subject = 'GK' | 'English' | 'Biology' | 'Physics' | 'Chemistry' | 'Maths' | 'Indian History' | 'Mock Test';

export type QuestionStatus = 'unvisited' | 'not-answered' | 'answered' | 'marked-for-review' | 'answered-and-marked';

export interface Topic {
  id: string;
  title: string;
  description: string;
  isCompleted: boolean;
  subtopics?: string[];
}

export interface SubjectSyllabus {
  name: Subject;
  topics: Topic[];
  color: string;
  icon?: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  subject: Subject;
  difficulty: 'Easy' | 'Medium' | 'Hard';
}

export interface QuizSessionState {
  answers: Record<number, number | null>; // index -> option index
  status: Record<number, QuestionStatus>;
  timeRemaining: number;
}

export interface UserProgress {
  completedTopics: string[]; // IDs of topics
  quizScores: {
    subject: Subject;
    score: number;
    total: number;
    correct: number;
    incorrect: number;
    unattempted: number;
    date: string;
  }[];
  weakAreas: Subject[];
}

export interface NoteResource {
  id: string;
  title: string;
  subject: Subject;
  content: string;
  type: 'Note' | 'Revision' | 'FactSheet';
}
