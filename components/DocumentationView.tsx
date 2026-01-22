import React, { useState, useEffect, useRef, memo, useCallback } from 'react';
import { Project, SectionType, ContentPage, DocBlock, UserAccessLevel, ProjectSettings } from '../types';
import Sidebar from './Sidebar';
import TopNav from './TopNav';
import CodeBlock from './CodeBlock';
import { sanityService } from '../services/sanityService';

interface DocumentationViewProps {
  project: Project;
  onBack: () => void;
  onToggleTheme: () => void;
  theme: 'light' | 'dark';
}

// Sub-components moved outside to avoid re-renders causing focus loss
const BlockSettings = memo(({ 
  block, 
  onUpdateBlock, 
  onMoveBlock, 
  onDeleteBlock,
  isAdmin, 
  canEditThisBlock 
}: { 
  block: DocBlock; 
  onUpdateBlock: (id: string, updates: Partial<DocBlock>) => void;
  onMoveBlock: (id: string, direction: 'up' | 'down') => void;
  onDeleteBlock: (id: string) => void;
  isAdmin: boolean;
  canEditThisBlock: boolean;
}) => {
  const alignments = [
    { id: 'left', icon: 'M4 6h16M4 12h10M4 18h16' },
    { id: 'center', icon: 'M4 6h16M7 12h10M4 18h16' },
    { id: 'right', icon: 'M4 6h16M10 12h10|M4 18h16' },
  ];

  return (
    <div className="flex items-center gap-2 md:gap-4 mb-4 bg-zinc-50 dark:bg-zinc-900/50 p-1.5 md:p-2 rounded border border-zinc-200 dark:border-zinc-800 select-none w-fit">
      <div className="flex gap-1 border-r border-zinc-200 dark:border-zinc-800 pr-2">
        {alignments.map((a) => (
          <button
            key={a.id}
            type="button"
            disabled={!canEditThisBlock}
            onClick={() => onUpdateBlock(block.id, { align: a.id as any })}
            className={`p-1.5 rounded transition-colors ${block.align === a.id ? 'bg-zinc-200 dark:bg-zinc-800 text-[#00334E] dark:text-[#D4AF37]' : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'} disabled:opacity-30`}
            title={`Align ${a.id}`}
          >
            <svg className="w-3.5 h-3.5 md:w-4 md:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={a.icon} />
            </svg>
          </button>
        ))}
      </div>

      <div className="flex gap-1 border-r border-zinc-200 dark:border-zinc-800 pr-2">
        <button
          onClick={() => onMoveBlock(block.id, 'up')}
          className="p-1.5 rounded text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
          title="Move Up"
        >
          <svg className="w-3.5 h-3.5 md:w-4 md:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
        </button>
        <button
          onClick={() => onMoveBlock(block.id, 'down')}
          className="p-1.5 rounded text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
          title="Move Down"
        >
          <svg className="w-3.5 h-3.5 md:w-4 md:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
        </button>
      </div>

      <div className="flex gap-1">
        {isAdmin && (
          <button
            onClick={() => onUpdateBlock(block.id, { isLocked: !block.isLocked })}
            className={`p-1.5 rounded transition-colors ${block.isLocked ? 'text-red-500 bg-red-500/10' : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'}`}
            title={block.isLocked ? 'Unlock Section' : 'Lock Section'}
          >
            {block.isLocked ? (
              <svg className="w-3.5 h-3.5 md:w-4 md:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 00-2 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            ) : (
              <svg className="w-3.5 h-3.5 md:w-4 md:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 00-2 2z" /></svg>
            )}
          </button>
        )}
        <button
          onClick={() => onDeleteBlock(block.id)}
          disabled={block.isLocked && !isAdmin}
          className="p-1.5 rounded text-zinc-400 hover:text-red-500 transition-colors disabled:opacity-30"
          title="Delete Section"
        >
          <svg className="w-3.5 h-3.5 md:w-4 md:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
        </button>
      </div>
    </div>
  );
});

