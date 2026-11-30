import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LayoutDashboard, BookOpen, PenTool, Globe, FileText, FolderDown, Settings, Menu, X } from 'lucide-react';
import Logo from './Logo';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function Layout({ children, activeTab, setActiveTab }: LayoutProps) {
  const [isSidebarOpen, setSidebarOpen] = React.useState(true);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'subjects', label: 'Subjects', icon: BookOpen },
    { id: 'quiz', label: 'Practice Quiz', icon: PenTool },
    { id: 'news', label: 'Current Affairs', icon: Globe },
    { id: 'notes', label: 'Revision Notes', icon: FileText },
    { id: 'mock-tests', label: 'Mock Test Hub', icon: BookOpen },
    { id: 'library', label: 'My Library', icon: FolderDown },
    { id: 'settings', label: 'Syllabus', icon: Settings },
  ];

  return (
    <div className="flex h-screen bg-[#F5F5F0] text-[#141414] font-sans overflow-hidden">
      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: isSidebarOpen ? 280 : 88 }}
        className="bg-white border-r border-[#141414]/10 h-full flex flex-col z-20 shadow-sm"
      >
        <div className="p-6 flex items-center justify-between">
          <Logo collapsed={!isSidebarOpen} />
          {isSidebarOpen && (
            <button 
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 hover:bg-[#141414]/5 rounded-lg transition-colors ml-2"
            >
              <X size={18} />
            </button>
          )}
          {!isSidebarOpen && (
            <button 
              onClick={() => setSidebarOpen(true)}
              className="absolute -right-3 top-20 w-6 h-6 bg-[#141414] text-white rounded-full flex items-center justify-center shadow-lg group"
            >
              <Menu size={12} className="group-hover:scale-125 transition-transform" />
            </button>
          )}
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center p-3 rounded-lg transition-all ${
                activeTab === item.id
                  ? 'bg-[#141414] text-white shadow-md'
                  : 'text-[#141414]/60 hover:bg-[#141414]/5 hover:text-[#141414]'
              }`}
            >
              <item.icon size={20} strokeWidth={activeTab === item.id ? 2.5 : 2} />
              {isSidebarOpen && (
                <motion.span
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="ml-3 font-medium text-sm"
                >
                  {item.label}
                </motion.span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-6 border-t border-[#141414]/5">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-full bg-[#141414] flex items-center justify-center text-white font-bold text-xs">
              RK
            </div>
            {isSidebarOpen && (
              <div className="flex flex-col">
                <span className="text-xs font-bold uppercase tracking-widest opacity-40">Aspirant</span>
                <span className="text-xs font-semibold">User</span>
              </div>
            )}
          </div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto relative">
        <header className="sticky top-0 bg-[#F5F5F0]/80 backdrop-blur-md z-10 px-8 py-4 border-b border-[#141414]/5 flex justify-between items-center">
          <h1 className="text-sm font-bold uppercase tracking-[0.2em] opacity-40">
            {navItems.find(i => i.id === activeTab)?.label}
          </h1>
          <div className="text-xs font-mono bg-[#141414]/5 px-3 py-1 rounded-full border border-[#141414]/10">
            CUET 2026 PREP
          </div>
        </header>

        <div className="p-8 max-w-7xl mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
