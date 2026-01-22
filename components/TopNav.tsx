import React from 'react';
import { Project, SectionType } from '../types';

interface TopNavProps {
  project?: Project;
  activeSection?: SectionType;
  onBack?: () => void;
  onToggleTheme: () => void;
  theme: 'light' | 'dark';
  searchQuery: string;
  onSearch: (query: string) => void;
  onToggleSidebar?: () => void;
}

const TopNav: React.FC<TopNavProps> = ({ 
  project, 
  onBack, 
  onToggleTheme, 
  theme, 
  searchQuery, 
  onSearch,
  onToggleSidebar
}) => {
  return (
    <header className="flex items-center justify-between px-4 md:px-8 py-3 bg-white dark:bg-[#09090b] border-b border-zinc-200 dark:border-zinc-800 sticky top-0 z-50 select-none">
      <div className="flex items-center gap-2 md:gap-6">
        {/* Mobile Sidebar Toggle */}
        <button 
          onClick={onToggleSidebar}
          className="p-2 -ml-2 rounded md:hidden hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 transition-colors"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="flex items-center gap-2 md:gap-3 cursor-pointer group" onClick={onBack}>
          <img 
            src="https://copilot.microsoft.com/th/id/BCO.a81fc92a-d59d-4cb3-b2a4-711bc7a6d333.png" 
            alt="CoVedA Logo" 
            className="w-7 h-7 md:w-9 md:h-9 object-contain"
          />
          <div className="flex flex-col">
            <span className="text-sm md:text-lg font-black tracking-tighter text-[#00334E] dark:text-white leading-none">CoVedA</span>
            <span className="text-[7px] md:text-[9px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest mt-0.5">Knowledge Base</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        <div className="hidden lg:flex items-center bg-zinc-100 dark:bg-zinc-900 rounded px-4 py-1.5 w-72 border border-zinc-200 dark:border-zinc-800 focus-within:border-zinc-400 transition-colors">
          <svg className="w-3.5 h-3.5 text-zinc-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input 
            type="text" 
            placeholder="Filter docs..." 
            value={searchQuery}
            onChange={(e) => onSearch(e.target.value)}
            className="bg-transparent text-xs w-full focus:outline-none text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-500"
          />
          <kbd className="hidden sm:inline-block text-[9px] font-bold text-zinc-400 dark:text-zinc-600 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 px-1 py-0.5 rounded ml-2">⌘K</kbd>
        </div>

        <button 
          onClick={onToggleTheme}
          className="p-1.5 md:p-2 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 transition-colors border border-transparent"
          title="Toggle Theme"
        >
          {theme === 'dark' ? (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
            </svg>
          )}
        </button>
        <button className="bg-zinc-900 dark:bg-white text-white dark:text-black px-3 md:px-5 py-1.5 rounded text-[10px] md:text-xs font-black transition-all active:scale-95 border border-zinc-200 dark:border-zinc-800">
          Sync
        </button>
      </div>
    </header>
  );
};

export default TopNav;