const ResizableBlock = ({ block, children, onUpdateBlock, canWrite, canEditThisBlock }: { block: DocBlock; children: React.ReactNode; onUpdateBlock: (id: string, updates: Partial<DocBlock>) => void; canWrite: boolean; canEditThisBlock: boolean }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const contentWrapperRef = useRef<HTMLDivElement>(null);
  const [isResizing, setIsResizing] = useState(false);
  const lastWidthRef = useRef<string>(block.width || '100%');

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing || !contentWrapperRef.current || !containerRef.current) return;
      const parentRect = containerRef.current.getBoundingClientRect();
      const mouseXRelative = e.clientX - parentRect.left;
      const widthPercent = Math.min(Math.max((mouseXRelative / parentRect.width) * 100, 5), 100);
      const newWidth = `${Math.round(widthPercent)}%`;
      contentWrapperRef.current.style.width = newWidth;
      lastWidthRef.current = newWidth;
    };
    const handleMouseUp = () => {
      if (isResizing) {
        setIsResizing(false);
        onUpdateBlock(block.id, { width: lastWidthRef.current });
      }
    };
    if (isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing, block.id, onUpdateBlock]);

  const getAlignClass = () => {
    if (block.align === 'center') return 'mx-auto';
    if (block.align === 'right') return 'ml-auto mr-0';
    return 'mr-auto ml-0';
  };

  return (
    <div ref={containerRef} className="w-full relative py-2">
      <div ref={contentWrapperRef} className={`relative group/media transition-none overflow-visible ${getAlignClass()}`} style={{ width: block.width || '100%', maxWidth: '100%' }}>
        {children}
        {canWrite && canEditThisBlock && (
          <div 
            onMouseDown={(e) => { e.preventDefault(); setIsResizing(true); }}
            className={`absolute -right-1 top-0 bottom-0 w-3 cursor-ew-resize bg-transparent hover:bg-[#D4AF37]/50 transition-colors z-40 group-hover/media:bg-[#D4AF37]/10 flex items-center justify-center`}
          >
             <div className={`w-[2px] h-10 bg-[#D4AF37] transition-opacity ${isResizing ? 'opacity-100' : 'opacity-0 group-hover/media:opacity-50'}`}></div>
          </div>
        )}
      </div>
    </div>
  );
};

const EmptyState = ({ onAdd, canWrite }: { onAdd: () => void; canWrite: boolean }) => (
  <div className="flex flex-col items-center justify-center py-24 px-6 text-center border border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-900/10">
    <div className="w-16 h-16 bg-[#00334E]/10 text-[#00334E] dark:text-[#D4AF37] dark:bg-[#D4AF37]/10 rounded-full flex items-center justify-center mb-6">
      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
    </div>
    <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2 tracking-tight">Expand the Lake</h3>
    <p className="text-sm text-slate-500 dark:text-zinc-500 max-w-sm mb-10 leading-relaxed font-medium">
      This workspace has no custom documentation pages yet. Start building your knowledge repository now.
    </p>
    {canWrite && (
      <button 
        onClick={onAdd}
        className="bg-[#00334E] dark:bg-white text-white dark:text-black px-8 py-3.5 rounded text-[11px] font-black uppercase tracking-widest transition-all active:scale-95 shadow-flat"
      >
        Create First Document
      </button>
    )}
  </div>
);

