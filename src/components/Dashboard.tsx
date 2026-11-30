import React from 'react';
import { motion } from 'motion/react';
import { INITIAL_SYLLABUS } from '../constants';
import { Activity, Target, AlertTriangle, CheckCircle2, ChevronRight, Sparkles } from 'lucide-react';
import { Subject } from '../types';
import { db, auth } from '../lib/firebase';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';

interface DashboardProps {
  onStartQuiz: (subject: Subject, topic: string) => void;
  onViewNotes: (subject: Subject, topic: string) => void;
  setActiveTab: (tab: string) => void;
}

export default function Dashboard({ onStartQuiz, onViewNotes, setActiveTab }: DashboardProps) {
  const subjects = INITIAL_SYLLABUS;
  const [quizResults, setQuizResults] = React.useState<any[]>([]);
  const [completedTopics, setCompletedTopics] = React.useState<string[]>([]);
  
  React.useEffect(() => {
    if (!auth.currentUser) return;

    const resultsUnsubscribe = onSnapshot(
      query(collection(db, `users/${auth.currentUser.uid}/quizResults`), orderBy('timestamp', 'desc')),
      (snapshot) => {
        setQuizResults(snapshot.docs.map(doc => doc.data()));
      }
    );

    const topicsUnsubscribe = onSnapshot(
      collection(db, `users/${auth.currentUser.uid}/completedTopics`),
      (snapshot) => {
        setCompletedTopics(snapshot.docs.map(doc => doc.id));
      }
    );

    return () => {
      resultsUnsubscribe();
      topicsUnsubscribe();
    };
  }, []);

  const totalTopics = INITIAL_SYLLABUS.reduce((acc, s) => acc + s.topics.length, 0);
  const completionRate = totalTopics > 0 ? Math.round((completedTopics.length / totalTopics) * 100) : 0;
  
  // Calculate weak area (subject with lowest average score)
  const subjectScores: Record<string, { total: number, count: number }> = {};
  quizResults.forEach(res => {
    if (!subjectScores[res.subject]) subjectScores[res.subject] = { total: 0, count: 0 };
    subjectScores[res.subject].total += res.percentage;
    subjectScores[res.subject].count += 1;
  });

  let weakArea = 'None';
  let minScore = 100;
  Object.entries(subjectScores).forEach(([sub, data]) => {
    const avg = data.total / data.count;
    if (avg < minScore) {
      minScore = avg;
      weakArea = sub;
    }
  });

  const stats = [
    { label: 'Overall Completion', value: `${completionRate}%`, icon: Target, color: '#141414' },
    { label: 'Active Topics', value: completedTopics.length.toString(), icon: Activity, color: '#F27D26' },
    { label: 'Weak Area', value: weakArea, icon: AlertTriangle, color: '#FF4E00' },
    { label: 'Tests Taken', value: quizResults.length.toString(), icon: CheckCircle2, color: '#00FF00' },
  ];

  return (
    <div className="space-y-10">
      {/* Row 1: Progress Row */}
      <section className="space-y-4">
        <div className="flex justify-between items-center px-1">
          <h2 className="font-serif italic text-xl">My Progress</h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="bg-white p-4 rounded-2xl border border-[#141414]/5 shadow-sm overflow-hidden relative group"
            >
              <div className="flex justify-between items-start mb-2">
                <div className="p-1.5 rounded-lg bg-[#141414]/5 text-[#141414]">
                  <stat.icon size={16} />
                </div>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase tracking-widest opacity-40 mb-0.5">{stat.label}</span>
                <span className="text-xl font-black">{stat.value}</span>
              </div>
              <stat.icon size={60} className="absolute -right-4 -bottom-4 opacity-[0.02] group-hover:scale-110 transition-transform duration-500" />
            </motion.div>
          ))}
        </div>
      </section>

      {/* Row 2: Subject Row (Small Rectangles) */}
      <section className="space-y-4">
        <div className="flex justify-between items-center px-1">
          <h2 className="font-serif italic text-xl">Course Subjects</h2>
          <span className="text-[10px] font-bold uppercase tracking-widest opacity-40">{subjects.length} Total</span>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide -mx-1 px-1">
          {subjects.map((subject, idx) => {
            const progress = Math.round(
              (completedTopics.filter(id => id.startsWith(subject.name.toLowerCase().substring(0, 3))).length / 
              subject.topics.length) * 100
            );
            return (
              <motion.div
                key={subject.name}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + idx * 0.05 }}
                onClick={() => setActiveTab(subject.name.toLowerCase())}
                className="flex-shrink-0 w-48 bg-white p-5 rounded-2xl border border-[#141414]/5 hover:border-[#141414]/10 hover:shadow-xl transition-all cursor-pointer group relative overflow-hidden"
              >
                {/* Subtle background glow */}
                <div 
                  className="absolute -right-4 -bottom-4 w-24 h-24 blur-3xl opacity-10 group-hover:opacity-20 transition-opacity"
                  style={{ backgroundColor: subject.color }}
                />

                <div className="flex flex-col h-full relative z-10">
                  <div className="flex items-center justify-between mb-4">
                    <div 
                      className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#141414]/5 group-hover:scale-110 transition-transform"
                      style={{ color: subject.color }}
                    >
                      <Sparkles size={18} />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-widest opacity-40">
                      {subject.topics.length} Units
                    </span>
                  </div>
                  
                  <h3 className="font-black text-base mb-1 truncate">{subject.name}</h3>
                  <p className="text-[10px] text-[#141414]/50 font-medium leading-tight line-clamp-1 mb-2">
                    Focus: {subject.topics[0]?.title}
                  </p>
                  
                  <div className="flex items-center gap-1 mb-4">
                    <div className="flex -space-x-1">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="w-4 h-4 rounded-full bg-[#141414]/5 border border-white flex items-center justify-center">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: subject.color, opacity: 0.3 * i }} />
                        </div>
                      ))}
                    </div>
                    <span className="text-[8px] font-black uppercase tracking-tighter opacity-30 ml-1">Learning Path</span>
                  </div>

                  <div className="mt-auto pt-2 border-t border-[#141414]/5">
                    <div className="flex justify-between items-end mb-2">
                      <span className="text-[10px] font-bold uppercase tracking-widest opacity-40">Proficiency</span>
                      <span className="text-xs font-mono font-bold">{progress}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-[#141414]/5 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${progress}%` }}
                        transition={{ duration: 1, delay: 0.5 }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: subject.color }}
                      />
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recommended Resources */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex justify-between items-center px-1">
            <h2 className="font-serif italic text-xl">Top Recommendations</h2>
            <span className="text-[10px] font-bold uppercase tracking-widest opacity-40">AI Selection</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <ResourceCard 
              title="General Mental Ability" 
              subject="GK" 
              label="CBT Mock Test"
              desc="Practice numerical and mental ability with NTA simulation."
              color="#F27D26"
              delay={0.1}
              onClick={() => onStartQuiz('GK', 'General Mental & Numerical Ability')}
            />
            <ResourceCard 
              title="Modern Physics" 
              subject="Physics" 
              label="Study Notes"
              desc="Revision guide for Atoms, Nuclei and Semiconductor devices."
              color="#FF00FF"
              delay={0.2}
              onClick={() => onViewNotes('Physics', 'Modern Physics')}
            />
          </div>

          <div className="pt-6">
            <div className="flex justify-between items-center px-1 mb-4">
              <h2 className="font-serif italic text-xl">Recent Quiz Attempts</h2>
              <button 
                onClick={() => setActiveTab('library')}
                className="text-[10px] font-bold uppercase tracking-widest text-[#F27D26] hover:underline"
              >
                View History
              </button>
            </div>
            
            <div className="space-y-3">
              {quizResults.slice(0, 3).map((res, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 * idx }}
                  className="bg-white p-4 rounded-xl border border-[#141414]/5 flex items-center justify-between group hover:border-[#141414]/20 transition-all cursor-pointer"
                  onClick={() => setActiveTab('library')}
                >
                  <div className="flex items-center gap-4">
                    <div className={`p-2 rounded-lg ${res.percentage >= 80 ? 'bg-green-50 text-green-600' : 'bg-orange-50 text-orange-600'}`}>
                      <CheckCircle2 size={18} />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm">{res.topic}</h4>
                      <p className="text-[10px] text-[#141414]/40 font-bold uppercase tracking-tight">{res.subject} • {(res.correctCount || res.correct || 0)}/{(res.totalQuestions || res.total || 0)} Questions</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-right">
                       <span className="block text-sm font-black">{res.percentage}%</span>
                       <span className="block text-[8px] font-bold uppercase tracking-widest opacity-30 mt-0.5">Score</span>
                    </div>
                    <ChevronRight size={16} className="text-[#141414]/20 group-hover:text-[#141414] transition-colors" />
                  </div>
                </motion.div>
              ))}
              {quizResults.length === 0 && (
                <div className="text-center py-10 bg-[#141414]/[0.02] rounded-2xl border border-dashed border-[#141414]/10">
                  <p className="text-xs text-[#141414]/40 font-bold uppercase tracking-widest">No quiz history yet. Start your first lab!</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Focus Areas */}
        <div className="space-y-6">
          <h2 className="font-serif italic text-xl">Quick Focus</h2>
          <div className="space-y-3">
            {[
              { subject: 'GK', topic: 'Logical & Analytical reasoning', urgency: 'High' },
              { subject: 'Maths', topic: 'Calculus', urgency: 'Medium' },
            ].map((item, idx) => (
              <motion.div
                key={item.topic}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 + idx * 0.1 }}
                className="bg-[#141414] text-white p-4 rounded-xl relative overflow-hidden"
              >
                <div className="relative z-10">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[9px] font-bold uppercase tracking-widest text-[#F27D26]">Action Item</span>
                    <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full ${
                      item.urgency === 'High' ? 'bg-red-500' : 'bg-blue-500'
                    }`}>
                      {item.urgency}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm leading-tight mb-0.5">{item.topic}</h3>
                  <p className="text-[10px] opacity-60">{item.subject}</p>
                </div>
                <div className="absolute right-0 top-0 w-12 h-full bg-[#F27D26]/10 -skew-x-12 translate-x-6" />
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ResourceCard({ title, subject, label, desc, color, delay, onClick }: { title: string, subject: string, label: string, desc: string, color: string, delay: number, onClick?: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      onClick={onClick}
      className="bg-white p-6 rounded-2xl border border-[#141414]/5 shadow-sm hover:shadow-md transition-all group cursor-pointer border-t-4"
      style={{ borderTopColor: color }}
    >
      <div className="flex justify-between items-start mb-4">
        <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-1 bg-[#141414]/5 rounded text-[#141414]/60">
          {label}
        </span>
        <div className="w-8 h-8 rounded-full flex items-center justify-center bg-[#141414]/5 group-hover:bg-[#141414] group-hover:text-white transition-colors">
          <ChevronRight size={16} />
        </div>
      </div>
      <h3 className="font-bold text-lg mb-1 group-hover:text-[#F27D26] transition-colors">{title}</h3>
      <p className="text-xs font-bold uppercase tracking-widest opacity-40 mb-3">{subject}</p>
      <p className="text-xs leading-relaxed opacity-60 line-clamp-2">{desc}</p>
    </motion.div>
  );
}
