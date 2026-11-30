import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, FileText, Download, Loader2, Sparkles, AlertCircle, ChevronLeft, ChevronRight, BookmarkPlus, CheckCircle2, History, ShieldCheck, Printer } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { generateMockPaper } from '../services/geminiService';
import { Subject } from '../types';
import { format } from 'date-fns';

interface MockPaper {
  id: string;
  title: string;
  subject: Subject;
  type: 'mock-test';
  subtype?: string;
  content: string;
  savedAt: any;
  hiddenFromLibrary?: boolean;
}

const SUBJECTS: Subject[] = ['GK', 'English', 'Physics', 'Biology', 'Chemistry'];

export default function MockTestView() {
  const [selectedSubject, setSelectedSubject] = React.useState<Subject>('GK');
  const [loading, setLoading] = React.useState(false);
  const [paper, setPaper] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [expandedSubjects, setExpandedSubjects] = React.useState<Record<string, boolean>>({});
  const [allPapers, setAllPapers] = React.useState<MockPaper[]>([]);

  const toggleSubject = (s: string) => {
    setExpandedSubjects(prev => ({ ...prev, [s]: !prev[s] }));
  };

  // Fetch ALL papers for the subject vault
  const fetchAllPapers = React.useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      const q = query(
        collection(db, 'users', auth.currentUser.uid, 'library'),
        where('type', '==', 'mock-test'),
        orderBy('savedAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const items = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as MockPaper[];
      setAllPapers(items);
    } catch (error) {
      console.error("Error fetching vault:", error);
    }
  }, []);

  React.useEffect(() => {
    fetchAllPapers();
  }, [fetchAllPapers, saved]);

  const fetchPaper = async (subject: Subject, forceNew = false) => {
    setLoading(true);
    setErrorMsg(null);
    setSaved(false);
    
    // Check if we should use existing (offline mode)
    if (!forceNew && auth.currentUser) {
      const existing = allPapers.find(p => p.subject === subject);
      if (existing) {
        setPaper(existing.content);
        setSaved(true);
        setLoading(false);
        return;
      }
    }

    try {
      const content = await generateMockPaper(subject, 'Mock');
      if (content.startsWith("Target Rate Limit") || content.startsWith("Generation Error")) {
        setErrorMsg(content);
        setPaper(null);
      } else {
        setPaper(content);
        if (auth.currentUser) {
          await addDoc(collection(db, 'users', auth.currentUser.uid, 'library'), {
            type: 'mock-test',
            subtype: 'Mock',
            subject,
            title: `Full Mock Paper: ${subject} (${new Date().toLocaleDateString()})`,
            content,
            savedAt: serverTimestamp(),
            hiddenFromLibrary: true // User requested to keep it only in Mock Test Hub section
          });
          setSaved(true);
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const groupedPapers = React.useMemo(() => {
    const groups: { [key in Subject]?: MockPaper[] } = {};
    allPapers.forEach(p => {
      if (!groups[p.subject]) groups[p.subject] = [];
      groups[p.subject]!.push(p);
    });
    return groups;
  }, [allPapers]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 tracking-tight flex items-center gap-3">
            <BookOpen className="w-8 h-8 text-[#141414]" />
            Mock Test Hub
          </h1>
          <p className="text-gray-500 mt-2 text-sm">Official quality practice papers. Ready for print & offline recall.</p>
        </div>

        <div className="flex p-1 bg-gray-100 rounded-xl">
           <div className="px-6 py-2.5 bg-white text-black shadow-sm rounded-lg text-sm font-black uppercase tracking-widest">
            Full-Length Mock Papers
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar: Subject Wise Column */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2">
              <History size={14} /> Subject Wise Papers
            </h3>
            
            <div className="space-y-6">
              {SUBJECTS.map(s => (
                <div key={s} className="space-y-2">
                  <div className="flex items-center justify-between group/header cursor-pointer" onClick={() => toggleSubject(s)}>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-900">{s}</span>
                      <span className="text-[10px] bg-gray-100 px-2 py-0.5 rounded-md text-gray-500 font-bold">
                        {groupedPapers[s]?.length || 0}
                      </span>
                    </div>
                    {groupedPapers[s] && groupedPapers[s]!.length > 3 && (
                      <div className="p-1 rounded-md hover:bg-gray-100 transition-colors">
                        <ChevronRight 
                          size={14} 
                          className={`text-gray-400 transition-transform ${expandedSubjects[s] ? 'rotate-90' : ''}`} 
                        />
                      </div>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {groupedPapers[s]?.slice(0, expandedSubjects[s] ? undefined : 3).map(p => (
                      <button
                        key={p.id}
                        onClick={() => {
                           setPaper(p.content);
                           setSelectedSubject(s);
                           setSaved(true);
                        }}
                        className="w-full text-left p-3 rounded-xl bg-gray-50/50 hover:bg-indigo-50 border border-transparent hover:border-indigo-100 transition-all group"
                      >
                         <div className="text-[11px] font-medium text-gray-600 group-hover:text-indigo-700 line-clamp-1">{p.title}</div>
                         <div className="text-[9px] text-gray-400 mt-0.5">
                            {p.savedAt?.toDate ? format(p.savedAt.toDate(), 'dd MMM') : 'Just now'}
                         </div>
                      </button>
                    ))}
                    {(!groupedPapers[s] || groupedPapers[s]!.length === 0) && (
                      <div className="text-[10px] text-gray-400 italic py-2">No papers generated yet.</div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="lg:col-span-9 space-y-6">
          <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-2xl border border-gray-100 shadow-sm">
            {SUBJECTS.map((s) => (
              <button
                key={s}
                onClick={() => setSelectedSubject(s)}
                className={`px-5 py-2 rounded-xl text-sm font-medium transition-all ${
                  selectedSubject === s
                    ? 'bg-[#141414] text-white'
                    : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                }`}
              >
                {s}
              </button>
            ))}
            <div className="h-6 w-px bg-gray-200 mx-2" />
            <button
              onClick={() => fetchPaper(selectedSubject, true)}
              disabled={loading}
              className="px-6 py-2 bg-indigo-600 text-white rounded-xl text-sm font-bold hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2 shadow-lg shadow-indigo-100"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Generate Full 50-Q Mock
            </button>
          </div>

          <AnimatePresence mode="wait">
            {loading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-32 bg-white rounded-3xl border border-dashed border-gray-200"
              >
                 <Loader2 className="w-12 h-12 text-indigo-600 animate-spin mb-6" />
                 <h3 className="font-bold text-gray-900">NTA Pattern Sync in Progress</h3>
                 <p className="text-sm text-gray-500 mt-2">Formatting questions and scientific equations...</p>
              </motion.div>
            ) : errorMsg ? (
              <motion.div
                key="error"
                className="bg-red-50 border border-red-100 rounded-2xl p-12 text-center"
              >
                <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <h3 className="font-bold text-red-900">Generation Restricted</h3>
                <p className="text-red-700 mt-2 mb-8">{errorMsg}</p>
                <button
                  onClick={() => fetchPaper(selectedSubject, true)}
                  className="px-8 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700"
                >
                  Retry Fresh Launch
                </button>
              </motion.div>
            ) : paper ? (
              <motion.div
                key="content"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div id="exam-paper" className="bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden relative">
                  <div className="absolute top-0 right-0 p-8 opacity-10 flex flex-col items-end print:opacity-100">
                      <History className="w-12 h-12 text-black" />
                      <span className="text-xs font-bold font-mono mt-1 tracking-widest uppercase">CUET PREP HUB</span>
                  </div>
                  
                  <div className="p-12 md:p-16">
                    <div className="markdown-body prose prose-slate prose-lg max-w-none print:prose-sm">
                      <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex]}>
                        {paper}
                      </ReactMarkdown>
                    </div>
                  </div>

                  <div className="bg-gray-50 p-8 border-t border-gray-100 flex items-center justify-between print:hidden">
                    <div className="flex items-center gap-4">
                      <button 
                        onClick={handlePrint}
                        className="flex items-center gap-2 px-6 py-2 bg-[#141414] text-white rounded-xl font-bold text-sm hover:scale-105 transition-all"
                      >
                        <Printer size={16} /> Print for Offline Use
                      </button>
                      <span className="text-xs font-mono text-gray-400">Offline status: Paper Cached in Hub</span>
                    </div>
                    <div className="flex items-center gap-2 text-green-600 font-bold text-xs uppercase tracking-widest">
                       <ShieldCheck size={16} /> Verified CUET Standards
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                className="flex flex-col items-center justify-center py-40 bg-gray-50/50 rounded-3xl border-2 border-dashed border-gray-200"
              >
                 <div className="p-6 bg-white rounded-2xl shadow-sm mb-6">
                    <FileText size={40} className="text-gray-300" />
                 </div>
                 <h3 className="text-xl font-bold text-gray-900">Ready to Practice?</h3>
                 <p className="text-gray-500 mt-2 max-w-xs text-center text-sm">
                   Select a subject and generate a fresh paper or revisit your subject vault.
                 </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
