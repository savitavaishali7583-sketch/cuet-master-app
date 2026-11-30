import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { db, auth } from '../lib/firebase';
import { collection, query, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { FolderDown, FileText, Globe, Trash2, Download, Search, Loader2, Sparkles, ExternalLink, BookOpen, History, CheckCircle2, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';

interface LibraryItem {
  id: string;
  type: 'note' | 'article' | 'mock-test' | 'quiz-result';
  subtype?: 'PYQ' | 'Mock';
  title: string;
  content?: string;
  subject?: string;
  topic?: string;
  savedAt?: any;
  timestamp?: any;
  score?: number;
  totalQuestions?: number;
  correctCount?: number;
  percentage?: number;
  questions?: any[];
  answers?: Record<number, number>;
}

export default function LibraryView() {
  const [items, setItems] = React.useState<LibraryItem[]>([]);
  const [quizAttempts, setQuizAttempts] = React.useState<LibraryItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedItem, setSelectedItem] = React.useState<LibraryItem | null>(null);
  const [activeSubTab, setActiveSubTab] = React.useState<'saved' | 'history'>('saved');

  React.useEffect(() => {
    if (!auth.currentUser) return;

    // Fetch Library Items
    const qLib = query(
      collection(db, 'users', auth.currentUser.uid, 'library'),
      orderBy('savedAt', 'desc')
    );

    const unsubscribeLib = onSnapshot(qLib, (snapshot) => {
      const docs = snapshot.docs
        .map(doc => ({
          id: doc.id,
          ...doc.data()
        }))
        .filter((item: any) => !item.hiddenFromLibrary) as LibraryItem[];
      setItems(docs);
      if (activeSubTab === 'saved') setLoading(false);
    });

    // Fetch Quiz History
    const qQuiz = query(
      collection(db, 'users', auth.currentUser.uid, 'quizResults'),
      orderBy('timestamp', 'desc')
    );

    const unsubscribeQuiz = onSnapshot(qQuiz, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({
        id: doc.id,
        type: 'quiz-result',
        title: doc.data().topic,
        ...doc.data()
      })) as LibraryItem[];
      setQuizAttempts(docs);
      if (activeSubTab === 'history') setLoading(false);
      setLoading(false);
    });

    return () => {
      unsubscribeLib();
      unsubscribeQuiz();
    };
  }, [activeSubTab]);

  const handleDelete = async (e: React.MouseEvent, id: string, type: string) => {
    e.stopPropagation();
    if (!auth.currentUser) return;
    const collectionName = type === 'quiz-result' ? 'quizResults' : 'library';
    try {
      await deleteDoc(doc(db, 'users', auth.currentUser.uid, collectionName, id));
      if (selectedItem?.id === id) setSelectedItem(null);
    } catch (error) {
      console.error("Error deleting item:", error);
    }
  };

  const handleDownload = (item: LibraryItem) => {
    if (item.type === 'quiz-result') return;
    const blob = new Blob([item.content || ''], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CUET_${item.type === 'note' ? 'Notes' : 'News'}_${item.title.replace(/\s+/g, '_')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const currentList = activeSubTab === 'saved' ? items : quizAttempts;

  const filteredItems = currentList.filter(item => 
    item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.subject?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.topic?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getItemIcon = (type: string) => {
    switch (type) {
      case 'note': return <FileText className="w-5 h-5 text-blue-500" />;
      case 'article': return <Globe className="w-5 h-5 text-emerald-500" />;
      case 'mock-test': return <BookOpen className="w-5 h-5 text-purple-500" />;
      case 'quiz-result': return <History className="w-5 h-5 text-orange-500" />;
      default: return <FileText className="w-5 h-5 text-gray-500" />;
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex flex-col items-center justify-center space-y-4">
        <Loader2 size={40} className="animate-spin text-[#F27D26]" />
        <p className="font-bold opacity-40">Syncing your library...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20">
      <header className="flex flex-col md:flex-row md:items-end justify-between border-b border-[#141414]/10 pb-8 gap-6">
        <div className="space-y-2">
          <div className="flex items-center space-x-2 text-[#F27D26]">
            <FolderDown size={18} />
            <span className="text-[10px] font-bold uppercase tracking-widest">Offline Access Hub</span>
          </div>
          <h2 className="text-4xl font-black">{activeSubTab === 'saved' ? 'My Study Downloads' : 'Attempt History'}</h2>
          <p className="text-[#141414]/60 max-w-lg">
            {activeSubTab === 'saved' 
              ? 'Your personalized repository of AI-generated notes and mock papers.' 
              : 'Review your past quiz performances and master your weak areas.'}
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex p-1 bg-[#141414]/5 rounded-xl self-start md:self-end">
            <button 
              onClick={() => { setActiveSubTab('saved'); setSelectedItem(null); }}
              className={`px-4 py-2 rounded-lg text-xs font-black transition-all ${activeSubTab === 'saved' ? 'bg-[#141414] text-white shadow-lg' : 'text-[#141414]/40 hover:text-[#141414]'}`}
            >
              SAVED CONTENT
            </button>
            <button 
              onClick={() => { setActiveSubTab('history'); setSelectedItem(null); }}
              className={`px-4 py-2 rounded-lg text-xs font-black transition-all ${activeSubTab === 'history' ? 'bg-[#141414] text-white shadow-lg' : 'text-[#141414]/40 hover:text-[#141414]'}`}
            >
              ATTEMPT HISTORY
            </button>
          </div>
          
          <div className="relative group w-full md:w-80">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 opacity-30 group-focus-within:opacity-100 transition-opacity" size={20} />
            <input 
              type="text"
              placeholder="Search topics..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-white border border-[#141414]/10 rounded-2xl outline-none focus:border-[#F27D26] transition-all font-medium"
            />
          </div>
        </div>
      </header>

      {currentList.length === 0 ? (
        <div className="bg-white p-20 rounded-[3rem] border border-[#141414]/5 text-center space-y-6">
          <div className="w-20 h-20 bg-[#F27D26]/10 text-[#F27D26] rounded-3xl flex items-center justify-center mx-auto mb-4">
            <Sparkles size={40} />
          </div>
          <div className="space-y-2">
            <h3 className="text-2xl font-black">No {activeSubTab === 'saved' ? 'saved items' : 'attempts'} yet</h3>
            <p className="text-[#141414]/40 max-w-xs mx-auto">
              {activeSubTab === 'saved' 
                ? 'Start generating notes or mock papers to build your library.' 
                : 'Take a practice quiz to see your history here.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* List */}
          <div className={selectedItem ? "lg:col-span-4 space-y-4 h-[calc(100vh-250px)] overflow-y-auto pr-2 scrollbar-hide" : "lg:col-span-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"}>
            {filteredItems.map((item) => (
              <motion.div
                layout
                key={item.id}
                onClick={() => setSelectedItem(item)}
                className={`p-6 bg-white rounded-2xl border transition-all cursor-pointer group relative overflow-hidden ${
                  selectedItem?.id === item.id 
                    ? 'border-[#F27D26] shadow-xl' 
                    : 'border-[#141414]/5 hover:border-[#141414]/20 shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-2 rounded-lg 
                    ${item.type === 'note' ? 'bg-blue-50 text-blue-500' : 
                      item.type === 'mock-test' ? 'bg-purple-50 text-purple-500' : 
                      item.type === 'quiz-result' ? 'bg-orange-50 text-orange-600' :
                      'bg-emerald-50 text-emerald-500'}`}>
                    {getItemIcon(item.type)}
                  </div>
                  <div className="flex space-x-2">
                    <button 
                      onClick={(e) => handleDelete(e, item.id, item.type)}
                      className="p-2 opacity-0 group-hover:opacity-100 text-red-500 hover:bg-red-50 rounded-lg transition-all"
                    >
                      <Trash2 size={16} />
                    </button>
                    {item.type !== 'quiz-result' && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleDownload(item); }}
                        className="p-2 opacity-0 group-hover:opacity-100 text-[#141414] hover:bg-[#141414]/5 rounded-lg transition-all"
                      >
                        <Download size={16} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    {item.subject && (
                      <span className="text-[10px] font-black uppercase tracking-widest opacity-40">{item.subject}</span>
                    )}
                    {item.percentage !== undefined && (
                      <span className={`text-[10px] font-black font-mono ${item.percentage >= 80 ? 'text-green-500' : 'text-orange-500'}`}>
                        {item.percentage}%
                      </span>
                    )}
                  </div>
                  <h4 className="font-bold text-lg leading-tight line-clamp-2">{item.title}</h4>
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-xs opacity-40 font-mono">
                      {item.type === 'quiz-result' 
                        ? (item.timestamp?.toDate ? format(item.timestamp.toDate(), 'PPP p') : 'Recently attempted')
                        : (item.savedAt?.toDate ? format(item.savedAt.toDate(), 'PPP') : 'Recently saved')}
                    </p>
                    {item.type === 'quiz-result' && !item.questions && (
                      <span className="text-[8px] font-bold bg-amber-50 text-amber-600 px-1.5 py-0.5 rounded border border-amber-100 uppercase tracking-tighter">No review data</span>
                    )}
                  </div>
                </div>

                {item.type === 'quiz-result' && (
                  <div className="mt-4 pt-4 border-t border-dashed border-gray-100 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <div className="text-xs font-black">{item.correctCount || (item as any).correct || 0}</div>
                      <div className="text-[8px] font-bold uppercase opacity-30">Right</div>
                    </div>
                    <div>
                      <div className="text-xs font-black">{(item.totalQuestions || (item as any).total || 0) - (item.correctCount || (item as any).correct || 0)}</div>
                      <div className="text-[8px] font-bold uppercase opacity-30">Wrong</div>
                    </div>
                    <div>
                      <div className="text-xs font-black">{item.score}</div>
                      <div className="text-[8px] font-bold uppercase opacity-30">Marks</div>
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>

          {/* Preview Panel */}
          <AnimatePresence>
            {selectedItem && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="lg:col-span-8 bg-white rounded-[2.5rem] border border-[#141414]/10 shadow-2xl overflow-hidden h-[calc(100vh-250px)] flex flex-col"
              >
                <div className="p-8 border-b border-[#141414]/5 flex items-center justify-between bg-[#F5F5F0]/30 shrink-0">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-[#141414]/5">
                        {selectedItem.type.replace('-', ' ')}
                      </span>
                      {selectedItem.subject && (
                         <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded bg-[#F27D26]/10 text-[#F27D26]">
                            {selectedItem.subject}
                         </span>
                      )}
                    </div>
                    <h3 className="text-xl font-black">{selectedItem.title}</h3>
                  </div>
                  <div className="flex space-x-2">
                    {selectedItem.type !== 'quiz-result' && (
                      <button 
                        onClick={() => handleDownload(selectedItem)}
                        className="p-3 bg-[#141414] text-white rounded-xl hover:scale-105 transition-all shadow-lg"
                      >
                        <Download size={20} />
                      </button>
                    )}
                    <button 
                      onClick={() => setSelectedItem(null)}
                      className="p-3 bg-white border border-[#141414]/10 rounded-xl hover:bg-[#141414]/5 transition-all"
                    >
                      <ExternalLink size={20} />
                    </button>
                  </div>
                </div>
                
                <div className="flex-1 overflow-y-auto p-12 custom-scrollbar">
                  {selectedItem.type === 'quiz-result' ? (
                    <div className="space-y-10">
                       {!selectedItem.questions ? (
                         <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 bg-gray-50 rounded-[2rem] border border-dashed border-gray-200">
                           <div className="p-4 bg-white rounded-full shadow-sm">
                             <AlertCircle className="text-amber-500" size={32} />
                           </div>
                           <div className="space-y-1">
                             <h4 className="font-black text-xl">Detailed Review Unavailable</h4>
                             <p className="text-sm text-gray-500 max-w-xs mx-auto">This attempt was recorded before the detailed breakdown feature was enabled. Only the summary score is available.</p>
                           </div>
                         </div>
                       ) : (
                         <>
                           <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6 bg-[#141414] text-white rounded-3xl">
                              <div>
                                <span className="block text-[8px] font-bold uppercase tracking-widest opacity-40 mb-1">Total Score</span>
                                <span className="text-2xl font-black">{selectedItem.score}</span>
                              </div>
                              <div>
                                <span className="block text-[8px] font-bold uppercase tracking-widest opacity-40 mb-1">Percentage</span>
                                <span className="text-2xl font-black">{selectedItem.percentage}%</span>
                              </div>
                              <div>
                                <span className="block text-[8px] font-bold uppercase tracking-widest opacity-40 mb-1">Accuracy</span>
                                <span className="text-2xl font-black">{Math.round(((selectedItem.correctCount || (selectedItem as any).correct || 0) / (selectedItem.totalQuestions || (selectedItem as any).total || 1)) * 100)}%</span>
                              </div>
                              <div>
                                <span className="block text-[8px] font-bold uppercase tracking-widest opacity-40 mb-1">Date</span>
                                <span className="text-xs font-bold block mt-2">{selectedItem.timestamp?.toDate ? format(selectedItem.timestamp.toDate(), 'dd MMM yyyy') : 'Recently'}</span>
                              </div>
                           </div>

                           <div className="space-y-8">
                              <h4 className="text-xl font-black flex items-center gap-2">
                                <Sparkles className="text-[#F27D26]" /> Question Breakdown
                              </h4>
                              {selectedItem.questions?.map((q, idx) => {
                                const userAns = selectedItem.answers?.[idx];
                                const isCorrect = userAns === q.correctAnswer;
                                const isUnattempted = userAns === undefined || userAns === null;
                                
                                return (
                                  <div key={idx} className={`p-8 rounded-3xl border ${isCorrect ? 'bg-green-50/30 border-green-200' : isUnattempted ? 'bg-slate-50 border-slate-200' : 'bg-red-50/30 border-red-200'}`}>
                                    <div className="flex items-center justify-between mb-6">
                                      <span className="text-xs font-black uppercase tracking-widest opacity-40">Question {idx + 1}</span>
                                      <span className={`text-[10px] font-bold uppercase px-3 py-1 rounded-full ${isCorrect ? 'bg-green-500 text-white' : isUnattempted ? 'bg-slate-400 text-white' : 'bg-red-500 text-white'}`}>
                                        {isCorrect ? 'Correct' : isUnattempted ? 'Unattempted' : 'Incorrect'}
                                      </span>
                                    </div>
                                    
                                    <div className="prose prose-slate max-w-none mb-8">
                                       <div className="text-lg font-bold text-gray-900 leading-snug">
                                         <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex]}>
                                            {q.question}
                                         </ReactMarkdown>
                                       </div>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                                      <div className={`p-4 rounded-2xl border ${isCorrect ? 'bg-green-100 border-green-200 text-green-800' : 'bg-white border-gray-100 opacity-70'}`}>
                                         <span className="block text-[8px] font-bold uppercase tracking-widest mb-1">Your response:</span>
                                         <span className="text-sm font-bold">
                                            {isUnattempted ? 'No answer' : `Option ${String.fromCharCode(65 + (userAns as number))}: ${q.options?.[userAns as number] || 'Error loading option'}`}
                                         </span>
                                      </div>
                                      <div className="p-4 rounded-2xl border bg-green-100 border-green-200 text-green-800">
                                         <span className="block text-[8px] font-bold uppercase tracking-widest mb-1">Correct key:</span>
                                         <span className="text-sm font-bold">
                                            Option {String.fromCharCode(65 + q.correctAnswer)}: {q.options?.[q.correctAnswer] || 'Error loading option'}
                                         </span>
                                      </div>
                                    </div>

                                    <div className="space-y-3">
                                       <div className="flex items-center gap-2 text-[#F27D26] font-black text-[10px] uppercase tracking-widest">
                                          <Sparkles size={14} /> Master Solution Logic
                                       </div>
                                       <div className="bg-white/60 p-6 rounded-2xl border border-black/5 text-sm leading-relaxed prose prose-sm max-w-none italic">
                                          <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex]}>
                                             {q.explanation}
                                          </ReactMarkdown>
                                       </div>
                                    </div>
                                  </div>
                                );
                              })}
                           </div>
                         </>
                       )}
                    </div>
                  ) : (
                    <div className="prose prose-slate prose-lg max-w-none">
                       <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex]}>
                          {selectedItem.content || ''}
                       </ReactMarkdown>
                    </div>
                  )}
                </div>

                <div className="p-6 bg-white border-t border-[#141414]/5 text-center shrink-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-30">
                    CUET MASTER • SECURE ARCHIVE • 2026
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
