import React from 'react';
import { motion } from 'motion/react';
import { getRecentCurrentAffairs } from '../services/geminiService';
import { Globe, Calendar, ArrowUpRight, Loader2, RefreshCcw, Info, Download, BookmarkPlus, CheckCircle2 } from 'lucide-react';
import { Subject } from '../types';
import { db, auth } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs, limit } from 'firebase/firestore';

interface NewsViewProps {
  onStartQuiz: (subject: Subject, topic: string) => void;
}

export default function NewsView({ onStartQuiz }: NewsViewProps) {
  const [loading, setLoading] = React.useState(true);
  const [articles, setArticles] = React.useState<{ title: string; content: string; date: string }[]>([]);
  const [savedIds, setSavedIds] = React.useState<Set<number>>(new Set());
  const [savingId, setSavingId] = React.useState<number | null>(null);

  const fetchNews = async () => {
    setLoading(true);
    const data = await getRecentCurrentAffairs();
    setArticles(data);
    setSavedIds(new Set());

    // Auto-save to library
    if (auth.currentUser && data.length > 0) {
      try {
        const libraryRef = collection(db, 'users', auth.currentUser.uid, 'library');
        for (let i = 0; i < data.length; i++) {
          // Quick check to see if this title was already saved to avoid duplicates
          const q = query(
            libraryRef,
            where('title', '==', data[i].title),
            where('type', '==', 'article'),
            limit(1)
          );
          const existing = await getDocs(q);
          
          if (existing.empty) {
            await addDoc(libraryRef, {
              type: 'article',
              title: data[i].title,
              content: data[i].content,
              subject: 'General Knowledge',
              topic: 'Current Affairs',
              savedAt: serverTimestamp()
            });
          }
          setSavedIds(prev => new Set(prev).add(i));
        }
      } catch (error) {
        console.error("Error auto-saving news:", error);
      }
    }
    setLoading(false);
  };

  const handleDownload = (article: { title: string; content: string; date: string }) => {
    const blob = new Blob([`# ${article.title}\n\nDate: ${article.date}\n\n${article.content}`], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CUET_News_${article.title.replace(/\s+/g, '_')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveToLibrary = async (idx: number, article: { title: string; content: string; date: string }) => {
    if (!auth.currentUser || savingId !== null) return;
    setSavingId(idx);
    try {
      await addDoc(collection(db, 'users', auth.currentUser.uid, 'library'), {
        type: 'article',
        title: article.title,
        content: article.content,
        subject: 'General Knowledge',
        topic: 'Current Affairs',
        savedAt: serverTimestamp()
      });
      setSavedIds(prev => new Set(prev).add(idx));
    } catch (error) {
      console.error("Error saving news to library:", error);
    } finally {
      setSavingId(null);
    }
  };

  React.useEffect(() => {
    fetchNews();
  }, []);

  return (
    <div className="space-y-10">
      <header className="flex flex-col md:flex-row md:items-end justify-between border-b border-[#141414]/10 pb-8 gap-6">
        <div className="space-y-2">
          <div className="flex items-center space-x-2 text-[#F27D26]">
            <Globe size={18} />
            <span className="text-[10px] font-bold uppercase tracking-widest">Comprehensive Coverage</span>
          </div>
          <h2 className="text-4xl font-black">Global Current Affairs</h2>
          <p className="text-[#141414]/60 max-w-lg">Comprehensive daily updates across National & International politics, economy, science, sports, and culture for CUET 2026.</p>
        </div>
        <button 
          onClick={fetchNews}
          disabled={loading}
          className="flex items-center px-6 py-3 h-fit bg-white border border-[#141414]/10 rounded-xl font-bold hover:bg-[#141414]/5 transition-all text-sm disabled:opacity-50"
        >
          <RefreshCcw size={16} className={`mr-2 ${loading ? 'animate-spin' : ''}`} /> Sync Updates
        </button>
      </header>

      {loading ? (
        <div className="h-[40vh] flex flex-col items-center justify-center space-y-4">
          <Loader2 size={40} className="animate-spin text-[#141414]/40" />
          <p className="font-bold opacity-40">Retrieving today's key events...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {articles.map((article, idx) => (
            <motion.article 
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="bg-white p-8 rounded-3xl border border-[#141414]/5 shadow-sm group hover:border-[#141414]/20 transition-all flex flex-col relative"
            >
              <div className="absolute top-0 right-0 p-8 opacity-0 group-hover:opacity-100 transition-opacity">
                <ArrowUpRight size={24} className="text-[#F27D26]" />
              </div>
              
              <div className="flex items-center space-x-3 mb-6">
                <Calendar size={14} className="opacity-40" />
                <span className="text-xs font-mono font-bold opacity-40">{article.date}</span>
                <span className="px-2 py-0.5 bg-[#F27D26]/10 text-[#F27D26] text-[10px] font-bold uppercase rounded-full">Relevant for GK</span>
              </div>
              
              <h3 className="text-xl font-bold mb-4 pr-8 transition-colors">
                {article.title}
              </h3>
              
              <p className="text-sm leading-relaxed opacity-60 flex-1 mb-6">
                {article.content}
              </p>

              <div className="pt-6 border-t border-[#141414]/5 flex items-center justify-between">
                <div className="flex items-center text-[10px] font-bold uppercase tracking-widest text-[#141414]/40">
                  <Info size={12} className="mr-2" /> Fact-Check Summary
                </div>
                <div className="flex space-x-2">
                  <button 
                    onClick={() => handleSaveToLibrary(idx, article)}
                    disabled={savedIds.has(idx) || savingId === idx}
                    className={`p-2 rounded-lg transition-all ${
                      savedIds.has(idx) 
                        ? 'text-emerald-500 bg-emerald-50' 
                        : 'text-[#141414]/40 hover:text-[#141414] hover:bg-[#141414]/5'
                    }`}
                    title="Save to Library"
                  >
                    {savedIds.has(idx) ? <CheckCircle2 size={16} /> : <BookmarkPlus size={16} className={savingId === idx ? 'animate-pulse' : ''} />}
                  </button>
                  <button 
                    onClick={() => handleDownload(article)}
                    className="p-2 text-[#141414]/40 hover:text-[#141414] hover:bg-[#141414]/5 rounded-lg transition-all"
                    title="Download Markdown"
                  >
                    <Download size={16} />
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="md:col-span-2 bg-[#141414] text-white p-8 rounded-[2rem] flex flex-col md:flex-row items-center gap-8 overflow-hidden relative"
          >
            <div className="flex-1 space-y-4 relative z-10">
              <h3 className="text-2xl font-black">Ready to test these facts?</h3>
              <p className="opacity-60 text-sm">Our AI can instantly generate a current affairs trivia set based on these updates to see how much you remembered.</p>
              <button 
                onClick={() => onStartQuiz('GK', 'Recent Current Affairs')}
                className="px-8 py-3 bg-[#F27D26] text-white rounded-xl font-bold hover:scale-105 transition-all text-sm"
              >
                Generate Trivia Quiz
              </button>
            </div>
            <div className="w-full md:w-64 h-40 bg-white/5 rounded-2xl flex items-center justify-center p-8 relative z-10">
               <Globe size={100} className="text-[#F27D26] opacity-30 animate-pulse" />
            </div>
            {/* Background design */}
            <div className="absolute -left-12 -bottom-12 w-48 h-48 bg-[#F27D26]/20 rounded-full blur-3xl" />
          </motion.div>
        </div>
      )}
    </div>
  );
}
