import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { generateRevisionNotes } from '../services/geminiService';
import { Subject } from '../types';
import { INITIAL_SYLLABUS } from '../constants';
import { FileText, Download, Loader2, Sparkles, AlertCircle, ChevronLeft, ShieldAlert, BookmarkPlus, CheckCircle2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs, limit } from 'firebase/firestore';

interface NotesViewProps {
  initialSubject?: Subject;
  initialTopic?: string;
}

export default function NotesView({ initialSubject, initialTopic }: NotesViewProps) {
  const [selectedSubject, setSelectedSubject] = React.useState<Subject>(initialSubject || 'GK');
  const [selectedTopic, setSelectedTopic] = React.useState<string>(initialTopic || 'Indian Constitution');
  const [notes, setNotes] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const subjects = INITIAL_SYLLABUS;
  const currentSubjectTopics = subjects.find(s => s.name === selectedSubject)?.topics || [];

  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  const handleGenerate = async () => {
    if (selectedSubject === 'Physics' || selectedSubject === 'Chemistry') {
      setErrorMsg("AI note generation for technical science subjects is currently restricted to ensure maximum precision. We recommend referring to your Class 12 NCERT textbook for these foundational concepts to avoid any symbol inaccuracies.");
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    setSaved(false);
    
    // Check if notes already exist in library
    if (auth.currentUser) {
      try {
        const q = query(
          collection(db, 'users', auth.currentUser.uid, 'library'),
          where('type', '==', 'note'),
          where('subject', '==', selectedSubject),
          where('topic', '==', selectedTopic),
          limit(1)
        );
        const querySnapshot = await getDocs(q);
        if (!querySnapshot.empty) {
          const existingNote = querySnapshot.docs[0].data();
          setNotes(existingNote.content);
          setSaved(true);
          setLoading(false);
          return;
        }
      } catch (error) {
        console.error("Error checking cache:", error);
      }
    }

    try {
      const content = await generateRevisionNotes(selectedSubject, selectedTopic);
      if (content.startsWith("Target Rate Limit") || content.startsWith("Generation Error")) {
        setErrorMsg(content);
        setNotes(null);
      } else {
        setNotes(content);
        // Automatically save to user revision library if logged in
        if (auth.currentUser) {
          setIsSaving(true);
          try {
            await addDoc(collection(db, 'users', auth.currentUser.uid, 'library'), {
              type: 'note',
              title: `${selectedSubject}: ${selectedTopic}`,
              content: content,
              subject: selectedSubject,
              topic: selectedTopic,
              savedAt: serverTimestamp()
            });
            setSaved(true);
          } catch (error) {
            console.error("Error auto-saving note to library:", error);
          } finally {
            setIsSaving(false);
          }
        }
      }
    } catch (err) {
      setErrorMsg("Failed to connect to study assistant. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    if (initialTopic) {
      handleGenerate();
    }
  }, [initialSubject, initialTopic]);

  const handleDownload = () => {
    if (!notes) return;
    const blob = new Blob([notes], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CUET_Notes_${selectedSubject}_${selectedTopic.replace(/\s+/g, '_')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveToLibrary = async () => {
    if (!notes || !auth.currentUser || isSaving) return;
    setIsSaving(true);
    try {
      await addDoc(collection(db, 'users', auth.currentUser.uid, 'library'), {
        type: 'note',
        title: `${selectedSubject}: ${selectedTopic}`,
        content: notes,
        subject: selectedSubject,
        topic: selectedTopic,
        savedAt: serverTimestamp()
      });
      setSaved(true);
    } catch (error) {
      console.error("Error saving to library:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-[#141414]/10">
        <div className="space-y-1">
          <h2 className="text-3xl font-black">Revision Library</h2>
          <p className="text-[#141414]/60">Generate high-yield notes tailored for the CUET {selectedSubject} syllabus.</p>
        </div>
        
        {notes && (
          <div className="flex space-x-3">
             <button 
              onClick={() => { setNotes(null); }}
              className="flex items-center px-6 py-3 bg-white border border-[#141414]/10 rounded-xl font-bold hover:bg-[#141414]/5 transition-all text-sm"
            >
              <ChevronLeft size={18} className="mr-2" /> New Topic
            </button>
            <button 
              onClick={handleSaveToLibrary}
              disabled={isSaving || saved}
              className={`flex items-center px-6 py-3 rounded-xl font-bold transition-all text-sm border ${
                saved 
                  ? 'bg-emerald-50 border-emerald-100 text-emerald-600' 
                  : 'bg-white border-[#141414]/10 hover:border-[#141414] text-[#141414]'
              }`}
            >
              {saved ? (
                <><CheckCircle2 size={18} className="mr-2" /> Saved</>
              ) : (
                <><BookmarkPlus size={18} className={`mr-2 ${isSaving ? 'animate-pulse' : ''}`} /> {isSaving ? 'Saving...' : 'Save to Library'}</>
              )}
            </button>
            <button 
              onClick={handleDownload}
              className="flex items-center px-6 py-3 bg-[#141414] text-white rounded-xl font-bold hover:scale-105 transition-all text-sm shadow-lg shadow-[#141414]/20"
            >
              <Download size={18} className="mr-2" /> Download MD
            </button>
          </div>
        )}
      </div>

      <AnimatePresence mode="wait">
        {!notes ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="max-w-3xl mx-auto space-y-12 py-12"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Previous inputs... */}
              <div className="space-y-4">
                <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">Section 01: Subject</label>
                <div className="flex flex-wrap gap-2">
                  {subjects.map(s => (
                    <button
                      key={s.name}
                      onClick={() => {
                        setSelectedSubject(s.name);
                        setSelectedTopic(s.topics[0]?.title || '');
                      }}
                      className={`px-4 py-2 rounded-lg text-sm font-bold border-2 transition-all ${
                        selectedSubject === s.name ? 'bg-[#141414] text-white border-[#141414]' : 'bg-white border-[#141414]/10 hover:border-[#141414]'
                      }`}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">Section 02: Targeted Topic</label>
                <select 
                  value={selectedTopic}
                  onChange={(e) => setSelectedTopic(e.target.value)}
                  className="w-full p-4 bg-white border-2 border-[#141414]/10 rounded-xl font-bold outline-none focus:border-[#F27D26] transition-colors"
                >
                  {currentSubjectTopics.map(t => (
                    <option key={t.id} value={t.title}>{t.title}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Featured Collections */}
            <div className="space-y-4">
              <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">Section 03: High-Yield Collections</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { title: 'The Preamble Deep-Dive', sub: 'GK', topic: 'Indian Constitution' },
                  { title: 'Genetic Engineering Pro', sub: 'Biology', topic: 'Biotechnology' },
                  { title: 'Tenses & Connectors', sub: 'English', topic: 'Applied Grammar' },
                ].map((item) => (
                  <button
                    key={item.title}
                    onClick={() => {
                      setSelectedSubject(item.sub as Subject);
                      setSelectedTopic(item.topic);
                      handleGenerate();
                    }}
                    className="p-5 bg-white border border-[#141414]/10 rounded-2xl text-left hover:border-[#F27D26] hover:shadow-md transition-all group"
                  >
                    <div className="text-[10px] font-bold uppercase text-[#F27D26] mb-1">{item.sub}</div>
                    <div className="font-bold group-hover:text-[#141414]">{item.title}</div>
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <div className="bg-red-50 border border-red-100 p-6 rounded-2xl flex items-start space-x-4 animate-shake">
                <ShieldAlert className="text-red-500 mt-1 shrink-0" />
                <div className="space-y-1">
                  <h4 className="font-bold text-red-900">Study Guide Interrupted</h4>
                  <p className="text-sm text-red-700/80">{errorMsg}</p>
                </div>
              </div>
            )}

            <div className="text-center pt-8">
              <button
                disabled={loading}
                onClick={handleGenerate}
                className="group relative inline-flex items-center px-12 py-5 bg-[#141414] text-white rounded-2xl font-black text-xl hover:scale-105 transition-all disabled:opacity-50 disabled:scale-100"
              >
                {loading ? (
                  <>
                    <Loader2 size={24} className="mr-3 animate-spin" /> Analyzing Concepts...
                  </>
                ) : (
                  <>
                    Generate Study Material <Sparkles size={24} className="ml-3 text-[#F27D26]" />
                  </>
                )}
                <div className="absolute -inset-1 bg-[#F27D26] rounded-2xl blur opacity-20 group-hover:opacity-40 transition" />
              </button>
              <p className="mt-6 text-xs italic opacity-40 flex items-center justify-center">
                <AlertCircle size={14} className="mr-2" /> AI will structure these notes according to the NTA CUET syllabus guidelines.
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="max-w-4xl mx-auto"
          >
            <div className="bg-white p-12 rounded-[2rem] border border-[#141414]/10 shadow-sm relative overflow-hidden">
               {/* Watermark style decoration */}
               <div className="absolute top-8 right-8 text-[120px] font-black opacity-[0.02] text-[#141414] rotate-12 pointer-events-none">
                  {selectedSubject}
               </div>

              <div className="markdown-body">
                 <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex]}>
                    {`# CUET Revision: ${selectedTopic}\n\n${notes}`}
                 </ReactMarkdown>
              </div>
              
              <div className="mt-12 pt-8 border-t border-[#141414]/5 flex justify-between items-center text-[10px] font-bold uppercase tracking-widest opacity-30">
                <span>Subject: {selectedSubject} Preparation 2026</span>
                <span>Generated by CUET Prep Master AI</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