const DocumentationView: React.FC<DocumentationViewProps> = ({ project, onBack, onToggleTheme, theme }) => {
  const [activeSection, setActiveSection] = useState<SectionType>(project.id === 'setup-guide' ? 'setup' : 'dashboard');
  const [contentMap, setContentMap] = useState<Record<string, ContentPage>>({});
  const [isEditing, setIsEditing] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // History State
  const [historyStack, setHistoryStack] = useState<Record<string, ContentPage>[]>([]);
  const [redoStack, setRedoStack] = useState<Record<string, ContentPage>[]>([]);
  // Use ReturnType<typeof setTimeout> instead of NodeJS.Timeout for browser environments
  const historyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Security State
  const [accessLevel, setAccessLevel] = useState<UserAccessLevel>('none');
  const [wsSettings, setWsSettings] = useState<ProjectSettings>(project.settings || { isLocked: false });
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');

  const mainScrollRef = useRef<HTMLElement>(null);
  const DRAFT_KEY = `coveda_draft_${project.id}`;
  const SETTINGS_KEY = `coveda_settings_${project.id}`;
  const HISTORY_KEY = `coveda_history_${project.id}`;

  useEffect(() => {
    // Load Security Settings
    const savedSettings = localStorage.getItem(SETTINGS_KEY);
    const initialSettings = savedSettings ? JSON.parse(savedSettings) : (project.settings || { isLocked: false });
    setWsSettings(initialSettings);

    // Auto-auth logic
    if (!initialSettings.readPassword && !initialSettings.writePassword && !initialSettings.adminPassword) {
      setAccessLevel('admin');
    } else {
      const sessionAuth = sessionStorage.getItem(`coveda_auth_${project.id}`);
      if (sessionAuth) setAccessLevel(sessionAuth as UserAccessLevel);
    }

    const fetchDocs = async () => {
      setLoading(true);
      const docs = await sanityService.fetchProjectDocs(project.id);
      const defaultDocs: Record<string, ContentPage> = {
        dashboard: { 
          id: 'dashboard' as SectionType, 
          title: 'Introduction', 
          subtitle: 'Welcome to the CoVedA workspace.', 
          description: project.description || `Modern technical documentation designed for clarity and speed.`,
          blocks: [{ id: 'b1', type: 'text', heading: 'Abstract', content: project.description || 'Welcome to this workspace overview.', align: 'left', width: '100%', isLocked: true }]
        },
        quickstarts: {
          id: 'quickstarts' as SectionType,
          title: 'Quick Start Guide',
          subtitle: 'Initialize your knowledge lake in minutes.',
          description: '',
          blocks: [
            { id: 'b1', type: 'text', heading: 'Installation', content: 'Follow these steps to install the core CLI:\n\n> "The CoVedA core reference is used throughout for high-performance indexing."\n\n- Prerequisites:\n  - Node.js v20+\n  - Git\n- Steps:\n  - Clone repository\n  - Install dependencies', align: 'left', width: '100%' },
            { id: 'b2', type: 'code', content: 'git clone https://github.com/coveda/core\ncd coveda-core\nnpm install\nnpm start', align: 'left', width: '100%' }
          ]
        }
      };
      if (project.id === 'setup-guide') {
        defaultDocs.setup = {
          id: 'setup' as SectionType,
          title: 'Environment Setup',
          subtitle: 'Standard configuration for the workspace core.',
          description: '',
          blocks: [
            { id: 'b1', type: 'text', heading: 'System Requirements', content: 'Ensure you have Node.js v18+ and a stable internet connection. All project assets are synced via the CoVedA secure lake.', align: 'left', width: '100%' },
            { id: 'b2', type: 'code', content: '// config.json\n{\n  "version": "2.1.0",\n  "auth": "OAuth2",\n  "endpoint": "https://api.coveda.io/v1/sync"\n}', align: 'left', width: '100%' }
          ]
        };
      }
      const draft = localStorage.getItem(DRAFT_KEY);
      const initialMap = draft ? JSON.parse(draft) : { ...defaultDocs, ...docs };
      setContentMap(initialMap);

      // Load History
      const savedHistory = localStorage.getItem(HISTORY_KEY);
      if (savedHistory) {
        setHistoryStack(JSON.parse(savedHistory).history || []);
      }

      setLoading(false);
    };
    fetchDocs();
  }, [project.id, DRAFT_KEY, SETTINGS_KEY, HISTORY_KEY, project.settings, project.description]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => { if (entry.isIntersecting) setActiveBlockId(entry.target.id); });
      }, { root: mainScrollRef.current, rootMargin: '-10% 0px -70% 0px', threshold: 0 });
    const blocks = document.querySelectorAll('[data-block-id]');
    blocks.forEach((block) => observer.observe(block));
    return () => observer.disconnect();
  }, [activeSection, contentMap, loading]);

  const canWrite = (accessLevel === 'admin' || accessLevel === 'write') && !wsSettings.isLocked;
  const isAdmin = accessLevel === 'admin';

  const pushToHistory = useCallback((currentMap: Record<string, ContentPage>) => {
    setHistoryStack(prev => {
      const newStack = [...prev, currentMap].slice(-50); // Keep last 50 steps
      localStorage.setItem(HISTORY_KEY, JSON.stringify({ history: newStack }));
      return newStack;
    });
    setRedoStack([]); // Clear redo stack on new action
  }, [HISTORY_KEY]);

  const undo = () => {
    if (historyStack.length === 0) return;
    const previous = historyStack[historyStack.length - 1];
    setRedoStack(prev => [contentMap, ...prev]);
    setHistoryStack(prev => prev.slice(0, -1));
    setContentMap(previous);
    localStorage.setItem(DRAFT_KEY, JSON.stringify(previous));
  };

  const redo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[0];
    setHistoryStack(prev => [...prev, contentMap]);
    setRedoStack(prev => prev.slice(1));
    setContentMap(next);
    localStorage.setItem(DRAFT_KEY, JSON.stringify(next));
  };

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passwordInput === wsSettings.adminPassword) {
      setAccessLevel('admin');
      sessionStorage.setItem(`coveda_auth_${project.id}`, 'admin');
    } else if (passwordInput === wsSettings.writePassword) {
      setAccessLevel('write');
      sessionStorage.setItem(`coveda_auth_${project.id}`, 'write');
    } else if (passwordInput === wsSettings.readPassword) {
      setAccessLevel('read');
      sessionStorage.setItem(`coveda_auth_${project.id}`, 'read');
    } else {
      setAuthError('Invalid credentials for this lake.');
    }
    setPasswordInput('');
  };

  const handleUpdateSettings = (updates: Partial<ProjectSettings>) => {
    const newSettings = { ...wsSettings, ...updates };
    setWsSettings(newSettings);
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
  };

  const activePage = contentMap[activeSection];

  const updatePage = (updates: Partial<ContentPage>) => {
    if (!activePage) return;
    const oldMap = { ...contentMap };
    pushToHistory(oldMap);
    setContentMap(prev => ({ ...prev, [activeSection]: { ...prev[activeSection], ...updates } }));
  };

  const updateBlock = (blockId: string, updates: Partial<DocBlock>, isTextEdit: boolean = false) => {
    if (!activePage) return;
    
    // Check if the block is locked and the user is not an admin
    const targetBlock = activePage.blocks?.find(b => b.id === blockId);
    if (targetBlock?.isLocked && !isAdmin) return;

    // For text editing, we debounce the history push so we don't save every keypress
    if (isTextEdit) {
      if (historyTimeoutRef.current) clearTimeout(historyTimeoutRef.current);
      const oldMap = { ...contentMap };
      historyTimeoutRef.current = setTimeout(() => {
        pushToHistory(oldMap);
      }, 500);
    } else {
      pushToHistory({ ...contentMap });
    }

    const newBlocks = activePage.blocks?.map(b => b.id === blockId ? { ...b, ...updates } : b);
    setContentMap(prev => ({ 
      ...prev, 
      [activeSection]: { ...prev[activeSection], blocks: newBlocks } 
    }));
  };

  const handleMoveBlock = (blockId: string, direction: 'up' | 'down') => {
    if (!activePage || !activePage.blocks) return;
    const oldMap = { ...contentMap };
    const currentIndex = activePage.blocks.findIndex(b => b.id === blockId);
    if (currentIndex === -1) return;
    
    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (newIndex < 0 || newIndex >= activePage.blocks.length) return;
    
    pushToHistory(oldMap);
    const newBlocks = [...activePage.blocks];
    const [movedBlock] = newBlocks.splice(currentIndex, 1);
    newBlocks.splice(newIndex, 0, movedBlock);
    
    setContentMap(prev => ({
      ...prev,
      [activeSection]: { ...prev[activeSection], blocks: newBlocks }
    }));
  };

  const addBlock = (type: 'text' | 'code' | 'image' | 'video', extraProps?: Partial<DocBlock>) => {
    if (!activePage) return;
    pushToHistory({ ...contentMap });
    const newBlock: DocBlock = { id: Math.random().toString(36).substr(2, 9), type, heading: type === 'text' ? 'New Section' : undefined, content: '', url: '', caption: '', width: '100%', align: 'left', ...extraProps };
    setContentMap(prev => ({
      ...prev,
      [activeSection]: { ...prev[activeSection], blocks: [...(activePage.blocks || []), newBlock] }
    }));
  };

  const removeBlock = (id: string) => {
    if (!activePage) return;
    const targetBlock = activePage.blocks?.find(b => b.id === id);
    if (targetBlock?.isLocked && !isAdmin) return;

    pushToHistory({ ...contentMap });
    const newBlocks = activePage.blocks?.filter(b => b.id !== id);
    setContentMap(prev => ({
      ...prev,
      [activeSection]: { ...prev[activeSection], blocks: newBlocks }
    }));
  };

  const handleSave = async () => {
    if (!activePage) return;
    setIsPublishing(true);
    const success = await sanityService.updatePage(project.id, activePage);
    if (success) { 
      localStorage.removeItem(DRAFT_KEY); 
      localStorage.removeItem(HISTORY_KEY);
      setHistoryStack([]);
      setRedoStack([]);
      setIsEditing(false); 
    }
    setIsPublishing(false);
  };

  const handleSaveDraft = () => { 
    localStorage.setItem(DRAFT_KEY, JSON.stringify(contentMap)); 
    alert('Draft saved locally.'); 
  };

  const handleAddPage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPageTitle.trim()) return;
    pushToHistory({ ...contentMap });
    try {
      const newPage = await sanityService.createPage(project.id, newPageTitle);
      setContentMap((prev) => ({ ...prev, [newPage.id]: newPage }));
      setActiveSection(newPage.id as SectionType);
      setIsAddModalOpen(false);
      setNewPageTitle('');
    } catch (err) { console.error('[DocumentationView] Add Page Error', err); }
  };

  const handleDeleteSection = (sectionId: SectionType) => {
    if (window.confirm('Delete this page permanently?')) {
      pushToHistory({ ...contentMap });
      const newMap = { ...contentMap };
      delete newMap[sectionId];
      setContentMap(newMap);
      if (activeSection === sectionId) setActiveSection('dashboard');
      localStorage.setItem(DRAFT_KEY, JSON.stringify(newMap));
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    if (!canWrite || !isEditing) return;
    e.preventDefault();
    setIsDraggingOver(false);
    const files = Array.from(e.dataTransfer.files);
    for (const file of files) {
      const reader = new FileReader();
      const type = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : null;
      if (type) {
        reader.onload = (event) => { 
          const result = event.target?.result as string; 
          addBlock(type, { url: result, caption: file.name }); 
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const scrollToBlock = (id: string) => { const element = document.getElementById(id); if (element) { element.scrollIntoView({ behavior: 'smooth', block: 'start' }); setActiveBlockId(id); } };
  
  const parseMarkdown = (text: string) => {
    if (!text) return '';
    let html = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\*(.*?)\*/g, '<em>$1</em>').replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-[#D4AF37] hover:underline font-bold">$1</a>');
    html = html.replace(/^> (.*$)/gim, '<blockquote class="border-l-4 border-zinc-200 dark:border-zinc-800 pl-4 py-1 my-6 italic text-zinc-500 dark:text-zinc-400">$1</blockquote>');
    const lines = html.split('\n');
    let result: string[] = []; let listStack: number[] = [];
    lines.forEach((line) => {
      const listMatch = line.match(/^(\s*)([-*])\s+(.*)/);
      if (listMatch) {
        const indent = listMatch[1].length;
        const content = listMatch[3];
        while (listStack.length > 0 && listStack[listStack.length - 1] > indent) { result.push('</ul>'); listStack.pop(); }
        if (listStack.length === 0 || listStack[listStack.length - 1] < indent) { result.push('<ul class="list-disc ml-6 space-y-2 my-4">'); listStack.push(indent); }
        result.push(`<li class="text-zinc-600 dark:text-zinc-300">${content}</li>`);
      } else { while (listStack.length > 0) { result.push('</ul>'); listStack.pop(); } result.push(line); }
    });
    while (listStack.length > 0) { result.push('</ul>'); listStack.pop(); }
    return result.join('\n');
  };

  const sections = Object.keys(contentMap) as SectionType[];
  const filteredSections = sections.filter(s => s.toLowerCase().includes(searchQuery.toLowerCase()));
  const docPageKeys = sections.filter(id => id !== 'dashboard' && id !== 'setup' && id !== 'quickstarts');

  if (loading) {
    return (
      <div className="h-screen bg-[#09090b] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-zinc-800 border-t-zinc-400 rounded-full animate-spin"></div>
      </div>
    );
  }

  // AUTH GATE OVERLAY
  if (accessLevel === 'none') {
    return (
      <div className="h-screen w-screen bg-[#09090b] flex items-center justify-center relative overflow-hidden font-sans">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=2070')] bg-cover bg-center opacity-10 grayscale scale-110 blur-xl"></div>
        <div className="relative z-10 w-full max-w-md p-6 md:p-10 bg-[#18181b]/80 backdrop-blur-md border border-zinc-800 rounded-2xl shadow-2xl m-4">
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 bg-[#D4AF37]/10 text-[#D4AF37] rounded-full flex items-center justify-center mb-6">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 00-2 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
            </div>
            <h2 className="text-xl md:text-2xl font-black text-white tracking-tighter mb-2">Restricted Lake</h2>
            <p className="text-zinc-400 text-xs md:text-sm text-center font-medium leading-relaxed">Enter credentials to access the <strong>{project.name}</strong> workspace.</p>
          </div>
          <form onSubmit={handleAuth} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500">Access Password</label>
              <input 
                type="password" autoFocus required value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#09090b] border border-zinc-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#D4AF37] transition-all placeholder:opacity-20"
              />
              {authError && <p className="text-red-500 text-[10px] font-bold uppercase tracking-widest">{authError}</p>}
            </div>
            <button type="submit" className="w-full bg-white text-black py-4 rounded-lg font-black text-xs uppercase tracking-widest hover:bg-zinc-200 transition-colors shadow-lg shadow-white/5 active:scale-95">Open Knowledge</button>
            <button type="button" onClick={onBack} className="w-full text-zinc-500 py-2 font-bold text-[10px] uppercase tracking-widest hover:text-zinc-300">Return to Registry</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-white dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 overflow-hidden font-sans relative">
      <Sidebar 
        projectName={project.name} activeSection={activeSection} onSectionChange={setActiveSection} sections={filteredSections} 
        onAddSection={() => setIsAddModalOpen(true)} onDeleteSection={handleDeleteSection} searchQuery={searchQuery} onSearch={setSearchQuery}
        accessLevel={accessLevel}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />
      <div className={`flex-1 flex flex-col min-w-0 transition-colors ${isDraggingOver && isEditing ? 'bg-zinc-50 dark:bg-zinc-900/50' : ''}`} onDragOver={(e) => { e.preventDefault(); if(isEditing) setIsDraggingOver(true); }} onDragLeave={() => setIsDraggingOver(false)} onDrop={handleDrop}>
        <TopNav 
          project={project} 
          activeSection={activeSection} 
          onBack={onBack} 
          onToggleTheme={onToggleTheme} 
          theme={theme} 
          searchQuery={searchQuery} 
          onSearch={setSearchQuery} 
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        />
        <div className="flex-1 flex overflow-hidden relative">
          <main ref={mainScrollRef} className="flex-1 overflow-y-auto px-4 md:px-16 py-8 md:py-12 scroll-smooth">
            {isDraggingOver && isEditing && (
              <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[#00334E]/20 backdrop-blur-[2px] pointer-events-none border-4 border-dashed border-[#D4AF37]">
                <div className="bg-white dark:bg-[#18181b] p-8 rounded shadow-2xl flex flex-col items-center">
                  <svg className="w-16 h-16 text-[#D4AF37] mb-4 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                  <p className="text-lg font-black tracking-tighter text-[#00334E] dark:text-white">Release to Import Asset</p>
                </div>
              </div>
            )}
            {activePage ? (
              <div className="max-w-4xl mx-auto">
                <div className="mb-10 md:mb-14 border-b border-zinc-200 dark:border-zinc-800 pb-8 md:pb-12">
                  <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                    <div className="flex-1 w-full">
                      {isEditing ? (
                        <div className="space-y-4">
                          <input value={activePage.title} onChange={(e) => updatePage({ title: e.target.value })} className="w-full bg-transparent text-3xl md:text-5xl font-black text-[#00334E] dark:text-white border-b border-zinc-200 dark:border-zinc-800 focus:border-[#D4AF37] focus:outline-none py-2 tracking-tighter" />
                          <input value={activePage.subtitle} onChange={(e) => updatePage({ subtitle: e.target.value })} className="w-full bg-transparent text-lg md:text-xl text-zinc-500 dark:text-zinc-500 border-b border-zinc-200 dark:border-zinc-800 focus:border-[#D4AF37] focus:outline-none py-1 font-medium" />
                        </div>
                      ) : (
                        <div>
                          <h1 className="text-3xl md:text-5xl font-black tracking-tight mb-4 text-[#00334E] dark:text-white leading-tight">{activePage.title}</h1>
                          <p className="text-lg md:text-xl text-zinc-500 dark:text-zinc-400 font-medium max-w-2xl leading-relaxed">{activePage.subtitle}</p>
                        </div>
                      )}
                    </div>
                    {wsSettings.isLocked && (
                      <div className="flex items-center gap-2 bg-red-500/10 text-red-500 px-3 py-1 rounded-full border border-red-500/20 text-[10px] font-black uppercase tracking-widest self-start">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 00-2 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                        <span>Locked</span>
                      </div>
                    )}
                  </div>
                </div>
                {activeSection === 'dashboard' && docPageKeys.length === 0 && !isEditing ? (
                  <EmptyState onAdd={() => setIsAddModalOpen(true)} canWrite={canWrite} />
                ) : (
                  <div className="space-y-12 md:space-y-20 pb-40">
                    {(activePage.blocks || []).map((block) => {
                      const effectivelyLocked = block.isLocked && !isAdmin;
                      return (
                        <div key={block.id} id={block.id} data-block-id={block.id} className="scroll-mt-24 group relative">
                          {isEditing && (
                            <BlockSettings 
                              block={block} 
                              onUpdateBlock={updateBlock} 
                              onMoveBlock={handleMoveBlock}
                              onDeleteBlock={removeBlock}
                              isAdmin={isAdmin}
                              canEditThisBlock={!effectivelyLocked}
                            />
                          )}
                          <ResizableBlock block={block} onUpdateBlock={updateBlock} canWrite={canWrite} canEditThisBlock={!effectivelyLocked}>
                            <div className={`space-y-4 ${block.align === 'center' ? 'text-center' : block.align === 'right' ? 'text-right' : 'text-left'} relative`}>
                              {block.isLocked && !isEditing && (
                                <div className="absolute -left-8 top-1 opacity-20 hover:opacity-100 transition-opacity" title="Locked content">
                                   <svg className="w-4 h-4 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 00-2 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                                </div>
                              )}

                              {block.heading && !isEditing && <h2 className="text-[11px] font-bold mb-4 tracking-[0.3em] text-[#D4AF37] uppercase">{block.heading}</h2>}
                              
                              {isEditing && (
                                <div className="flex items-center gap-2">
                                  {block.isLocked && <svg className="w-3 h-3 text-red-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 00-2 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>}
                                  <input 
                                    value={block.heading} 
                                    disabled={effectivelyLocked}
                                    onChange={(e) => updateBlock(block.id, { heading: e.target.value })} 
                                    placeholder="Section Header" 
                                    className={`text-[11px] font-bold tracking-[0.2em] uppercase bg-transparent text-[#D4AF37] focus:outline-none border-b border-transparent focus:border-[#D4AF37] w-full mb-2 ${block.align === 'center' ? 'text-center' : block.align === 'right' ? 'text-right' : 'text-left'} disabled:opacity-50`} 
                                  />
                                </div>
                              )}

                              {block.type === 'text' && <div className="w-full">{isEditing ? <textarea value={block.content} disabled={effectivelyLocked} onChange={(e) => updateBlock(block.id, { content: e.target.value }, true)} className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded p-4 text-sm leading-relaxed focus:outline-none focus:border-[#D4AF37] transition-colors min-h-[160px] resize-none font-sans disabled:opacity-50" placeholder="Markdown supported..." /> : <div className={`text-[15px] md:text-[17px] leading-8 text-zinc-600 dark:text-zinc-300 whitespace-pre-wrap doc-content-rich ${block.align === 'center' ? 'text-center' : block.align === 'right' ? 'text-right' : 'text-left'}`} dangerouslySetInnerHTML={{ __html: parseMarkdown(block.content) }} />}</div>}
                              {block.type === 'code' && <div className="w-full">{isEditing ? <textarea value={block.content} disabled={effectivelyLocked} onChange={(e) => updateBlock(block.id, { content: e.target.value }, true)} className="w-full bg-[#1e1e1e] text-zinc-300 border border-zinc-800 rounded p-4 text-xs font-mono leading-relaxed focus:outline-none focus:border-[#D4AF37] transition-colors min-h-[200px] resize-none disabled:opacity-50" placeholder="// Code snippet..." /> : <CodeBlock code={block.content} />}</div>}
                              {block.type === 'image' && <div className="w-full">{isEditing && <div className="p-4 md:p-6 mb-4 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded space-y-4 text-left"><input value={block.url} disabled={effectivelyLocked} onChange={(e) => updateBlock(block.id, { url: e.target.value })} placeholder="Image URL" className="w-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-4 py-2 text-xs focus:outline-none focus:border-[#D4AF37] disabled:opacity-50" /><input value={block.caption} disabled={effectivelyLocked} onChange={(e) => updateBlock(block.id, { caption: e.target.value })} placeholder="Caption" className="w-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-4 py-2 text-xs focus:outline-none focus:border-[#D4AF37] disabled:opacity-50" /></div>}<div className="space-y-4"><img src={block.url || 'https://via.placeholder.com/800x450?text=Image'} alt={block.caption} className="w-full rounded border border-zinc-200 dark:border-zinc-800 object-cover" />{block.caption && <p className="text-center text-[11px] font-bold text-zinc-400 uppercase tracking-widest">{block.caption}</p>}</div></div>}
                              {block.type === 'video' && <div className="w-full">{isEditing && <div className="p-4 md:p-6 mb-4 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded space-y-4 text-left"><input value={block.url} disabled={effectivelyLocked} onChange={(e) => updateBlock(block.id, { url: e.target.value })} placeholder="Video URL" className="w-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-4 py-2 text-xs focus:outline-none focus:border-[#D4AF37] disabled:opacity-50" /><input value={block.caption} disabled={effectivelyLocked} onChange={(e) => updateBlock(block.id, { caption: e.target.value })} placeholder="Caption" className="w-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-4 py-2 text-xs focus:outline-none focus:border-[#D4AF37] disabled:opacity-50" /></div>}<div className="space-y-4"><div className="aspect-video w-full rounded border border-zinc-200 dark:border-zinc-800 bg-black overflow-hidden"><video controls src={block.url} className="w-full h-full object-contain" /></div>{block.caption && <p className="text-center text-[11px] font-bold text-zinc-400 uppercase tracking-widest">{block.caption}</p>}</div></div>}
                            </div>
                          </ResizableBlock>
                        </div>
                      );
                    })}
                    {isEditing && (
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-10 border-t border-dashed border-zinc-200 dark:border-zinc-800">
                        <button onClick={() => addBlock('text')} className="p-4 border border-zinc-200 dark:border-zinc-800 rounded flex flex-col items-center gap-2 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"><svg className="w-5 h-5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h7" strokeWidth={2} strokeLinecap="round"/></svg><span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Text</span></button>
                        <button onClick={() => addBlock('code')} className="p-4 border border-zinc-200 dark:border-zinc-800 rounded flex flex-col items-center gap-2 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"><svg className="w-5 h-5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M8 9l-3 3 3 3m8-6l3 3-3 3" strokeWidth={2} strokeLinecap="round"/></svg><span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Code</span></button>
                        <button onClick={() => addBlock('image')} className="p-4 border border-zinc-200 dark:border-zinc-800 rounded flex flex-col items-center gap-2 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"><svg className="w-5 h-5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14" strokeWidth={2} strokeLinecap="round"/></svg><span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Image</span></button>
                        <button onClick={() => addBlock('video')} className="p-4 border border-zinc-200 dark:border-zinc-800 rounded flex flex-col items-center gap-2 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"><svg className="w-5 h-5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5" strokeWidth={2} strokeLinecap="round"/></svg><span className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Video</span></button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : <div className="h-full flex flex-col items-center justify-center text-zinc-500 opacity-20"><svg className="w-16 h-16 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg><p className="text-lg font-bold tracking-widest uppercase">Null</p></div>}
          </main>
          
          <aside className="hidden lg:block w-64 p-8 xl:p-12 border-l border-zinc-100 dark:border-zinc-800/50 shrink-0 select-none">
            <div className="sticky top-12">
              <h4 className="text-[10px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-[0.25em] mb-8">Navigation</h4>
              <div className="space-y-4">
                {activePage?.blocks?.filter(b => b.heading).map((block) => (
                    <div key={block.id} onClick={() => scrollToBlock(block.id)} className={`text-[12px] font-bold cursor-pointer transition-all border-l-2 py-1.5 pl-4 -ml-[2px] ${activeBlockId === block.id ? 'text-[#00334E] dark:text-[#D4AF37] border-[#00334E] dark:border-[#D4AF37] bg-zinc-50 dark:bg-zinc-900/50' : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 border-transparent'}`}>{block.heading}</div>
                ))}
              </div>
              <div className="mt-12 space-y-3 pt-12 border-t border-zinc-100 dark:border-zinc-800/50">
                {isEditing ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex gap-2 mb-2">
                      <button 
                        onClick={undo}
                        disabled={historyStack.length === 0}
                        className="flex-1 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 p-2.5 rounded disabled:opacity-30 flex items-center justify-center transition-colors"
                        title="Undo"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg>
                      </button>
                      <button 
                        onClick={redo}
                        disabled={redoStack.length === 0}
                        className="flex-1 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 p-2.5 rounded disabled:opacity-30 flex items-center justify-center transition-colors"
                        title="Redo"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10h-10a8 8 0 00-8 8v2m18-10l-6 6m6-6l-6-6" /></svg>
                      </button>
                    </div>
                    <button onClick={handleSave} disabled={isPublishing} className="w-full bg-[#00334E] dark:bg-white text-white dark:text-black text-[10px] font-black py-3 rounded uppercase tracking-widest shadow-flat active:scale-[0.98] transition-transform disabled:opacity-50">{isPublishing ? 'Updating...' : 'Publish Update'}</button>
                    <button onClick={handleSaveDraft} className="w-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-[10px] font-black py-3 rounded uppercase tracking-widest active:scale-[0.98] transition-transform">Save Draft</button>
                    <button onClick={() => setIsEditing(false)} className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-500 text-[10px] font-black py-3 rounded uppercase tracking-widest active:scale-[0.98] transition-transform">Cancel</button>
                  </div>
                ) : (
                  canWrite && <button onClick={() => setIsEditing(true)} className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-[#00334E] dark:hover:text-white text-[10px] font-black py-3 rounded uppercase tracking-widest transition-colors active:scale-[0.98]">Edit Canvas</button>
                )}
                {isAdmin && (
                  <button onClick={() => setIsSettingsOpen(true)} className="w-full border border-zinc-200 dark:border-zinc-800 text-zinc-400 hover:text-[#D4AF37] text-[10px] font-black py-3 rounded uppercase tracking-widest transition-colors flex items-center justify-center gap-2">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 00-2 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                    Security
                  </button>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Security Settings Modal */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 md:p-6 bg-slate-900/60 backdrop-blur-md">
          <div className="bg-white dark:bg-[#18181b] border border-zinc-800 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl">
            <div className="px-6 md:px-8 py-5 md:py-6 border-b border-zinc-800 flex justify-between items-center">
              <div>
                <h2 className="text-sm font-black uppercase tracking-[0.2em] text-[#D4AF37]">Lake Security</h2>
                <p className="text-[10px] font-bold text-zinc-500 mt-1">Configure role-based access for {project.name}</p>
              </div>
              <button onClick={() => setIsSettingsOpen(false)} className="text-zinc-400 hover:text-white"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            <div className="p-6 md:p-8 space-y-6 md:space-y-8 max-h-[70vh] overflow-y-auto">
              <div className="flex items-center justify-between p-4 bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800">
                <div>
                  <h4 className="text-[11px] md:text-xs font-black uppercase tracking-widest text-[#00334E] dark:text-white">Global Write Lock</h4>
                  <p className="text-[9px] md:text-[10px] text-zinc-500 mt-0.5">Disables all modifications regardless of role.</p>
                </div>
                <button onClick={() => handleUpdateSettings({ isLocked: !wsSettings.isLocked })} className={`w-10 h-5 md:w-12 md:h-6 rounded-full transition-colors relative ${wsSettings.isLocked ? 'bg-red-500' : 'bg-zinc-700'}`}>
                  <div className={`absolute top-0.5 md:top-1 w-4 h-4 bg-white rounded-full transition-all ${wsSettings.isLocked ? 'left-5 md:left-7' : 'left-1'}`}></div>
                </button>
              </div>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Admin Password (Full Control)</label>
                  <input type="password" value={wsSettings.adminPassword || ''} onChange={(e) => handleUpdateSettings({ adminPassword: e.target.value })} className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-sm text-white focus:border-[#D4AF37] focus:outline-none" placeholder="None" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Write Password (Editor Role)</label>
                  <input type="password" value={wsSettings.writePassword || ''} onChange={(e) => handleUpdateSettings({ writePassword: e.target.value })} className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-sm text-white focus:border-[#D4AF37] focus:outline-none" placeholder="None" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Read Password (Viewer Role)</label>
                  <input type="password" value={wsSettings.readPassword || ''} onChange={(e) => handleUpdateSettings({ readPassword: e.target.value })} className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-sm text-white focus:border-[#D4AF37] focus:outline-none" placeholder="None" />
                </div>
              </div>
              <button onClick={() => setIsSettingsOpen(false)} className="w-full bg-brand dark:bg-white text-white dark:text-black py-4 rounded-xl font-black text-[10px] uppercase tracking-[0.2em]">Confirm Configuration</button>
            </div>
          </div>
        </div>
      )}

      {isAddModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#18181b] border border-zinc-200 dark:border-zinc-800 w-full max-md rounded overflow-hidden">
            <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center"><h2 className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Lake Entry</h2><button onClick={() => setIsAddModalOpen(false)} className="text-zinc-400 hover:text-white transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button></div>
            <form onSubmit={handleAddPage} className="p-6 md:p-8">
              <div className="space-y-1.5 mb-8"><label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Document Header</label><input autoFocus required value={newPageTitle} onChange={e => setNewPageTitle(e.target.value)} className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 rounded px-4 py-3 text-sm focus:outline-none focus:border-[#D4AF37] transition-colors font-medium" placeholder="e.g. Authentication Protocol" /></div>
              <div className="flex gap-3"><button type="button" onClick={() => setIsAddModalOpen(false)} className="flex-1 px-4 py-3 rounded text-[10px] font-bold uppercase tracking-widest border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors">Cancel</button><button type="submit" className="flex-1 px-4 py-3 rounded text-[10px] font-bold uppercase tracking-widest bg-zinc-900 dark:bg-white text-white dark:text-black hover:opacity-90 transition-opacity">Confirm</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentationView;