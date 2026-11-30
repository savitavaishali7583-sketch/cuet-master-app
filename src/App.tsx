/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import SubjectView from './components/SubjectView';
import QuizView from './components/QuizView';
import NotesView from './components/NotesView';
import NewsView from './components/NewsView';
import LibraryView from './components/LibraryView';
import MockTestView from './components/MockTestView';
import { Subject } from './types';
import { auth, signInWithGoogle } from './lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { LogIn, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [user, setUser] = React.useState<User | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [activeTab, setActiveTab] = React.useState('dashboard');
  const [quizContext, setQuizContext] = React.useState<{ subject: Subject; topic: string } | null>(null);
  const [notesContext, setNotesContext] = React.useState<{ subject: Subject; topic: string } | null>(null);
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = React.useState(false);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (error: any) {
      setAuthError(error.message || "An error occurred during sign-in.");
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleStartQuiz = (subject: Subject, topic: string) => {
    setQuizContext({ subject, topic });
    setActiveTab('quiz');
  };

  const handleViewNotes = (subject: Subject, topic: string) => {
    setNotesContext({ subject, topic });
    setActiveTab('notes');
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard onStartQuiz={handleStartQuiz} onViewNotes={handleViewNotes} setActiveTab={setActiveTab} />;
      case 'subjects':
        return <SubjectView onStartQuiz={handleStartQuiz} onViewNotes={handleViewNotes} />;
      case 'quiz':
        return quizContext ? (
          <QuizView 
            subject={quizContext.subject} 
            topic={quizContext.topic} 
            onExit={() => {
              setQuizContext(null);
              setActiveTab('subjects');
            }}
          />
        ) : (
          <div className="text-center py-20">
            <h2 className="text-2xl font-bold mb-4">Please select a topic from Subjects first.</h2>
            <button 
              onClick={() => setActiveTab('subjects')}
              className="px-6 py-3 bg-[#141414] text-white rounded-xl"
            >
              Go to Subjects
            </button>
          </div>
        );
      case 'news':
        return <NewsView onStartQuiz={handleStartQuiz} />;
      case 'notes':
        return (
          <NotesView 
            initialSubject={notesContext?.subject} 
            initialTopic={notesContext?.topic} 
          />
        );
      case 'library':
        return <LibraryView />;
      case 'mock-tests':
        return <MockTestView />;
      default:
        return <Dashboard onStartQuiz={handleStartQuiz} onViewNotes={handleViewNotes} setActiveTab={setActiveTab} />;
    }
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-[#F5F5F0]">
        <motion.div
           animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }}
           transition={{ duration: 2, repeat: Infinity }}
           className="text-4xl font-black text-[#F27D26]"
        >
          CUET MASTER
        </motion.div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen bg-[#F5F5F0] flex items-center justify-center p-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white p-10 rounded-[2.5rem] border border-[#141414]/10 shadow-2xl space-y-8 text-center"
        >
          <div className="space-y-4">
            <div className="inline-flex p-3 bg-[#F27D26]/10 text-[#F27D26] rounded-2xl">
              <Sparkles size={32} />
            </div>
            <h1 className="text-4xl font-black tracking-tight">Level Up Your Preparation</h1>
            <p className="text-[#141414]/60 text-lg">
              Track your progress, generate custom AI-powered revision notes, and tackle CUET mock tests.
            </p>
          </div>

          <div className="space-y-4">
            <button
              onClick={handleSignIn}
              disabled={isSigningIn}
              className={`w-full flex items-center justify-center px-8 py-5 rounded-2xl font-black text-xl transition-all shadow-xl shadow-[#141414]/20 group ${
                isSigningIn ? 'bg-[#141414]/60 cursor-not-allowed' : 'bg-[#141414] text-white hover:scale-[1.02]'
              }`}
            >
              {isSigningIn ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-3" />
                  Signing In...
                </>
              ) : (
                <>
                  <LogIn size={24} className="mr-3 group-hover:translate-x-1 transition-transform" /> Sign in with Google
                </>
              )}
            </button>

            {authError && (
              <motion.p 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-red-500 text-sm font-bold bg-red-50 p-3 rounded-xl border border-red-100"
              >
                {authError}
              </motion.p>
            )}
            
            {authError?.includes("blocked") && (
              <p className="text-xs text-[#141414]/40 italic">
                Tip: Look for a "Pop-up blocked" icon in your browser's address bar and allow it for this site.
              </p>
            )}
          </div>

          <p className="text-xs opacity-30 uppercase tracking-widest font-bold">
            Created for aspirants • 2026 Edition
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      {renderContent()}
    </Layout>
  );
}
