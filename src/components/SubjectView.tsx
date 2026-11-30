import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { INITIAL_SYLLABUS } from '../constants';
import { Subject, Topic } from '../types';
import { BookOpen, CheckCircle2, Circle, ChevronRight, FileText, PenTool, Sparkles } from 'lucide-react';
import { db, auth } from '../lib/firebase';
import { doc, setDoc, deleteDoc, onSnapshot, collection, serverTimestamp, query, where } from 'firebase/firestore';

interface SubjectViewProps {
  onStartQuiz: (subject: Subject, topic: string) => void;
  onViewNotes: (subject: Subject, topic: string) => void;
}

export default function SubjectView({ onStartQuiz, onViewNotes }: SubjectViewProps) {
  const [selectedSubject, setSelectedSubject] = React.useState<Subject>('GK');
  const [completedTopics, setCompletedTopics] = React.useState<string[]>([]);
  const [savedNotes, setSavedNotes] = React.useState<Set<string>>(new Set());
  
  const isScienceSubject = selectedSubject === 'Physics' || selectedSubject === 'Chemistry';

  React.useEffect(() => {
    if (!auth.currentUser) return;
    
    const unsubscribeTopics = onSnapshot(collection(db, `users/${auth.currentUser.uid}/completedTopics`), (snapshot) => {
      setCompletedTopics(snapshot.docs.map(doc => doc.id));
    });

    const unsubscribeLibrary = onSnapshot(
      query(collection(db, `users/${auth.currentUser.uid}/library`), where('type', '==', 'note')),
      (snapshot) => {
        const topics = new Set<string>();
        snapshot.docs.forEach(doc => {
          const data = doc.data();
          topics.add(`${data.subject}-${data.topic}`);
        });
        setSavedNotes(topics);
      }
    );

    return () => {
      unsubscribeTopics();
      unsubscribeLibrary();
    };
  }, []);

  const toggleTopicCompletion = async (topicId: string) => {
    if (!auth.currentUser) return;
    const ref = doc(db, `users/${auth.currentUser.uid}/completedTopics`, topicId);
    if (completedTopics.includes(topicId)) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, { topicId, completedAt: serverTimestamp() });
    }
  };

  const isNoteSaved = (subject: string, topic: string) => savedNotes.has(`${subject}-${topic}`);
  const currentSubjectData = INITIAL_SYLLABUS.find(s => s.name === selectedSubject)!;

  return (
    <div className="space-y-8">
      {/* Subject Navigation Rail */}
      <div className="flex space-x-2 overflow-x-auto pb-4 scrollbar-hide">
        {INITIAL_SYLLABUS.map((subject) => (
          <button
            key={subject.name}
            onClick={() => setSelectedSubject(subject.name)}
            className={`px-6 py-3 rounded-full font-bold text-sm transition-all whitespace-nowrap border-2 ${
              selectedSubject === subject.name
                ? 'bg-[#141414] text-white border-[#141414] shadow-lg'
                : 'bg-white text-[#141414]/60 border-transparent hover:border-[#141414]/20'
            }`}
            style={{ 
              borderColor: selectedSubject === subject.name ? subject.color : undefined,
              boxShadow: selectedSubject === subject.name ? `0 10px 15px -3px ${subject.color}20` : undefined
            }}
          >
            {subject.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <div className="p-1">
            <h2 className="text-3xl font-black mb-2 flex items-center">
              <span className="w-3 h-8 mr-4 rounded-full" style={{ backgroundColor: currentSubjectData.color }} />
              {currentSubjectData.name} Syllabus
            </h2>
            <p className="text-[#141414]/60 max-w-xl">
              Master these core topics designed specifically for the CUET {currentSubjectData.name} section.
            </p>
          </div>

          <div className="space-y-4 pt-4">
            {currentSubjectData.topics.map((topic, idx) => (
              <TopicCard 
                key={topic.id} 
                topic={{...topic, isCompleted: completedTopics.includes(topic.id)}} 
                index={idx} 
                color={currentSubjectData.color}
                isNoteSaved={isNoteSaved(selectedSubject, topic.title)}
                isNotesDisabled={isScienceSubject}
                onQuiz={() => onStartQuiz(selectedSubject, topic.title)}
                onNotes={() => onViewNotes(selectedSubject, topic.title)}
                onToggle={() => toggleTopicCompletion(topic.id)}
                isSubtopicNoteSaved={(sub) => isNoteSaved(selectedSubject, sub)}
                onSubtopicQuiz={(sub) => onStartQuiz(selectedSubject, sub)}
                onSubtopicNotes={(sub) => onViewNotes(selectedSubject, sub)}
              />
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white p-6 rounded-2xl border border-[#141414]/5 space-y-4 shadow-sm"
          >
            <h3 className="font-serif italic text-xl">Preparation Stats</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-[#141414]/5 p-4 rounded-xl">
                <span className="text-[10px] font-bold uppercase tracking-widest opacity-40">Topics Done</span>
                <div className="text-xl font-black">{completedTopics.length}/{INITIAL_SYLLABUS.reduce((acc, s) => acc + s.topics.length, 0)}</div>
              </div>
              <div className="bg-[#141414]/5 p-4 rounded-xl">
                <span className="text-[10px] font-bold uppercase tracking-widest opacity-40">Notes Saved</span>
                <div className="text-xl font-black">{savedNotes.size}</div>
              </div>
            </div>
          </motion.div>

          <div className="bg-[#141414] text-white p-6 rounded-2xl space-y-4 overflow-hidden relative">
             <div className="relative z-10 w-full">
              <h3 className="font-bold text-lg mb-4 flex items-center">
                 <Sparkles size={18} className="mr-2 text-[#F27D26]" /> Study Assistant
              </h3>
              <p className="text-sm opacity-60 leading-relaxed mb-4">
                Saved notes are highlighted in your syllabus for quick recall. Use them for last-minute revision.
              </p>
              <div className="flex items-center gap-2 text-[#F27D26] font-bold text-xs uppercase tracking-widest">
                <div className="w-2 h-2 rounded-full bg-[#F27D26] animate-pulse" />
                Active Learning Mode
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TopicCard({ 
  topic, 
  index, 
  color, 
  isNoteSaved,
  isNotesDisabled,
  onQuiz, 
  onNotes, 
  onToggle, 
  isSubtopicNoteSaved,
  onSubtopicQuiz,
  onSubtopicNotes 
}: { 
  topic: Topic, 
  index: number, 
  color: string, 
  isNoteSaved: boolean,
  isNotesDisabled: boolean,
  onQuiz: () => void, 
  onNotes: () => void, 
  onToggle: () => void, 
  isSubtopicNoteSaved: (sub: string) => boolean,
  onSubtopicQuiz: (sub: string) => void,
  onSubtopicNotes: (sub: string) => void
}) {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="bg-white rounded-2xl border border-[#141414]/10 shadow-sm overflow-hidden"
    >
      <div 
        className="p-5 flex items-center justify-between cursor-pointer hover:bg-[#141414]/5 transition-colors"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center space-x-4">
          <div 
            onClick={(e) => { e.stopPropagation(); onToggle(); }}
            className={`transition-colors cursor-pointer ${topic.isCompleted ? 'text-green-500' : 'text-[#141414]/20 hover:text-[#141414]/40'}`}
          >
            {topic.isCompleted ? <CheckCircle2 size={24} /> : <Circle size={24} />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-lg">{topic.title}</h4>
              {isNoteSaved && <Sparkles className="w-4 h-4 text-[#F27D26]" />}
            </div>
            <p className="text-xs opacity-50">{topic.description}</p>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          {!isNotesDisabled && (
            <button 
              onClick={(e) => { e.stopPropagation(); onNotes(); }}
              className={`p-2 rounded-lg transition-colors ${isNoteSaved ? 'bg-indigo-50 text-indigo-600' : 'hover:bg-[#141414]/10 text-[#141414]/60'}`}
            >
              <FileText size={18} />
            </button>
          )}
          <button 
            onClick={(e) => { e.stopPropagation(); onQuiz(); }}
            className="p-2 hover:bg-[#141414] hover:text-white rounded-lg text-[#141414]/60 transition-all"
          >
            <PenTool size={18} />
          </button>
          <motion.div animate={{ rotate: isOpen ? 90 : 0 }}>
            <ChevronRight size={20} className="opacity-40" />
          </motion.div>
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="overflow-hidden bg-[#141414]/5 px-5 py-4 border-t border-[#141414]/10"
          >
            <div className="space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-widest mb-3 flex items-center gap-2">
                <BookOpen size={12} className="text-[#F27D26]" />
                Detailed Chapters
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {topic.subtopics?.map((sub, sidx) => {
                  const saved = isSubtopicNoteSaved(sub);
                  return (
                    <div 
                      key={sidx} 
                      className={`flex flex-col p-4 rounded-2xl bg-white border transition-all group relative overflow-hidden ${
                        saved ? 'border-indigo-200 shadow-sm' : 'border-[#141414]/5 hover:border-[#141414]/10'
                      }`}
                    >
                      <div className="flex flex-col h-full relative z-10">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-2">
                            <div className={`w-1.5 h-1.5 rounded-full ${saved ? 'bg-indigo-500' : 'bg-[#141414]/20'} transition-colors`} />
                            <span className="font-bold text-sm leading-tight">{sub}</span>
                            {saved && <CheckCircle2 className="w-3 h-3 text-indigo-600" />}
                          </div>
                        </div>
                        
                        <div className="mt-auto flex gap-2">
                          <button 
                            onClick={() => onSubtopicQuiz(sub)}
                            className="flex-1 text-[10px] font-bold uppercase tracking-wider py-2 rounded-xl bg-[#141414] text-white hover:bg-black transition-all"
                          >
                            Practice
                          </button>
                          {!isNotesDisabled && (
                            <button 
                              onClick={() => onSubtopicNotes(sub)}
                              className={`flex-1 text-[10px] font-bold uppercase tracking-wider py-2 rounded-xl border transition-all ${
                                saved ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-[#141414]/10 text-[#141414]'
                              }`}
                            >
                               {saved ? 'Recall Notes' : 'Get Notes'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
