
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
  onTogglePageNav?: () => void;
  onSync?: () => void;
  onShare?: () => void;
}

const TopNav: React.FC<TopNavProps> = ({
  project,
  onBack,
  onToggleTheme,
  theme,
  searchQuery,
  onSearch,
  onToggleSidebar,
  onTogglePageNav,
  onSync,
  onShare
}) => {
  return (
    <header className="flex items-center justify-between px-4 md:px-8 py-3 bg-white dark:bg-[#09090b] border-b border-zinc-200 dark:border-zinc-800 sticky top-0 z-50 select-none">
      <div className="flex items-center gap-2 md:gap-6">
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
            src="logo-alternative.png"
            alt="CoVedA Logo"
            className="w-8 h-8 md:w-9 md:h-9 object-contain"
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
        </div>

        <button
          onClick={onToggleTheme}
          className="p-2 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 transition-all border border-transparent"
          title="Toggle Theme"
        >
          {theme === 'dark' ? (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41m12.72-12.72l-1.41 1.41" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z" />
            </svg>
          )}
        </button>

        <button
          onClick={onTogglePageNav}
          className="lg:hidden p-2 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 transition-all border border-transparent"
          title="Page Actions"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 12h9.75M10.5 18h9.75M3 6h3m-3 6h3m-3 6h3" />
          </svg>
        </button>

        <button
          onClick={onShare}
          className="p-2 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-500 dark:text-zinc-400 transition-all border border-transparent"
          title="Share Page"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
          </svg>
        </button>

        <button
          onClick={onSync}
          className="hidden sm:block bg-zinc-900 dark:bg-white text-white dark:text-black px-3 md:px-5 py-1.5 rounded text-[10px] md:text-xs font-black transition-all active:scale-95 border border-zinc-200 dark:border-zinc-800"
        >
          Sync
        </button>
      </div>
    </header>
  );
};

export default TopNav;
