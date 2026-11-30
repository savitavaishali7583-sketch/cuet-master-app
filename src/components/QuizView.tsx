import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import { QuizQuestion, Subject, QuestionStatus } from '../types';
import { generatePracticeQuestions } from '../services/geminiService';
import { db, auth, OperationType, handleFirestoreError } from '../lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Loader2, ArrowRight, RotateCcw, Award, ChevronLeft, ChevronRight, Clock, Info, ShieldAlert, Sparkles } from 'lucide-react';

interface QuizViewProps {
  subject: Subject;
  topic: string;
  onExit: () => void;
}

const NTA_CONFIG = {
  CORRECT: 5,
  INCORRECT: -1,
  UNATTEMPTED: 0,
  TIME_PER_SET: 15 * 60, // 15 minutes for 5 questions
};

export default function QuizView({ subject, topic, onExit }: QuizViewProps) {
  const [selectionPhase, setSelectionPhase] = React.useState(true);
  const [loading, setLoading] = React.useState(false);
  const [questionCount, setQuestionCount] = React.useState<25 | 50>(25);
  const [questions, setQuestions] = React.useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [sessionData, setSessionData] = React.useState<{
    answers: Record<number, number | null>;
    status: Record<number, QuestionStatus>;
    timeRemaining: number;
  }>({
    answers: {},
    status: {},
    timeRemaining: 25 * 60, // Default for 25 questions
  });
  
  const [showResults, setShowResults] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [currentSelectedOption, setCurrentSelectedOption] = React.useState<number | null>(null);
  const [showExplanation, setShowExplanation] = React.useState(false);

  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const startQuiz = async (count: 25 | 50) => {
    setQuestionCount(count);
    setSelectionPhase(false);
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await generatePracticeQuestions(subject, topic, count);
      setQuestions(data);
      const initialStatus: Record<number, QuestionStatus> = {};
      data.forEach((_, i) => {
        initialStatus[i] = i === 0 ? 'not-answered' : 'unvisited';
      });
      setSessionData({ 
        answers: {}, 
        status: initialStatus,
        timeRemaining: count === 50 ? 60 * 60 : 45 * 60 // 60 mins for 50q, 45 mins for 25q
      });
    } catch (err) {
      console.error(err);
      setErrorMsg(err instanceof Error ? err.message : 'Unknown technical error');
    } finally {
      setLoading(false);
    }
  };

  // Removed auto-load effect as we now have selection phase
  React.useEffect(() => {
    // Initial selection phase is true by default
  }, [subject, topic]);

  // Timer
  React.useEffect(() => {
    if (loading || showResults) return;
    const interval = setInterval(() => {
      setSessionData(prev => {
        if (prev.timeRemaining <= 0) {
          clearInterval(interval);
          handleFinalSubmit();
          return prev;
        }
        return { ...prev, timeRemaining: prev.timeRemaining - 1 };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [loading, showResults]);

  const handleSaveAndNext = () => {
    const updatedAnswers = { ...sessionData.answers };
    const updatedStatus = { ...sessionData.status };

    if (currentSelectedOption !== null) {
      updatedAnswers[currentIndex] = currentSelectedOption;
      updatedStatus[currentIndex] = 'answered';
    } else {
      updatedStatus[currentIndex] = 'not-answered';
    }

    setSessionData(prev => ({ ...prev, answers: updatedAnswers, status: updatedStatus }));
    navigateToNext(updatedStatus);
    setShowExplanation(false);
  };

  const handleMarkForReview = () => {
    const updatedAnswers = { ...sessionData.answers };
    const updatedStatus = { ...sessionData.status };

    if (currentSelectedOption !== null) {
      updatedAnswers[currentIndex] = currentSelectedOption;
      updatedStatus[currentIndex] = 'answered-and-marked';
    } else {
      updatedStatus[currentIndex] = 'marked-for-review';
    }

    setSessionData(prev => ({ ...prev, answers: updatedAnswers, status: updatedStatus }));
    navigateToNext(updatedStatus);
    setShowExplanation(false);
  };

  const handleClearResponse = () => {
    setCurrentSelectedOption(null);
    setSessionData(prev => {
      const answers = { ...prev.answers };
      delete answers[currentIndex];
      const status = { ...prev.status };
      status[currentIndex] = 'not-answered';
      return { ...prev, answers, status };
    });
  };

  const navigateToNext = (statusMap: Record<number, QuestionStatus>) => {
    if (currentIndex < questions.length - 1) {
      const nextIdx = currentIndex + 1;
      const nextStatus = { ...statusMap };
      if (nextStatus[nextIdx] === 'unvisited') {
        nextStatus[nextIdx] = 'not-answered';
      }
      setSessionData(prev => ({ ...prev, status: nextStatus }));
      setCurrentIndex(nextIdx);
      setCurrentSelectedOption(sessionData.answers[nextIdx] ?? null);
    }
  };

  const jumpToQuestion = (idx: number) => {
    const updatedStatus = { ...sessionData.status };
    if (updatedStatus[idx] === 'unvisited') {
      updatedStatus[idx] = 'not-answered';
    }
    setSessionData(prev => ({ ...prev, status: updatedStatus }));
    setCurrentIndex(idx);
    setCurrentSelectedOption(sessionData.answers[idx] ?? null);
    setShowExplanation(false);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const calculateFinalStats = () => {
    let correct = 0;
    let incorrect = 0;
    let unattempted = 0;

    questions.forEach((q, idx) => {
      const userAns = sessionData.answers[idx];
      if (userAns === undefined || userAns === null) {
        unattempted++;
      } else if (userAns === q.correctAnswer) {
        correct++;
      } else {
        incorrect++;
      }
    });

    const score = (correct * NTA_CONFIG.CORRECT) + (incorrect * NTA_CONFIG.INCORRECT);
    return { correct, incorrect, unattempted, score, totalQuestions: questions.length };
  };

  const handleFinalSubmit = async () => {
    const stats = calculateFinalStats();
    setShowResults(true);

    if (auth.currentUser) {
      setSaving(true);
      const path = `users/${auth.currentUser.uid}/quizResults`;
      try {
        await addDoc(collection(db, path), {
          subject,
          topic,
          score: stats.score,
          totalQuestions: stats.totalQuestions,
          correctCount: stats.correct,
          incorrectCount: stats.incorrect,
          unattemptedCount: stats.unattempted,
          percentage: Math.round((stats.score / (questions.length * NTA_CONFIG.CORRECT)) * 100),
          timestamp: serverTimestamp(),
          questions: questions.map(q => ({
            question: q.question,
            options: q.options,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation
          })),
          answers: sessionData.answers
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      } finally {
        setSaving(false);
      }
    }
  };

  if (selectionPhase) {
    return (
      <div className="max-w-4xl mx-auto py-12 px-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-12 rounded-[3rem] border border-[#141414]/10 shadow-2xl space-y-10"
        >
          <div className="space-y-4 text-center">
            <div className="inline-flex p-3 bg-[#F27D26]/10 text-[#F27D26] rounded-2xl">
              <Clock size={32} />
            </div>
            <h2 className="text-4xl font-black">Configure Practice Lab</h2>
            <p className="text-[#141414]/60 text-lg">Choose your assessment mode for <span className="font-bold text-[#141414]">{topic}</span></p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <button 
              onClick={() => startQuiz(25)}
              className="p-8 rounded-[2.5rem] border-2 border-[#141414]/5 bg-white hover:border-[#F27D26] hover:bg-[#F27D26]/[0.02] transition-all group text-left space-y-4"
            >
              <div className="w-12 h-12 bg-blue-50 text-blue-500 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Sparkles size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold">Practice Mode</h3>
                <p className="text-sm opacity-40">25 Questions • 45 Minutes</p>
              </div>
              <ul className="text-xs space-y-2 opacity-60">
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-[#141414] rounded-full" /> Targeted concept mastery
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-[#141414] rounded-full" /> Detailed instant feedback
                </li>
              </ul>
              <div className="pt-2 flex items-center text-xs font-black text-[#F27D26] uppercase tracking-widest gap-2">
                Launch Session <ArrowRight size={14} />
              </div>
            </button>

            <button 
              onClick={() => startQuiz(50)}
              className="p-8 rounded-[2.5rem] border-2 border-[#141414]/5 bg-white hover:border-[#141414] hover:bg-[#141414]/[0.02] transition-all group text-left space-y-4"
            >
              <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                <Award size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold">Full Mock Simulator</h3>
                <p className="text-sm opacity-40">50 Questions • 60 Minutes</p>
              </div>
              <ul className="text-xs space-y-2 opacity-60">
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-[#141414] rounded-full" /> Complete syllabus coverage
                </li>
                <li className="flex items-center gap-2">
                  <div className="w-1 h-1 bg-[#141414] rounded-full" /> Strict NTA timer pressure
                </li>
              </ul>
              <div className="pt-2 flex items-center text-xs font-black text-[#141414] uppercase tracking-widest gap-2">
                Begin Mock <ArrowRight size={14} />
              </div>
            </button>
          </div>

          <p className="text-center text-[10px] font-bold opacity-30 uppercase tracking-widest">
            AI-Powered Question Generation Tailored to Your Syllabus
          </p>
        </motion.div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center space-y-6">
        <Loader2 size={48} className="animate-spin text-[#F27D26]" />
        <div className="text-center">
          <h3 className="text-xl font-bold">Initializing NTA CBT Assessment...</h3>
          <p className="text-sm opacity-60">Preparing questions for {topic}</p>
        </div>
      </div>
    );
  }

  if (errorMsg || questions.length === 0) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center space-y-6 text-center">
        <ShieldAlert size={64} className="text-[#ef4444] mb-4" />
        <h2 className="text-3xl font-black">Assessment Initialization Failed</h2>
        <p className="text-[#141414]/60 max-w-md">
          {errorMsg || "Unable to generate exam questions at this moment. This happens when the AI tutor is rate-limited or disconnected."}
        </p>
        <div className="flex gap-4">
          <button 
            onClick={onExit}
            className="px-8 py-4 border-2 border-[#141414] rounded-2xl font-bold hover:bg-[#141414] hover:text-white transition-all"
          >
            Dashboard
          </button>
          <button 
            onClick={() => startQuiz(questionCount)}
            className="px-8 py-4 bg-[#141414] text-white rounded-2xl font-bold hover:scale-105 transition-all shadow-lg"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (showResults) {
    const stats = calculateFinalStats();
    return (
      <div className="max-w-4xl mx-auto space-y-8">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-12 rounded-[2.5rem] border border-[#141414]/10 text-center space-y-8 shadow-xl relative overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#F27D26]/5 rounded-bl-full flex items-center justify-center">
             <Award size={40} className="text-[#F27D26]" />
          </div>

          <div className="space-y-4">
            <h2 className="text-4xl font-black mb-2">Assessment Report</h2>
            <p className="text-lg opacity-60 italic">{topic} • CUET {subject}</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 py-10 border-y border-[#141414]/5">
            <StatBox label="Raw Score" value={stats.score} sub={`Max: ${questions.length * 5}`} color="#141414" />
            <StatBox label="Correct" value={stats.correct} sub={`+${stats.correct * 5}`} color="#22c55e" />
            <StatBox label="Incorrect" value={stats.incorrect} sub={`-${stats.incorrect * 1}`} color="#ef4444" />
            <StatBox label="Unattempted" value={stats.unattempted} sub="0 Points" color="#94a3b8" />
          </div>

          <div className="space-y-6">
             <div className="bg-[#141414]/5 p-6 rounded-2xl">
                <h4 className="font-bold mb-4 text-left border-b border-[#141414]/10 pb-2">NTA Marking Scheme Verification</h4>
                <div className="flex flex-col space-y-3 text-sm text-left">
                  <div className="flex justify-between"><span>Correct Response (+5)</span> <span className="font-bold">+{stats.correct * 5}</span></div>
                  <div className="flex justify-between"><span>In-correct Response (-1)</span> <span className="font-bold">-{stats.incorrect * 1}</span></div>
                  <div className="flex justify-between border-t border-[#141414]/10 pt-2 font-black"><span>Final Score</span> <span>{stats.score}</span></div>
                </div>
             </div>

             <div className="space-y-4 text-left">
                <h3 className="text-xl font-bold px-1">Detailed Answer Key & Logic</h3>
                <div className="space-y-4">
                  {questions.map((q, idx) => {
                    const userAns = sessionData.answers[idx];
                    const isCorrect = userAns === q.correctAnswer;
                    const isUnattempted = userAns === undefined || userAns === null;
                    
                    return (
                      <div key={idx} className={`p-6 rounded-2xl border ${isCorrect ? 'bg-green-50 border-green-200' : isUnattempted ? 'bg-slate-50 border-slate-200' : 'bg-red-50 border-red-200'}`}>
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-xs font-black uppercase tracking-widest opacity-40">Question {idx + 1}</span>
                          <span className={`text-[10px] font-bold uppercase px-2 py-1 rounded-md ${isCorrect ? 'bg-green-500 text-white' : isUnattempted ? 'bg-slate-400 text-white' : 'bg-red-500 text-white'}`}>
                            {isCorrect ? 'Correct' : isUnattempted ? 'Unattempted' : 'Incorrect'}
                          </span>
                        </div>
                        <div className="prose prose-sm max-w-none mb-4">
                          <div className="font-bold text-gray-900">
                            <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex]}>
                              {q.question}
                            </ReactMarkdown>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-4">
                          <div className={`p-3 rounded-lg text-xs ${isCorrect ? 'bg-green-100 text-green-800 border border-green-200' : 'bg-white border border-gray-100 opacity-60'}`}>
                            <span className="font-bold block mb-1">Your Answer:</span>
                            {isUnattempted ? "None" : `Option ${String.fromCharCode(65 + (userAns as number))}: ${q.options[userAns as number]}`}
                          </div>
                          <div className="p-3 rounded-lg text-xs bg-green-100 text-green-800 border border-green-200">
                            <span className="font-bold block mb-1">Correct Answer:</span>
                            {`Option ${String.fromCharCode(65 + q.correctAnswer)}: ${q.options[q.correctAnswer]}`}
                          </div>
                        </div>
                        <div className="bg-white/50 p-4 rounded-xl text-xs space-y-2 border border-black/5">
                           <div className="font-bold text-[#F27D26] flex items-center gap-2">
                             <Sparkles size={12} /> Detailed Solution:
                           </div>
                           <div className="leading-relaxed opacity-80">
                             <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex]}>
                               {q.explanation}
                             </ReactMarkdown>
                           </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
             </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 pt-6">
            <button 
              onClick={onExit}
              className="flex-1 flex items-center justify-center p-5 bg-white border-2 border-[#141414] rounded-2xl font-bold hover:bg-[#141414] hover:text-white transition-all group"
            >
              <ChevronLeft size={20} className="mr-2 group-hover:-translate-x-1 transition-transform" /> Back to Syllabus
            </button>
            <button 
              onClick={() => {
                setCurrentIndex(0);
                setSessionData({
                  answers: {},
                  status: questions.reduce((acc, _, i) => ({...acc, [i]: i === 0 ? 'not-answered' : 'unvisited'}), {}),
                  timeRemaining: questionCount === 50 ? 60 * 60 : 45 * 60,
                });
                setShowResults(false);
                setCurrentSelectedOption(null);
              }}
              className="flex-1 flex items-center justify-center p-5 bg-[#141414] text-white rounded-2xl font-black text-xl hover:scale-[1.02] transition-all shadow-lg"
            >
              <RotateCcw size={20} className="mr-2" /> Re-attempt Test
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];

  return (
    <div className="flex flex-col lg:flex-row gap-8 max-w-[1400px] mx-auto h-full min-h-[700px]">
      {/* Main Content: Question Paper */}
      <div className="flex-1 flex flex-col space-y-6">
        <header className="bg-white p-4 rounded-xl border border-[#141414]/10 flex justify-between items-center shadow-sm">
          <div className="flex items-center space-x-4">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#F27D26]">Section: {subject}</span>
            <div className="h-4 w-px bg-[#141414]/10" />
            <span className="text-sm font-bold">{topic}</span>
          </div>
          <div className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-mono font-bold ${
            sessionData.timeRemaining < 120 ? 'bg-red-50 text-red-600 animate-pulse' : 'bg-[#141414]/5'
          }`}>
            <Clock size={18} />
            <span>Time Left: {formatTime(sessionData.timeRemaining)}</span>
          </div>
        </header>

        <div className="bg-white rounded-2xl border border-[#141414]/10 flex-1 flex flex-col overflow-hidden shadow-md">
          <div className="p-6 bg-[#141414]/5 border-b border-[#141414]/10 flex justify-between items-center">
             <span className="text-xs font-bold uppercase tracking-widest">Question No. {currentIndex + 1}</span>
             <div className="flex items-center space-x-4 text-xs font-bold text-[#F27D26]">
                <span className="flex items-center"><ShieldAlert size={14} className="mr-1" /> Marking: +5, -1</span>
             </div>
          </div>

          <div className="p-10 flex-1 space-y-10 overflow-y-auto">
            <div className="prose prose-slate max-w-none">
              <div className="text-2xl font-bold leading-tight">
                <ReactMarkdown 
                  remarkPlugins={[remarkMath, remarkGfm]} 
                  rehypePlugins={[rehypeKatex]}
                >
                  {currentQuestion.question}
                </ReactMarkdown>
              </div>
            </div>
            
            <div className="space-y-4">
              {currentQuestion.options.map((option, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentSelectedOption(idx)}
                  className={`w-full p-5 rounded-xl border-2 text-left transition-all relative flex items-center group ${
                    currentSelectedOption === idx 
                      ? 'bg-[#F27D26]/5 border-[#F27D26] text-[#F27D26]' 
                      : 'bg-white border-[#141414]/10 hover:border-[#141414]/20'
                  }`}
                >
                  <div className={`w-6 h-6 rounded-full border-2 mr-4 flex items-center justify-center text-xs font-black shrink-0 ${
                    currentSelectedOption === idx ? 'bg-[#F27D26] border-[#F27D26] text-white' : 'border-[#141414]/20 text-[#141414]/40'
                  }`}>
                    {String.fromCharCode(65 + idx)}
                  </div>
                  <div className="font-semibold text-lg">
                    <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex]}>
                      {option}
                    </ReactMarkdown>
                  </div>
                </button>
              ))}
            </div>

            <AnimatePresence>
              {showExplanation && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-[#141414]/5 p-6 rounded-2xl border-l-4 border-[#F27D26]"
                >
                  <div className="flex items-center space-x-2 text-[#F27D26] mb-2">
                    <Info size={16} />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Expert Explanation</span>
                  </div>
                  <div className="font-bold text-sm italic leading-relaxed text-[#141414]/70 prose prose-sm max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex]}>
                      {currentQuestion.explanation}
                    </ReactMarkdown>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <footer className="p-6 bg-[#141414]/5 border-t border-[#141414]/10 flex flex-wrap gap-4 items-center justify-between">
            <div className="flex gap-2">
              <button 
                onClick={() => setShowExplanation(!showExplanation)}
                disabled={currentSelectedOption === null}
                className={`px-6 py-3 border rounded-lg text-sm font-bold transition-all flex items-center space-x-2 ${
                  currentSelectedOption === null 
                    ? 'bg-transparent border-[#141414]/5 text-[#141414]/20' 
                    : 'bg-white border-[#F27D26] text-[#F27D26] hover:bg-[#F27D26] hover:text-white'
                }`}
              >
                <Sparkles size={16} />
                <span>Explain Answer</span>
              </button>
              <button 
                onClick={handleMarkForReview}
                className="px-6 py-3 bg-white border border-[#141414]/10 rounded-lg text-sm font-bold hover:bg-purple-50 hover:text-purple-600 transition-colors"
              >
                Mark for Review & Next
              </button>
              <button 
                onClick={handleClearResponse}
                className="px-6 py-3 bg-white border border-[#141414]/10 rounded-lg text-sm font-bold hover:bg-[#141414]/5 transition-colors"
              >
                Clear Response
              </button>
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={() => jumpToQuestion(Math.max(0, currentIndex - 1))}
                disabled={currentIndex === 0}
                className="px-6 py-3 bg-white border border-[#141414]/10 rounded-lg text-sm font-bold disabled:opacity-30"
              >
                Previous
              </button>
              <button 
                onClick={handleSaveAndNext}
                className="px-10 py-3 bg-[#22c55e] text-white rounded-lg text-sm font-bold hover:bg-[#16a34a] shadow-lg shadow-green-500/20"
              >
                Save & Next
              </button>
            </div>
          </footer>
        </div>
      </div>

      {/* Sidebar: Navigation Palette */}
      <aside className="w-full lg:w-80 flex flex-col space-y-6">
        <div className="bg-white p-6 rounded-2xl border border-[#141414]/10 shadow-sm space-y-6 flex-1">
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-widest text-[#141414]/40 border-b border-[#141414]/5 pb-2">Question Palette</h3>
            <div className="grid grid-cols-5 gap-3">
              {questions.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => jumpToQuestion(idx)}
                  className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-black transition-all ${getPaletteStatusStyles(sessionData.status[idx], idx === currentIndex)}`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-4 pt-6 border-t border-[#141414]/5">
            <h3 className="text-sm font-bold uppercase tracking-widest text-[#141414]/40">Legend</h3>
            <div className="grid grid-cols-2 gap-4 text-[10px] font-bold uppercase tracking-wider">
              <LegendItem color="bg-green-500" label="Answered" />
              <LegendItem color="bg-red-500" label="Not Answered" />
              <LegendItem color="bg-purple-600" label="Marked Review" />
              <LegendItem color="bg-slate-200" label="Not Visited" />
              <LegendItem color="bg-purple-600 ring-2 ring-green-500" label="Ans & Marked" />
            </div>
          </div>
          
          <div className="flex-1" />

          <button 
            onClick={handleFinalSubmit}
            className="w-full p-4 bg-[#141414] text-white rounded-xl font-black text-lg hover:bg-black transition-colors shadow-xl"
          >
            Submit Test
          </button>
        </div>

        <div className="bg-[#F27D26]/10 p-5 rounded-2xl flex items-start space-x-4">
          <Info size={18} className="text-[#F27D26] mt-1 shrink-0" />
          <p className="text-[10px] leading-relaxed font-bold uppercase tracking-tight text-[#F27D26]/80">
            Note: Answered & Marked for Review questions will be considered for evaluation as per NTA 2026 rules.
          </p>
        </div>
      </aside>
    </div>
  );
}

function StatBox({ label, value, sub, color }: { label: string, value: any, sub: string, color: string }) {
  return (
    <div className="space-y-1">
      <span className="text-[10px] font-bold uppercase tracking-widest opacity-40 block">{label}</span>
      <div className="text-3xl font-black" style={{ color }}>{value}</div>
      <span className="text-[10px] font-bold opacity-60 uppercase">{sub}</span>
    </div>
  );
}

function LegendItem({ color, label }: { color: string, label: string }) {
  return (
    <div className="flex items-center space-x-2">
      <div className={`w-3 h-3 rounded-sm ${color}`} />
      <span className="opacity-60">{label}</span>
    </div>
  );
}

function getPaletteStatusStyles(status: QuestionStatus, isCurrent: boolean): string {
  const base = isCurrent ? 'ring-2 ring-[#141414] ring-offset-2' : '';
  switch (status) {
    case 'answered': return `${base} bg-green-500 text-white`;
    case 'not-answered': return `${base} bg-red-500 text-white`;
    case 'marked-for-review': return `${base} bg-purple-600 text-white`;
    case 'answered-and-marked': return `${base} bg-purple-600 text-white ring-2 ring-green-500 ring-offset-[1px]`;
    case 'unvisited': return `${base} bg-slate-200 text-[#141414]/40`;
    default: return `${base} bg-slate-200 text-[#141414]/40`;
  }
}
