
import React, { useState, useEffect, useRef, memo, useCallback, useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Project, SectionType, ContentPage, DocBlock, UserAccessLevel, ProjectSettings } from '../types';
import Sidebar from './Sidebar';
import TopNav from './TopNav';
import CodeBlock from './CodeBlock';
import AIChatWidget from './AIChatWidget';
import { sanityService } from '../services/sanityService';

interface DocumentationViewProps {
  project: Project;
  onBack: () => void;
  onToggleTheme: () => void;
  theme: 'light' | 'dark';
  initialSectionId?: string;
}

interface Toast {
  id: number;
  message: string;
  type: 'info' | 'error' | 'success';
}

interface ConfirmDialogState {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
}

const BlockSettings = memo(({
  block,
  onUpdateBlock,
  onMoveBlock,
  onDeleteBlock,
  onAddItem,
  isAdmin,
  canEditThisBlock
}: {
  block: DocBlock;
  onUpdateBlock: (id: string, updates: Partial<DocBlock>, isTextEdit?: boolean) => void;
  onMoveBlock: (id: string, direction: 'up' | 'down') => void;
  onDeleteBlock: (id: string) => void;
  onAddItem: (id: string) => void;
  isAdmin: boolean;
  canEditThisBlock: boolean;
}) => {
  const isMedia = block.type === 'image' || block.type === 'video' || block.type === 'code';
  const widthPresets = ['25%', '50%', '75%', '100%'];

  return (
    <div className="flex flex-wrap items-center gap-3 mb-3 bg-zinc-50 dark:bg-zinc-900/80 p-2 rounded-lg border border-zinc-200 dark:border-zinc-800 select-none w-fit z-50 relative">
      <div className="flex gap-1 border-r border-zinc-200 dark:border-zinc-800 pr-2">
        {['left', 'center', 'right'].map((id) => (
          <button
            key={id}
            onClick={() => onUpdateBlock(block.id, { align: id as any })}
            className={`p-1.5 rounded transition-colors ${block.align === id ? 'bg-zinc-200 dark:bg-zinc-800 text-[#00334E] dark:text-[#D4AF37]' : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'}`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={id === 'left' ? 'M4 6h16M4 12h10M4 18h16' : id === 'center' ? 'M4 6h16M7 12h10M4 18h16' : 'M4 6h16M10 12h10M4 18h16'} />
            </svg>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1 border-r border-zinc-200 dark:border-zinc-800 pr-2">
        {widthPresets.map((w) => (
          <button
            key={w}
            onClick={() => onUpdateBlock(block.id, { width: w })}
            className={`w-7 h-7 flex items-center justify-center rounded text-[9px] font-black transition-all ${(block.width === w || (!block.width && w === '100%')) ? 'bg-[#00334E] text-white dark:bg-[#D4AF37] dark:text-black' : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200'}`}
          >
            {w.replace('%', '')}
          </button>
        ))}
      </div>

      {isMedia && (
        <>
          <div className="flex items-center gap-2 border-r border-zinc-200 dark:border-zinc-800 pr-2">
            <div className="flex bg-white dark:bg-zinc-950 p-0.5 rounded border border-zinc-200 dark:border-zinc-800">
              <button onClick={() => onUpdateBlock(block.id, { layout: 'list' })} className={`px-2 py-1 rounded text-[9px] font-bold ${(block.layout || 'list') === 'list' ? 'bg-[#00334E] text-white dark:bg-[#D4AF37] dark:text-black' : 'text-zinc-500'}`}>List</button>
              <button onClick={() => onUpdateBlock(block.id, { layout: 'grid', gridCols: block.gridCols || 2 })} className={`px-2 py-1 rounded text-[9px] font-bold ${block.layout === 'grid' ? 'bg-[#00334E] text-white dark:bg-[#D4AF37] dark:text-black' : 'text-zinc-500'}`}>Grid</button>
              <button onClick={() => onUpdateBlock(block.id, { layout: 'carousel' })} className={`px-2 py-1 rounded text-[9px] font-bold ${block.layout === 'carousel' ? 'bg-[#00334E] text-white dark:bg-[#D4AF37] dark:text-black' : 'text-zinc-500'}`}>Carousel</button>
            </div>

            {block.layout === 'grid' && (
              <div className="flex bg-white dark:bg-zinc-950 p-0.5 rounded border border-zinc-200 dark:border-zinc-800">
                {[2, 3, 4].map(cols => (
                  <button
                    key={cols}
                    onClick={() => onUpdateBlock(block.id, { gridCols: cols })}
                    className={`px-2 py-1 rounded text-[9px] font-bold ${(block.gridCols || 2) === cols ? 'bg-[#00334E] text-white dark:bg-[#D4AF37] dark:text-black' : 'text-zinc-500'}`}
                  >
                    {cols}C
                  </button>
                ))}
              </div>
            )}
          </div>

          {block.type === 'video' && (
            <div className="flex items-center gap-1 border-r border-zinc-200 dark:border-zinc-800 pr-2">
              <button
                onClick={() => onUpdateBlock(block.id, { videoAutoplay: !block.videoAutoplay })}
                className={`px-2 py-1 rounded text-[9px] font-bold transition-all ${block.videoAutoplay ? 'bg-[#D4AF37] text-black' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'}`}
                title="Autoplay on Load"
              >
                AUTO
              </button>
              <button
                onClick={() => onUpdateBlock(block.id, { videoHoverToPlay: !block.videoHoverToPlay })}
                className={`px-2 py-1 rounded text-[9px] font-bold transition-all ${block.videoHoverToPlay ? 'bg-[#D4AF37] text-black' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'}`}
                title="Play on Hover"
              >
                HOVER
              </button>
              <button
                onClick={() => onUpdateBlock(block.id, { videoControls: block.videoControls === false ? true : false })}
                className={`px-2 py-1 rounded text-[9px] font-bold transition-all ${block.videoControls !== false ? 'bg-[#D4AF37] text-black' : 'text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300'}`}
                title="Show Player Controls"
              >
                CTRLS
              </button>
            </div>
          )}

          <button
            onClick={() => onAddItem(block.id)}
            className="flex items-center gap-1 px-2 py-1 bg-[#00334E] dark:bg-zinc-800 text-white dark:text-zinc-200 rounded text-[9px] font-bold uppercase tracking-widest border border-transparent dark:border-zinc-700"
          >
            Add {block.type === 'image' ? 'Image' : block.type === 'video' ? 'Video' : 'Code'}
          </button>
        </>
      )}

      <div className="flex gap-1 border-r border-zinc-200 dark:border-zinc-800 pr-2">
        <button onClick={() => onMoveBlock(block.id, 'up')} className="p-1.5 text-zinc-400 hover:text-zinc-600 transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg></button>
        <button onClick={() => onMoveBlock(block.id, 'down')} className="p-1.5 text-zinc-400 hover:text-zinc-600 transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg></button>
      </div>

      <div className="flex gap-1">
        <button onClick={() => onDeleteBlock(block.id)} className="p-1.5 text-zinc-400 hover:text-red-500 transition-colors"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
      </div>
    </div>
  );
});

const MultiMediaItem: React.FC<{
  item: { id: string; url: string; caption?: string },
  isEditing: boolean,
  onUpdate: (updates: Partial<{ url: string, caption: string }>) => void,
  onDelete: () => void,
  type: 'image' | 'video',
  videoOptions?: { autoplay?: boolean; controls?: boolean; muted?: boolean; hoverToPlay?: boolean }
}> = ({ item, isEditing, onUpdate, onDelete, type, videoOptions }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  const handleMouseEnter = () => {
    if (videoOptions?.hoverToPlay && videoRef.current) {
      videoRef.current.play().catch(() => { });
    }
  };

  const handleMouseLeave = () => {
    if (videoOptions?.hoverToPlay && videoRef.current) {
      videoRef.current.pause();
    }
  };

  return (
    <div className="relative group/mitem flex flex-col gap-2 h-full">
      <div
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="relative rounded overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 flex-1"
      >
        {type === 'image' ? (
          <img
            src={item.url || 'https://via.placeholder.com/800x450?text=Image+Source'}
            alt={item.caption}
            className={`w-full h-full object-cover transition-transform duration-500 group-hover/mitem:scale-105 ${!isEditing ? 'cursor-zoom-in' : ''}`}
            onClick={() => !isEditing && onUpdate({ ...item, lightbox: true } as any)}
          />
        ) : (
          <video
            ref={videoRef}
            src={item.url}
            className={`w-full h-full aspect-video object-contain bg-black ${!isEditing ? 'cursor-pointer' : ''}`}
            controls={videoOptions?.controls !== false}
            autoPlay={videoOptions?.autoplay}
            muted={videoOptions?.muted || videoOptions?.autoplay || videoOptions?.hoverToPlay}
            loop={videoOptions?.autoplay || videoOptions?.hoverToPlay}
            playsInline
            onClick={(e) => {
              if (isEditing) return;
              // If controls are visible, clicking might just toggle play/pause which is fine.
              // But we want to open lightbox.
              // We'll require a specific icon or just let the user click the container if we want perfect control.
              // For now, let's attach the lightbox trigger to a "expand" button overlay that appears on hover.
            }}
          />
        )}
        {!isEditing && type === 'video' && (
          <button
            onClick={() => onUpdate({ ...item, lightbox: true } as any)}
            className="absolute top-2 right-2 p-2 bg-black/50 text-white rounded-full opacity-0 group-hover/mitem:opacity-100 transition-opacity hover:bg-[#D4AF37] hover:text-black z-10"
            title="Fullscreen Preview"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>
          </button>
        )}
        {isEditing && (
          <button onClick={onDelete} className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded opacity-0 group-hover/mitem:opacity-100 transition-opacity shadow-lg">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        )}
      </div>
      {isEditing ? (
        <div className="space-y-2 p-2 bg-zinc-50 dark:bg-zinc-900 rounded border border-zinc-200 dark:border-zinc-800">
          <div className="flex gap-2">
            <input value={item.url} onChange={(e) => onUpdate({ url: e.target.value })} placeholder="URL or Base64" className="flex-1 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-2 py-1 text-[10px] focus:outline-none" />
            {type === 'image' && (
              <label className="cursor-pointer bg-[#00334E] text-white dark:bg-[#D4AF37] dark:text-black px-2 py-1 rounded text-[10px] font-bold flex items-center justify-center hover:opacity-90 transition-opacity">
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      try {
                        const url = await sanityService.uploadImage(file);
                        onUpdate({ url });
                      } catch (err) {
                        console.error('Upload failed', err);
                      }
                    }
                  }}
                />
              </label>
            )}
          </div>
          <input value={item.caption || ''} onChange={(e) => onUpdate({ caption: e.target.value })} placeholder="Caption" className="w-full bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded px-2 py-1 text-[10px] focus:outline-none" />
        </div>
      ) : item.caption && (
        <p className="text-center text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">{item.caption}</p>
      )}
    </div>
  );
};

const EmptyState = ({ onAdd, canWrite }: { onAdd: () => void; canWrite: boolean }) => (
  <div className="flex flex-col items-center justify-center py-20 px-4 text-center border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg bg-zinc-50/50 dark:bg-zinc-900/20">
    <div className="w-16 h-16 bg-[#D4AF37]/10 text-[#D4AF37] rounded-full flex items-center justify-center mb-6">
      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
    </div>
    <h3 className="text-xl font-black text-zinc-900 dark:text-white tracking-tight mb-2">Unmapped Lake</h3>
    <p className="text-zinc-500 text-sm max-w-sm mb-8 font-medium">Initialize the registry to begin indexing knowledge.</p>
    {canWrite && <button onClick={onAdd} className="bg-[#00334E] dark:bg-white text-white dark:text-black px-8 py-3 rounded font-black text-[10px] uppercase tracking-widest active:scale-95 transition-all">Initialize Lake</button>}
  </div>
);

const QuickStartIndex = ({ pages, onSelect }: { pages: ContentPage[], onSelect: (id: string) => void }) => (
  <div className="space-y-10">
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {pages.map((page) => (
        <div
          key={page.id}
          onClick={() => onSelect(page.id)}
          className="group relative p-8 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 hover:border-[#D4AF37] dark:hover:border-[#D4AF37] transition-all cursor-pointer overflow-hidden"
        >
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-100 transition-opacity">
            <svg className="w-8 h-8 text-[#D4AF37]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
          </div>
          <h3 className="text-xl font-black text-zinc-900 dark:text-white mb-2 tracking-tight">{page.title}</h3>
          <p className="text-zinc-500 text-xs line-clamp-2 font-medium">{page.subtitle || "Access this documentation layer."}</p>
          <div className="mt-6 flex items-center gap-2">
            <span className="text-[9px] font-black uppercase tracking-widest text-[#D4AF37]">Enter Layer</span>
            <div className="h-px flex-1 bg-zinc-100 dark:bg-zinc-800" />
          </div>
        </div>
      ))}
    </div>
    {pages.length === 0 && (
      <div className="py-20 text-center border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg">
        <p className="text-zinc-500 text-sm font-medium italic.">No documentation layers match your filter.</p>
      </div>
    )}
  </div>
);

const DocumentationView: React.FC<DocumentationViewProps> = ({ project, onBack, onToggleTheme, theme, initialSectionId }) => {
  const [activeSection, setActiveSection] = useState<SectionType>(initialSectionId || (project.id === 'setup-guide' ? 'setup' : 'dashboard'));
  const [contentMap, setContentMap] = useState<Record<string, ContentPage>>({});
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [accessLevel, setAccessLevel] = useState<UserAccessLevel>('none');
  const [wsSettings, setWsSettings] = useState<ProjectSettings>(project.settings || { isLocked: false });

  // Sync active section when initialSectionId prop changes (e.g. from internal link)
  useEffect(() => {
    if (initialSectionId) {
      setActiveSection(initialSectionId);
    }
  }, [initialSectionId]);

  const [pageOrder, setPageOrder] = useState<SectionType[]>([]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAIChatOpen, setIsAIChatOpen] = useState(false);
  const [isPagePickerOpen, setIsPagePickerOpen] = useState(false);
  const [allPages, setAllPages] = useState<any[]>([]);
  const [pagePickerTargetBlockId, setPagePickerTargetBlockId] = useState<string | null>(null);
  const [pagePickerSearch, setPagePickerSearch] = useState('');
  const [newPageTitle, setNewPageTitle] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isPageNavOpen, setIsPageNavOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>({
    isOpen: false, title: '', message: '', onConfirm: () => { }
  });

  // Undo/Redo history
  const [history, setHistory] = useState<Record<string, ContentPage>[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const isHistoryUpdate = useRef(false);
  const historyDebounceRef = useRef<number | null>(null);

  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');

  // Lightbox State
  const [lightboxMedia, setLightboxMedia] = useState<{ type: 'image' | 'video', url: string, caption?: string } | null>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxMedia(null);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  // Sync URL with active section
  useEffect(() => {
    const baseUrl = `/${project.id}`;
    const newUrl = activeSection === 'dashboard' || activeSection === 'setup' ? baseUrl : `${baseUrl}/${activeSection}`;
    window.history.replaceState(null, '', newUrl);
  }, [activeSection, project.id]);

  const mainScrollRef = useRef<HTMLElement>(null);
  const resizeRef = useRef<{ blockId: string; startX: number; startWidth: number } | null>(null);
  const DRAFT_KEY = `coveda_draft_${project.id}`;

  const pushToHistory = useCallback((newState: Record<string, ContentPage>, debounce: boolean = false) => {
    if (isHistoryUpdate.current) return;

    const performPush = () => {
      setHistory(prev => {
        const next = prev.slice(0, historyIndex + 1);
        next.push(JSON.parse(JSON.stringify(newState)));
        // Limit history to 50 items
        if (next.length > 50) next.shift();
        return next;
      });
      setHistoryIndex(prev => {
        const nextIdx = prev + 1;
        return nextIdx > 49 ? 49 : nextIdx;
      });
    };

    if (debounce) {
      if (historyDebounceRef.current) window.clearTimeout(historyDebounceRef.current);
      historyDebounceRef.current = window.setTimeout(performPush, 800);
    } else {
      if (historyDebounceRef.current) window.clearTimeout(historyDebounceRef.current);
      performPush();
    }
  }, [historyIndex]);

  const undo = useCallback(() => {
    if (historyIndex <= 0) return;
    const prevIdx = historyIndex - 1;
    isHistoryUpdate.current = true;
    const prevState = history[prevIdx];
    setContentMap(JSON.parse(JSON.stringify(prevState)));
    setHistoryIndex(prevIdx);
    setTimeout(() => { isHistoryUpdate.current = false; }, 10);
    addToast('Undo action complete', 'info');
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    isHistoryUpdate.current = true;
    const nextState = history[nextIdx];
    setContentMap(JSON.parse(JSON.stringify(nextState)));
    setHistoryIndex(nextIdx);
    setTimeout(() => { isHistoryUpdate.current = false; }, 10);
    addToast('Redo action complete', 'info');
  }, [history, historyIndex]);

  const addToast = (message: string, type: 'info' | 'error' | 'success' = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const showConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmDialog({ isOpen: true, title, message, onConfirm });
  };

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    const docs = await sanityService.fetchProjectDocs(project.id);
    const defaultDocs: Record<string, ContentPage> = {
      dashboard: {
        id: 'dashboard',
        title: 'Introduction',
        subtitle: 'Welcome to the CoVedA workspace.',
        description: project.description || `Modern technical documentation designed for clarity and speed.`,
        blocks: [{ id: 'b1', type: 'text', heading: 'Abstract', content: project.description || 'Welcome to this workspace overview.', align: 'left', width: '100%', isLocked: true, listGap: 'medium' }]
      }
    };

    const cloudHasData = Object.keys(docs).length > 0;
    const draft = localStorage.getItem(DRAFT_KEY);
    const initialMap = (cloudHasData) ? { ...defaultDocs, ...docs } : (draft ? JSON.parse(draft) : { ...defaultDocs, ...docs });

    setContentMap(initialMap);
    // Initialize history
    setHistory([JSON.parse(JSON.stringify(initialMap))]);
    setHistoryIndex(0);

    const savedOrder = project.settings?.pageOrder;
    if (savedOrder && savedOrder.length > 0) {
      setPageOrder(savedOrder);
    } else {
      setPageOrder(Object.keys(initialMap));
    }

    setLoading(false);
  }, [project.id, project.description, project.settings, DRAFT_KEY]);

  useEffect(() => {
    const sessionAuth = sessionStorage.getItem(`coveda_auth_${project.id}`);
    const settings = project.settings || { isLocked: false };
    setWsSettings(settings);

    if (sessionAuth) {
      setAccessLevel(sessionAuth as UserAccessLevel);
    } else if (!settings.readPassword && !settings.writePassword && !settings.adminPassword) {
      setAccessLevel('admin');
    } else if (!settings.readPassword) {
      setAccessLevel('read');
    } else {
      setAccessLevel('none');
    }

    fetchDocs();
  }, [project.id, project.settings, fetchDocs]);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) setActiveBlockId(entry.target.id); });
    }, { root: mainScrollRef.current, rootMargin: '-10% 0px -70% 0px', threshold: 0 });
    const blocks = document.querySelectorAll('[data-block-id]');
    blocks.forEach((block) => observer.observe(block));
    return () => observer.disconnect();
  }, [activeSection, contentMap]);

  useEffect(() => {
    if (isEditing && Object.keys(contentMap).length > 0) { localStorage.setItem(DRAFT_KEY, JSON.stringify(contentMap)); }
  }, [contentMap, isEditing, DRAFT_KEY]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!resizeRef.current) return;
      const { blockId, startX, startWidth } = resizeRef.current;
      const deltaX = e.clientX - startX;
      const parentWidth = document.getElementById(blockId)?.parentElement?.clientWidth || 1000;
      const deltaPercent = (deltaX / parentWidth) * 100;
      const newWidth = Math.max(10, Math.min(100, startWidth + deltaPercent));
      updateBlock(blockId, { width: `${newWidth}%` });
    };

    const handleMouseUp = () => {
      if (resizeRef.current) pushToHistory(contentMap);
      resizeRef.current = null;
    };

    if (isEditing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isEditing, contentMap, pushToHistory]);

  const canWrite = (accessLevel === 'admin' || accessLevel === 'write') && !wsSettings.isLocked;
  const isAdmin = accessLevel === 'admin';

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passwordInput === wsSettings.adminPassword) {
      setAccessLevel('admin');
      sessionStorage.setItem(`coveda_auth_${project.id}`, 'admin');
      setIsAuthModalOpen(false);
      addToast('Admin Access Verified', 'success');
    } else if (passwordInput === wsSettings.writePassword) {
      setAccessLevel('write');
      sessionStorage.setItem(`coveda_auth_${project.id}`, 'write');
      setIsAuthModalOpen(false);
      addToast('Write Access Verified', 'success');
    } else if (passwordInput === wsSettings.readPassword) {
      setAccessLevel('read');
      sessionStorage.setItem(`coveda_auth_${project.id}`, 'read');
      setIsAuthModalOpen(false);
      addToast('Read Access Verified', 'success');
    } else {
      setAuthError('Unauthorized access.');
      addToast('Verification Failed', 'error');
    }
    setPasswordInput('');
  };

  const handleUpdateSettings = async (updates: Partial<ProjectSettings>) => {
    const newSettings = { ...wsSettings, ...updates };
    setWsSettings(newSettings);
    await sanityService.updateProject(project.id, { settings: newSettings });
  };

  const activePage = contentMap[activeSection];

  const docPagesForIndex = useMemo(() => {
    return pageOrder
      .filter(id => {
        const isExcluded = id === 'dashboard' || id === 'setup' || id === 'quickstarts';
        if (isExcluded) return false;
        if (!searchQuery) return true;
        const page = contentMap[id];
        return page?.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          id.toLowerCase().includes(searchQuery.toLowerCase());
      })
      .map(id => contentMap[id])
      .filter(p => !!p);
  }, [pageOrder, contentMap, searchQuery]);

  const sidebarSections = useMemo(() => {
    return pageOrder.map(id => {
      const page = contentMap[id];
      // Fallback to formatted ID if page not found (shouldn't happen for valid pages)
      const label = page ? page.title : id.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      return { id, label };
    });
  }, [pageOrder, contentMap]);

  const filteredBlocks = useMemo(() => {
    if (!activePage?.blocks) return [];
    if (!searchQuery) return activePage.blocks;
    const q = searchQuery.toLowerCase();
    return activePage.blocks.filter(b =>
      b.heading?.toLowerCase().includes(q) ||
      b.content?.toLowerCase().includes(q) ||
      b.mediaItems?.some(item => item.caption?.toLowerCase().includes(q) || item.url?.toLowerCase().includes(q))
    );
  }, [activePage?.blocks, searchQuery]);

  // Scrape all text context for AI
  const pageTextContext = useMemo(() => {
    if (!activePage) return "";
    let context = `Page Title: ${activePage.title}. Subtitle: ${activePage.subtitle}. Content: `;
    activePage.blocks?.forEach(b => {
      if (b.heading) context += ` Section: ${b.heading}. `;
      if (b.type === 'text') context += ` ${b.content}. `;
      if (b.type === 'code') context += ` Code snippet: ${b.content}. `;
      b.mediaItems?.forEach(item => {
        if (item.caption) context += ` Media Item Caption: ${item.caption}. `;
      });
    });
    return context;
  }, [activePage]);

  const updatePage = useCallback((updates: Partial<ContentPage>, isDebounced: boolean = false) => {
    if (!activePage) return;
    setContentMap(prev => {
      const next = { ...prev, [activeSection]: { ...prev[activeSection], ...updates } };
      pushToHistory(next, isDebounced);
      return next;
    });
  }, [activePage, activeSection, pushToHistory]);

  const handleRenamePage = useCallback((sectionId: string, newTitle: string) => {
    setContentMap(prev => {
      if (!prev[sectionId]) return prev;
      const next = { ...prev, [sectionId]: { ...prev[sectionId], title: newTitle } };
      pushToHistory(next, true);
      return next;
    });
  }, [pushToHistory]);

  const updateBlock = useCallback((blockId: string, updates: Partial<DocBlock>, isTextEdit: boolean = false) => {
    if (!activePage) return;
    setContentMap(prev => {
      const newBlocks = prev[activeSection].blocks?.map(b => b.id === blockId ? { ...b, ...updates } : b);
      const next = { ...prev, [activeSection]: { ...prev[activeSection], blocks: newBlocks } };
      pushToHistory(next, isTextEdit);
      return next;
    });
  }, [activeSection, activePage, pushToHistory]);

  const startResize = (blockId: string, e: React.MouseEvent) => {
    e.preventDefault();
    const block = activePage?.blocks?.find(b => b.id === blockId);
    if (!block) return;
    const currentWidth = parseFloat((block.width || '100').replace('%', ''));
    resizeRef.current = { blockId, startX: e.clientX, startWidth: currentWidth };
  };

  const handleMovePage = (sectionId: SectionType, direction: 'up' | 'down') => {
    setPageOrder(prev => {
      const idx = prev.indexOf(sectionId);
      if (idx === -1) return prev;
      const newIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const newOrder = [...prev];
      [newOrder[idx], newOrder[newIdx]] = [newOrder[newIdx], newOrder[idx]];
      handleUpdateSettings({ pageOrder: newOrder });
      return newOrder;
    });
  };

  const handleDeletePage = async (sectionId: SectionType) => {
    if (!isAdmin) {
      addToast('Security Exception: Admin access required for deletion.', 'error');
      return;
    }

    showConfirm(
      'Purge Documentation Layer',
      'This will permanently index this knowledge out of the registry. Confirm deletion?',
      async () => {
        await sanityService.deletePage(project.id, sectionId);
        setContentMap(prev => {
          const next = { ...prev };
          delete next[sectionId];
          pushToHistory(next);
          return next;
        });
        setPageOrder(prev => {
          const next = prev.filter(id => id !== sectionId);
          handleUpdateSettings({ pageOrder: next });
          return next;
        });
        if (activeSection === sectionId) setActiveSection('dashboard');
        addToast('Layer Removed Successfully', 'success');
      }
    );
  };

  const handleAddItemToBlock = (blockId: string) => {
    if (!activePage) return;
    setContentMap(prev => {
      const newBlocks = prev[activeSection].blocks?.map(b => {
        if (b.id === blockId && (b.type === 'image' || b.type === 'video' || b.type === 'code')) {
          const newItem = { id: Math.random().toString(36).substr(2, 9), url: '', caption: '' };
          return { ...b, mediaItems: [...(b.mediaItems || []), newItem] };
        }
        return b;
      });
      const next = { ...prev, [activeSection]: { ...prev[activeSection], blocks: newBlocks } };
      pushToHistory(next);
      return next;
    });
  };

  const handleMoveBlock = (blockId: string, direction: 'up' | 'down') => {
    if (!activePage || !activePage.blocks) return;
    setContentMap(prev => {
      const blocks = prev[activeSection].blocks!;
      const currentIndex = blocks.findIndex(b => b.id === blockId);
      const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
      if (newIndex < 0 || newIndex >= blocks.length) return prev;
      const newBlocks = [...blocks];
      const [movedBlock] = newBlocks.splice(currentIndex, 1);
      newBlocks.splice(newIndex, 0, movedBlock);
      const next = { ...prev, [activeSection]: { ...prev[activeSection], blocks: newBlocks } };
      pushToHistory(next);
      return next;
    });
  };

  const handleUpdateMediaItem = (blockId: string, itemId: string, updates: Partial<{ url: string, caption: string }>) => {
    if (!activePage) return;
    setContentMap(prev => {
      const newBlocks = prev[activeSection].blocks?.map(b => {
        if (b.id === blockId) {
          const newMediaItems = b.mediaItems?.map(item => item.id === itemId ? { ...item, ...updates } : item);
          return { ...b, mediaItems: newMediaItems };
        }
        return b;
      });
      const next = { ...prev, [activeSection]: { ...prev[activeSection], blocks: newBlocks } };
      pushToHistory(next, true);
      return next;
    });
  };

  const handleMediaInteraction = (blockId: string, itemId: string, payload: any) => {
    if (payload.lightbox) {
      const block = activePage?.blocks?.find(b => b.id === blockId);
      const item = block?.mediaItems?.find(i => i.id === itemId);
      if (item) {
        setLightboxMedia({
          type: (block?.type === 'video' || item.url.endsWith('.mp4') || item.url.includes('video')) ? 'video' : 'image',
          url: item.url,
          caption: item.caption
        });
      }
    } else {
      handleUpdateMediaItem(blockId, itemId, payload);
    }
  };

  const handleDeleteMediaItem = (blockId: string, itemId: string) => {
    if (!activePage) return;
    setContentMap(prev => {
      const newBlocks = prev[activeSection].blocks?.map(b => {
        if (b.id === blockId) {
          const newMediaItems = b.mediaItems?.filter(item => item.id !== itemId);
          return { ...b, mediaItems: newMediaItems };
        }
        return b;
      });
      const next = { ...prev, [activeSection]: { ...prev[activeSection], blocks: newBlocks } };
      pushToHistory(next);
      return next;
    });
  };

  const addBlock = (type: 'text' | 'code' | 'image' | 'video', extraProps?: Partial<DocBlock>) => {
    if (!activePage) return;
    setContentMap(prev => {
      const initialItems = (type === 'image' || type === 'video' || type === 'code') ? [{ id: Math.random().toString(36).substr(2, 9), url: extraProps?.url || '', caption: extraProps?.caption || '' }] : undefined;
      const newBlock: DocBlock = {
        id: Math.random().toString(36).substr(2, 9), type,
        content: '', width: '100%', align: 'left', layout: 'list', mediaItems: initialItems, gridCols: 2,
        videoControls: true, videoAutoplay: false, videoHoverToPlay: false,
        ...extraProps
      };
      const next = { ...prev, [activeSection]: { ...prev[activeSection], blocks: [...(prev[activeSection].blocks || []), newBlock] } };
      pushToHistory(next);
      return next;
    });
  };

  const openPagePicker = async (blockId: string) => {
    setIsPagePickerOpen(true);
    setPagePickerTargetBlockId(blockId);
    if (allPages.length === 0) {
      const pages = await sanityService.getAllPagesAcrossProjects();
      setAllPages(pages);
    }
  };

  const handleSelectPage = (page: any) => {
    if (!pagePickerTargetBlockId) return;
    const section = contentMap[activeSection];
    if (!section || !section.blocks) return;

    const block = section.blocks.find(b => b.id === pagePickerTargetBlockId);
    if (block && block.type === 'text') {
      const link = `[${page.title}](/${page.projectId}/${page.id})`;
      // Try to insert at the end for simplicity, or we could do more complex cursor logic
      updateBlock(pagePickerTargetBlockId, { content: block.content + (block.content.endsWith(' ') || block.content === '' ? '' : ' ') + link }, true);
      addToast(`Linked to ${page.title}`, 'success');
    }
    setIsPagePickerOpen(false);
    setPagePickerTargetBlockId(null);
  };

  const handleSave = async () => {
    if (!activePage) return;
    setIsPublishing(true);
    const success = await sanityService.updatePage(project.id, activePage);
    if (success) {
      localStorage.removeItem(DRAFT_KEY);
      setIsEditing(false);
      addToast('Registry Updated Successfully', 'success');
    }
    setIsPublishing(false);
  };

  const handleAddPage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPageTitle.trim() || !isAdmin) return;
    const newPage = await sanityService.createPage(project.id, newPageTitle);
    setContentMap(prev => {
      const next = { ...prev, [newPage.id]: newPage };
      pushToHistory(next);
      return next;
    });
    setPageOrder(prev => {
      const next = [...prev, newPage.id];
      handleUpdateSettings({ pageOrder: next });
      return next;
    });
    setActiveSection(newPage.id);
    setIsAddModalOpen(false);
    setNewPageTitle('');
    addToast('New Layer Provisioned', 'success');
  };

  const handleSync = async () => {
    await fetchDocs();
    addToast('Registry Synchronized', 'info');
  };

  const handleShare = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
      addToast('Deep link copied to clipboard', 'success');
    }).catch(() => {
      addToast('Failed to copy link', 'error');
    });
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        // Upload to Sanity instead of base64
        sanityService.uploadImage(file).then((url) => {
          addBlock('image', { url, caption: file.name });
          addToast('Image uploaded to Sanity CDN', 'success');
        }).catch(() => {
          addToast('Image upload failed', 'error');
        });
      };
      // reader.readAsDataURL(file); // Removed Base64 logic
    }
  }, [addBlock]);

  const MarkdownRenderer = ({ content }: { content: string }) => {
    return (
      <div className="doc-content-rich text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-300">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h1: ({ children }) => <h1 className="text-2xl font-black text-[#00334E] dark:text-white mt-12 mb-6 tracking-tight">{children}</h1>,
            h2: ({ children }) => <h2 className="text-xl font-black text-[#00334E] dark:text-white mt-10 mb-4 tracking-tight">{children}</h2>,
            h3: ({ children }) => <h3 className="text-lg font-black text-[#00334E] dark:text-white mt-8 mb-3 tracking-tight">{children}</h3>,
            p: ({ children }) => <p className="mb-5 leading-relaxed">{children}</p>,
            blockquote: ({ children }) => <blockquote className="border-l-4 border-zinc-200 dark:border-zinc-800 pl-4 py-2 my-6 italic text-zinc-500 dark:text-zinc-400">{children}</blockquote>,
            ul: ({ children }) => <ul className="ml-6 list-disc mb-4 space-y-1">{children}</ul>,
            ol: ({ children }) => <ol className="ml-6 list-decimal mb-4 space-y-1">{children}</ol>,
            li: ({ children }) => <li className="pl-1">{children}</li>,
            a: ({ children, href }) => {
              const isInternal = href?.startsWith('/') || (href && !href.includes('://'));
              const handleClick = (e: React.MouseEvent) => {
                if (isInternal && href) {
                  e.preventDefault();
                  window.history.pushState(null, '', href.startsWith('/') ? href : `/${project.id}/${href}`);
                  window.dispatchEvent(new PopStateEvent('popstate'));
                }
              };
              return (
                <a
                  href={href}
                  onClick={handleClick}
                  target={isInternal ? undefined : "_blank"}
                  rel={isInternal ? undefined : "noopener noreferrer"}
                  className="text-[#D4AF37] font-bold underline decoration-zinc-300 dark:decoration-zinc-700 hover:decoration-[#D4AF37] transition-all"
                >
                  {children}
                </a>
              );
            },
            code: ({ node, inline, className, children, ...props }: any) => {
              const match = /language-(\w+)/.exec(className || '');
              return !inline && match ? (
                <CodeBlock code={String(children).replace(/\n$/, '')} />
              ) : (
                <code className="bg-zinc-100 dark:bg-zinc-800 rounded px-1.5 py-0.5 text-[13px] font-mono" {...props}>
                  {children}
                </code>
              );
            },
            table: ({ children }) => (
              <div className="overflow-x-auto my-6 border border-zinc-200 dark:border-zinc-800 rounded-lg">
                <table className="w-full text-left text-sm border-collapse">{children}</table>
              </div>
            ),
            thead: ({ children }) => <thead className="bg-zinc-50 dark:bg-zinc-900/50">{children}</thead>,
            th: ({ children }) => <th className="p-3 font-bold border-b border-zinc-200 dark:border-zinc-800 text-[11px] uppercase tracking-wider text-zinc-500">{children}</th>,
            td: ({ children }) => <td className="p-3 border-b border-zinc-100 dark:border-zinc-800/50 text-zinc-600 dark:text-zinc-400">{children}</td>,
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    );
  };

  const getGridClass = (layout: string | undefined, cols: number | undefined) => {
    if (layout === 'carousel') return 'flex overflow-x-auto snap-x snap-mandatory gap-6 pb-6 no-scrollbar';
    if (layout !== 'grid') return 'flex flex-col gap-8';
    const c = cols || 2;
    if (c === 3) return 'grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6';
    if (c === 4) return 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6';
    return 'grid grid-cols-1 sm:grid-cols-2 gap-6';
  };

  const RightSidebarContent = () => (
    <div className="space-y-12">
      {/* History Controls */}
      {isEditing && (
        <div className="flex gap-2 p-1 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg">
          <button
            onClick={undo}
            disabled={historyIndex <= 0}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-30 disabled:grayscale hover:bg-zinc-200 dark:hover:bg-zinc-800"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" strokeWidth={2.5} /></svg>
            Undo
          </button>
          <button
            onClick={redo}
            disabled={historyIndex >= history.length - 1}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded text-[10px] font-black uppercase tracking-widest transition-all disabled:opacity-30 disabled:grayscale hover:bg-zinc-200 dark:hover:bg-zinc-800"
          >
            Redo
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 10H11a8 8 0 00-8 8v2m18-10l-6 6m6-6l-6-6" strokeWidth={2.5} /></svg>
          </button>
        </div>
      )}

      <div>
        <h4 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-6 border-b border-zinc-100 dark:border-zinc-800 pb-2">Page Index</h4>
        <div className="space-y-4">
          {activePage?.blocks?.filter(b => b.heading).map(block => (
            <div
              key={block.id}
              onClick={() => {
                const el = document.getElementById(block.id);
                if (el) el.scrollIntoView({ behavior: 'smooth' });
                setIsPageNavOpen(false);
              }}
              className={`text-[12px] font-bold cursor-pointer transition-all border-l-2 py-1.5 pl-4 -ml-[2px] ${activeBlockId === block.id ? 'text-[#D4AF37] border-[#D4AF37]' : 'text-zinc-400 hover:text-zinc-900 dark:hover:text-white border-transparent'}`}
            >
              {block.heading}
            </div>
          ))}
          {activeSection === 'quickstarts' && <div className="text-[12px] font-bold text-[#D4AF37] border-l-2 border-[#D4AF37] py-1.5 pl-4 -ml-[2px]">Index Explorer</div>}
        </div>
      </div>

      <div className="space-y-3 pt-6 border-t border-zinc-200 dark:border-zinc-800">
        {isEditing ? (
          <>
            <button
              onClick={() => { handleSave(); setIsPageNavOpen(false); }}
              disabled={isPublishing}
              className="w-full bg-[#00334E] dark:bg-white text-white dark:text-black text-[10px] font-black py-3 rounded uppercase tracking-widest active:scale-95 transition-all shadow-lg"
            >
              {isPublishing ? 'Syncing...' : 'Publish Canvas'}
            </button>
            <button
              onClick={() => { setIsEditing(false); setIsPageNavOpen(false); }}
              className="w-full border border-zinc-200 dark:border-zinc-800 text-zinc-500 text-[10px] font-black py-3 rounded uppercase tracking-widest"
            >
              Discard Changes
            </button>
          </>
        ) : canWrite && (
          <button
            onClick={() => { setIsEditing(true); setIsPageNavOpen(false); }}
            className="w-full bg-zinc-900 border border-zinc-800 text-zinc-400 text-[10px] font-black py-3 rounded uppercase tracking-widest active:scale-95 transition-all"
          >
            Edit Canvas
          </button>
        )}

        <div className="grid grid-cols-1 gap-2 pt-2">
          {!isAdmin && (
            <button
              onClick={() => { setIsAuthModalOpen(true); setIsPageNavOpen(false); }}
              className="w-full border border-zinc-200 dark:border-zinc-800 text-zinc-500 text-[10px] font-black py-3 rounded uppercase tracking-widest active:scale-95 transition-all"
            >
              Elevate Access
            </button>
          )}
          {isAdmin && (
            <button
              onClick={() => { setIsSettingsOpen(true); setIsPageNavOpen(false); }}
              className="w-full border border-zinc-200 dark:border-zinc-800 text-zinc-500 text-[10px] font-black py-3 rounded uppercase tracking-widest active:scale-95 transition-all"
            >
              Lake Security
            </button>
          )}

          <button
            onClick={() => { onBack(); setIsPageNavOpen(false); }}
            className="w-full border border-zinc-200 dark:border-zinc-800 text-zinc-500 text-[10px] font-black py-3 rounded uppercase tracking-widest active:scale-95 transition-all"
          >
            Exit Workspace
          </button>
        </div>
      </div>
      {/* AI Assistant Trigger */}
      <div className="space-y-3">
        <h4 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2">Cognitive Tools</h4>
        <button
          onClick={() => setIsAIChatOpen(true)}
          className="w-full flex items-center justify-center gap-3 bg-[#00334E] dark:bg-[#D4AF37] text-white dark:text-black text-[10px] font-black py-4 rounded-md uppercase tracking-widest active:scale-95 transition-all shadow-lg hover:brightness-110"
        >
          {/* <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M13 10V3L4 14h7v7l9-11h-7z" strokeWidth={2}/></svg> */}
          Ask Rishi
        </button>
      </div>
    </div>
  );

  if (accessLevel === 'none') {
    return (
      <div className="h-screen w-screen bg-[#09090b] flex items-center justify-center font-sans">
        <div className="w-full max-w-md p-10 bg-[#18181b] border border-zinc-800 rounded-lg shadow-2xl m-4">
          <div className="flex flex-col items-center mb-10 text-center">
            <h2 className="text-2xl font-black text-white tracking-tighter mb-2">Restricted Lake</h2>
            <p className="text-zinc-500 text-sm">Authentication required for <strong>{project.name}</strong>.</p>
          </div>
          <form onSubmit={handleAuth} className="space-y-6">
            <input type="password" autoFocus required value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} placeholder="Password" className="w-full bg-[#09090b] border border-zinc-800 rounded px-4 py-3 text-white focus:outline-none focus:border-[#D4AF37]" />
            {authError && <p className="text-red-500 text-[10px] font-bold uppercase tracking-widest text-center">{authError}</p>}
            <button type="submit" className="w-full bg-white text-black py-3 rounded font-black text-xs uppercase tracking-widest active:scale-95 transition-all">Verify Access</button>
            <button type="button" onClick={onBack} className="w-full text-zinc-500 py-2 font-bold text-[10px] uppercase">Exit</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex h-screen bg-white dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 overflow-hidden font-sans relative`}
      onDragEnter={isEditing ? handleDrag : undefined} onDragOver={isEditing ? handleDrag : undefined}
      onDragLeave={isEditing ? handleDrag : undefined} onDrop={isEditing ? handleDrop : undefined}
    >
      {dragActive && isEditing && (
        <div className="fixed inset-0 z-[300] bg-[#D4AF37]/10 border-4 border-dashed border-[#D4AF37] pointer-events-none flex items-center justify-center">
          <div className="bg-white dark:bg-[#09090b] px-8 py-4 rounded-full shadow-2xl font-black text-xs uppercase tracking-widest text-[#D4AF37]">
            Drop to Add Image
          </div>
        </div>
      )}

      {/* Mobile Page Nav Drawer Overlay */}
      <div
        className={`fixed inset-0 bg-black/60 z-[140] transition-opacity duration-300 lg:hidden ${isPageNavOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={() => setIsPageNavOpen(false)}
      />

      {/* Mobile Page Nav Drawer Content */}
      <aside className={`fixed lg:hidden inset-y-0 right-0 w-72 flex flex-col h-full bg-white dark:bg-[#09090b] border-l border-zinc-200 dark:border-zinc-800 shrink-0 select-none z-[150] transform transition-transform duration-300 ${isPageNavOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="px-6 py-6 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center">
          <h4 className="text-[10px] font-black text-zinc-500 uppercase tracking-widest">Page Actions</h4>
          <button onClick={() => setIsPageNavOpen(false)} className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeWidth={2} /></svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-8">
          <RightSidebarContent />
        </div>
      </aside>

      <Sidebar
        projectName={project.name}
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        sections={sidebarSections}
        onAddSection={() => setIsAddModalOpen(true)}
        onDeleteSection={handleDeletePage}
        onMoveSection={handleMovePage}
        onSearch={setSearchQuery}
        searchQuery={searchQuery}
        accessLevel={accessLevel}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        isEditing={isEditing}
        onRenameSection={handleRenamePage}
      />

      <div className="flex-1 flex flex-col min-w-0 relative">
        <TopNav
          project={project}
          onBack={onBack}
          onToggleTheme={onToggleTheme}
          theme={theme}
          searchQuery={searchQuery}
          onSearch={setSearchQuery}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onTogglePageNav={() => setIsPageNavOpen(!isPageNavOpen)}
          onSync={handleSync}
          onShare={handleShare}
        />
        <div className="flex-1 flex overflow-hidden">
          <main ref={mainScrollRef} className="flex-1 overflow-y-auto px-4 md:px-16 py-8 md:py-12 scroll-smooth">
            {loading ? <div className="h-full flex items-center justify-center"><span className="text-[10px] font-black text-zinc-500 uppercase">Indexing...</span></div> : activeSection === 'quickstarts' ? (
              <div className="max-w-4xl mx-auto">
                <div className="mb-14 border-b border-zinc-200 dark:border-zinc-800 pb-12">
                  <h1 className="text-5xl font-black tracking-tight mb-4 text-[#00334E] dark:text-white leading-tight">Quick Start</h1>
                  <p className="text-xl text-zinc-500 font-medium max-w-2xl">Navigation portal for documentation layers in the {project.name} registry.</p>
                </div>
                <QuickStartIndex pages={docPagesForIndex} onSelect={setActiveSection} />
              </div>
            ) : activePage ? (
              <div className="max-w-4xl mx-auto">
                <div className="mb-14 border-b border-zinc-200 dark:border-zinc-800 pb-12">
                  {isEditing && canWrite ? (
                    <div className="space-y-4">
                      <input
                        value={activePage.title}
                        onChange={(e) => updatePage({ title: e.target.value }, true)}
                        className="w-full bg-transparent text-3xl md:text-5xl font-black text-[#00334E] dark:text-white border-b border-zinc-200 dark:border-zinc-800 focus:outline-none py-2"
                        placeholder="Page Title"
                      />
                      <input
                        value={activePage.subtitle}
                        onChange={(e) => updatePage({ subtitle: e.target.value }, true)}
                        className="w-full bg-transparent text-lg md:text-xl text-zinc-500 border-b border-zinc-200 dark:border-zinc-800 focus:outline-none py-1"
                        placeholder="Page Subtitle"
                      />
                    </div>
                  ) : (
                    <div>
                      <h1 className="text-3xl md:text-5xl font-black tracking-tight mb-4 text-[#00334E] dark:text-white leading-tight">{activePage.title}</h1>
                      <p className="text-lg md:text-xl text-zinc-500 font-medium max-w-2xl">{activePage.subtitle}</p>
                    </div>
                  )}
                </div>
                <div className="space-y-12 pb-40">
                  {filteredBlocks.map((block: DocBlock) => (
                    <div key={block.id} id={block.id} data-block-id={block.id} style={{ width: block.width || '100%', marginLeft: block.align === 'center' ? 'auto' : block.align === 'right' ? 'auto' : '0', marginRight: block.align === 'center' ? 'auto' : '0' }} className="scroll-mt-24 group relative transition-[width] duration-75">
                      {isEditing && (
                        <>
                          <BlockSettings block={block} onUpdateBlock={updateBlock} onMoveBlock={handleMoveBlock} onDeleteBlock={(id) => {
                            setContentMap(prev => {
                              const next = { ...prev, [activeSection]: { ...prev[activeSection], blocks: prev[activeSection].blocks!.filter(b => b.id !== id) } };
                              pushToHistory(next);
                              return next;
                            });
                            addToast('Block Removed');
                          }} onAddItem={handleAddItemToBlock} isAdmin={isAdmin} canEditThisBlock={true} />
                          <div onMouseDown={(e) => startResize(block.id, e)} className="absolute right-0 top-0 bottom-0 w-1.5 bg-zinc-400 dark:bg-zinc-700 opacity-0 group-hover:opacity-100 cursor-ew-resize z-40 hover:w-2 hover:bg-[#D4AF37] transition-all" />
                        </>
                      )}
                      <div className={`${block.align === 'center' ? 'text-center' : block.align === 'right' ? 'text-right' : 'text-left'}`}>
                        {block.heading && !isEditing && <h2 className="text-[11px] font-bold mb-4 tracking-[0.3em] text-[#D4AF37] uppercase">{block.heading}</h2>}
                        {isEditing && <input value={block.heading || ''} onChange={(e) => updateBlock(block.id, { heading: e.target.value }, true)} placeholder="Section Header" className="text-[11px] font-bold tracking-[0.2em] uppercase bg-transparent text-[#D4AF37] focus:outline-none w-full mb-4" />}
                        {block.type === 'text' && (
                          isEditing ? (
                            <div className="space-y-3">
                              <div className="flex gap-2 mb-2 p-1 bg-zinc-100/50 dark:bg-zinc-900/50 rounded-lg w-fit border border-zinc-200 dark:border-zinc-800">
                                <button
                                  onClick={() => updateBlock(block.id, { editorMode: 'edit' } as any)}
                                  className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded ${(!block.editorMode || block.editorMode === 'edit') ? 'bg-white dark:bg-zinc-800 text-[#00334E] dark:text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'}`}
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => updateBlock(block.id, { editorMode: 'preview' } as any)}
                                  className={`px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded ${block.editorMode === 'preview' ? 'bg-white dark:bg-zinc-800 text-[#00334E] dark:text-white shadow-sm' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-300'}`}
                                >
                                  Preview
                                </button>
                                <div className="w-[1px] h-4 bg-zinc-200 dark:bg-zinc-800 self-center mx-1" />
                                <button
                                  onClick={() => openPagePicker(block.id)}
                                  className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest rounded text-zinc-500 hover:text-[#D4AF37] transition-colors flex items-center gap-1.5"
                                >
                                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.828a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                                  </svg>
                                  Link Page
                                </button>
                              </div>
                              {(!block.editorMode || block.editorMode === 'edit') ? (
                                <textarea
                                  value={block.content}
                                  onChange={(e) => {
                                    updateBlock(block.id, { content: e.target.value }, true);
                                    e.target.style.height = 'inherit';
                                    e.target.style.height = `${e.target.scrollHeight}px`;
                                  }}
                                  onFocus={(e) => {
                                    e.target.style.height = 'inherit';
                                    e.target.style.height = `${e.target.scrollHeight}px`;
                                  }}
                                  className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-6 text-[14px] leading-relaxed dark:text-zinc-200 focus:outline-none focus:border-[#D4AF37] min-h-[160px] resize-none overflow-hidden transition-all placeholder:text-zinc-400"
                                  placeholder="Compose with Markdown..."
                                />
                              ) : (
                                <div className="p-6 bg-white dark:bg-zinc-900/30 rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800">
                                  <MarkdownRenderer content={block.content} />
                                </div>
                              )}
                            </div>
                          ) : (
                            <MarkdownRenderer content={block.content} />
                          )
                        )}
                        {block.type === 'code' && (<div className={getGridClass(block.layout, block.gridCols)}>{(block.mediaItems || (block.content ? [{ id: block.id + '-legacy', url: block.content, caption: '' }] : [])).map(item => (<div key={item.id} className="relative group/citem">{isEditing ? (<div className="space-y-2"><textarea value={item.url} onChange={(e) => handleUpdateMediaItem(block.id, item.id, { url: e.target.value })} className="w-full bg-black border border-zinc-800 rounded p-4 text-xs font-mono min-h-[160px] text-zinc-300" /><button onClick={() => handleDeleteMediaItem(block.id, item.id)} className="text-[9px] font-bold text-red-500 uppercase">Remove Snippet</button></div>) : <CodeBlock code={item.url} />}</div>))}</div>)}
                        {(block.type === 'image' || block.type === 'video') && (
                          <div className={getGridClass(block.layout, block.gridCols)}>
                            {(block.mediaItems || []).map(item => (
                              <div key={item.id} className={block.layout === 'carousel' ? "shrink-0 w-[85%] sm:w-[70%] snap-center" : "h-full"}>
                                <MultiMediaItem
                                  type={block.type as 'image' | 'video'}
                                  item={item}
                                  isEditing={isEditing}
                                  onUpdate={(u) => handleMediaInteraction(block.id, item.id, u)}
                                  onDelete={() => handleDeleteMediaItem(block.id, item.id)}
                                  videoOptions={{
                                    autoplay: block.videoAutoplay,
                                    controls: block.videoControls !== false,
                                    muted: block.videoAutoplay || block.videoHoverToPlay,
                                    hoverToPlay: block.videoHoverToPlay
                                  }}
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                  {isEditing && (
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-10 border-t border-dashed border-zinc-200 dark:border-zinc-800">
                      {['text', 'code', 'image', 'video'].map(t => (
                        <button
                          key={t}
                          onClick={() => addBlock(t as any)}
                          className="p-4 border border-zinc-200 dark:border-zinc-800 rounded text-[10px] font-bold uppercase tracking-widest text-zinc-500 hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-all"
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ) : <EmptyState onAdd={() => setIsAddModalOpen(true)} canWrite={canWrite} />}
          </main>

          <aside className="hidden lg:block w-72 p-12 border-l border-zinc-200 dark:border-zinc-800 select-none overflow-y-auto bg-zinc-50/30 dark:bg-black/20">
            <div className="sticky top-0">
              <RightSidebarContent />
            </div>
          </aside>
        </div>
      </div>

      {/* AI Chat Side Panel */}
      <AIChatWidget
        isOpen={isAIChatOpen}
        onClose={() => setIsAIChatOpen(false)}
        pageTitle={activePage?.title || 'Layer'}
        pageContext={pageTextContext}
      />

      {/* Toasts */}
      <div className="fixed bottom-6 right-6 z-[200] space-y-3 pointer-events-none">
        {toasts.map(t => (
          <div key={t.id} className={`pointer-events-auto px-6 py-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl flex items-center gap-4 transition-all animate-in slide-in-from-right duration-300`}>
            <div className={`w-2 h-2 rounded-full ${t.type === 'success' ? 'bg-green-500' : t.type === 'error' ? 'bg-red-500' : 'bg-[#D4AF37]'}`} />
            <span className="text-xs font-black uppercase tracking-widest text-zinc-900 dark:text-white">{t.message}</span>
          </div>
        ))}
      </div>

      {/* Custom Confirmation Modal */}
      {confirmDialog.isOpen && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center p-6 bg-black/60 backdrop-blur-md">
          <div className="bg-[#18181b] border border-zinc-800 w-full max-w-sm rounded-lg overflow-hidden shadow-2xl animate-in zoom-in-95">
            <div className="p-8 space-y-6">
              <div className="space-y-2 text-center">
                <h2 className="text-sm font-black uppercase tracking-widest text-[#D4AF37]">{confirmDialog.title}</h2>
                <p className="text-xs font-medium text-zinc-400 leading-relaxed">{confirmDialog.message}</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setConfirmDialog(p => ({ ...p, isOpen: false }))}
                  className="flex-1 py-3 text-[10px] font-black uppercase tracking-widest border border-zinc-800 text-zinc-500 hover:text-white transition-colors"
                >
                  Discard
                </button>
                <button
                  onClick={() => { confirmDialog.onConfirm(); setConfirmDialog(p => ({ ...p, isOpen: false })); }}
                  className="flex-1 py-3 text-[10px] font-black uppercase tracking-widest bg-white text-black hover:bg-zinc-200 active:scale-95 transition-all"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal - Refined Design */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center p-6 bg-black/80 backdrop-blur-xl animate-in fade-in duration-300">
          <div className="bg-[#0c0c0e] border border-zinc-800 w-full max-w-sm rounded-[2rem] overflow-hidden shadow-[0_0_50px_rgba(0,0,0,0.5)] animate-in zoom-in-95 duration-500">
            {/* Modal Header */}
            <div className="px-10 pt-10 pb-6 flex justify-between items-start">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-[#D4AF37] animate-pulse" />
                  <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-[#D4AF37]">Security Vault</h2>
                </div>
                <h3 className="text-xl font-black text-white tracking-tight">Clearance Keys</h3>
              </div>
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="p-2 text-zinc-500 hover:text-white hover:bg-white/5 rounded-full transition-all"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeWidth={2.5} /></svg>
              </button>
            </div>

            <div className="px-10 pb-10 space-y-8">
              {/* Password Fields */}
              <div className="space-y-5">
                {[
                  { id: 'adminPassword', label: 'Admin', icon: '💎' },
                  { id: 'writePassword', label: 'Write', icon: '🛠️' },
                  { id: 'readPassword', label: 'Read', icon: '👁️' }
                ].map(p => (
                  <div key={p.id} className="space-y-2 group">
                    <div className="flex items-center justify-between px-1">
                      <label className="text-[9px] font-black text-zinc-500 uppercase tracking-widest">{p.label} Access</label>
                      <span className="text-xs grayscale">{p.icon}</span>
                    </div>
                    <input
                      type="password"
                      value={(wsSettings as any)[p.id] || ''}
                      onChange={(e) => handleUpdateSettings({ [p.id]: e.target.value })}
                      className="w-full bg-zinc-900/50 border border-zinc-800/50 rounded-2xl px-6 py-4 text-xs text-white focus:outline-none focus:border-[#D4AF37] focus:bg-black transition-all group-hover:border-zinc-700"
                      placeholder={`Set ${p.label.toLowerCase()} clearance key`}
                    />
                  </div>
                ))}
              </div>

              {/* Visibility Card */}
              <div className="p-6 bg-zinc-900/30 border border-zinc-800/50 rounded-3xl space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Visibility Protocol</div>
                    <div className="text-[11px] font-bold text-white uppercase tracking-tight">Admin Only Registry</div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wsSettings.isAdminOnly}
                      onChange={e => handleUpdateSettings({ isAdminOnly: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-zinc-800 rounded-full peer peer-checked:bg-[#D4AF37] transition-all" />
                    <div className="absolute left-[3px] top-[3px] w-[18px] h-[18px] bg-zinc-500 rounded-full peer-checked:translate-x-5 peer-checked:bg-white transition-all shadow-lg" />
                  </label>
                </div>
                <p className="text-[9px] font-medium text-zinc-500 leading-relaxed uppercase tracking-wider">
                  When enabled, this document lake is completely indexed out of the common registry for non-authorized entities.
                </p>
              </div>

              {/* Action Button */}
              <button
                onClick={() => {
                  setIsSettingsOpen(false);
                  addToast('Security parameters synchronized', 'success');
                }}
                className="w-full bg-[#D4AF37] text-black py-5 rounded-2xl font-black text-[11px] uppercase tracking-[0.2em] active:scale-[0.98] transition-all shadow-[0_10px_30px_rgba(212,175,55,0.15)] hover:brightness-110"
              >
                Seal & Synchronize
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Overlay */}
      {lightboxMedia && (
        <div
          className="fixed inset-0 z-[500] bg-black/95 backdrop-blur-md flex flex-col animate-in fade-in duration-200"
          onClick={() => setLightboxMedia(null)}
        >
          {/* Toolbar */}
          <div className="flex items-center justify-between p-4 bg-gradient-to-b from-black/80 to-transparent absolute top-0 inset-x-0 z-20">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#D4AF37] flex items-center justify-center text-black font-black text-xs">P</div>
              <div className="text-white font-bold text-sm tracking-tight">{lightboxMedia.caption || 'Preview'}</div>
            </div>
            <div className="flex items-center gap-4">
              <a
                href={lightboxMedia.url}
                target="_blank"
                rel="noopener noreferrer"
                download
                onClick={(e) => e.stopPropagation()}
                className="p-2 text-zinc-400 hover:text-white transition-colors rounded-full hover:bg-white/10"
                title="Download"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              </a>
              <button
                onClick={() => setLightboxMedia(null)}
                className="p-2 text-zinc-400 hover:text-white transition-colors rounded-full hover:bg-white/10"
              >
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 flex items-center justify-center p-4 overflow-hidden relative">
            {lightboxMedia.type === 'image' ? (
              <img
                src={lightboxMedia.url}
                className="max-h-[85vh] max-w-[90vw] object-contain shadow-2xl rounded-sm animate-in zoom-in-95 duration-300"
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <div
                className="w-full max-w-5xl aspect-video bg-black rounded-lg overflow-hidden shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <video
                  src={lightboxMedia.url}
                  className="w-full h-full object-contain"
                  controls
                  autoPlay
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Auth Modal */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center p-6 bg-black/60 backdrop-blur-md">
          <div className="bg-[#18181b] border border-zinc-800 w-full max-w-md rounded-lg overflow-hidden shadow-2xl">
            <div className="px-8 py-6 border-b border-zinc-800 flex justify-between items-center">
              <h2 className="text-sm font-black uppercase text-[#D4AF37]">Elevate Access</h2>
              <button onClick={() => setIsAuthModalOpen(false)} className="text-zinc-500 hover:text-white"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeWidth={2} /></svg></button>
            </div>
            <div className="p-8 space-y-6">
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Enter the contributor or admin key to unlock permissions.</p>
              <form onSubmit={handleAuth} className="space-y-4">
                <input type="password" autoFocus required value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} placeholder="Access Key" className="w-full bg-black border border-zinc-800 rounded px-4 py-3 text-sm text-white focus:outline-none focus:border-[#D4AF37]" />
                {authError && <p className="text-red-500 text-[10px] font-bold uppercase tracking-widest text-center">{authError}</p>}
                <button type="submit" className="w-full bg-white text-black py-3 rounded font-black text-[10px] uppercase tracking-widest active:scale-95 transition-all">Verify Key</button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Add Page Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center p-6 bg-black/40 backdrop-blur-sm">
          <div className="bg-[#18181b] border border-zinc-800 w-full max-w-md rounded overflow-hidden shadow-2xl animate-in zoom-in-95">
            <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center"><h2 className="text-[10px] font-black uppercase text-[#D4AF37]">New Layer</h2><button onClick={() => setIsAddModalOpen(false)} className="text-zinc-500 hover:text-white"><svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeWidth={2} /></svg></button></div>
            <form onSubmit={handleAddPage} className="p-8 space-y-6">
              <input autoFocus required value={newPageTitle} onChange={e => setNewPageTitle(e.target.value)} className="w-full bg-black border border-zinc-800 rounded px-4 py-3 text-sm text-white focus:outline-none focus:border-[#D4AF37]" placeholder="Page Title" />
              <div className="flex gap-3"><button type="button" onClick={() => setIsAddModalOpen(false)} className="flex-1 py-3 text-[10px] font-black uppercase border border-zinc-800 text-zinc-500 hover:text-white transition-colors">Cancel</button><button type="submit" className="flex-1 py-3 text-[10px] font-black uppercase bg-white text-black active:scale-95 transition-all">Provision</button></div>
            </form>
          </div>
        </div>
      )}
      {/* Page Picker Modal */}
      {isPagePickerOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-6 bg-black/60 backdrop-blur-md">
          <div className="bg-[#18181b] border border-zinc-800 w-full max-w-lg rounded-xl overflow-hidden shadow-2xl animate-in zoom-in-95">
            <div className="px-8 py-6 border-b border-zinc-800 flex justify-between items-center">
              <div>
                <h2 className="text-sm font-black uppercase tracking-[0.2em] text-[#D4AF37]">Reference Library</h2>
                <p className="text-[10px] font-bold text-zinc-500 uppercase mt-1">Select a layer to interconnect</p>
              </div>
              <button
                onClick={() => { setIsPagePickerOpen(false); setPagePickerTargetBlockId(null); }}
                className="text-zinc-500 hover:text-white p-2 hover:bg-white/5 rounded-full transition-all"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeWidth={2} /></svg>
              </button>
            </div>

            <div className="p-8 space-y-6">
              <div className="relative">
                <input
                  autoFocus
                  value={pagePickerSearch}
                  onChange={e => setPagePickerSearch(e.target.value)}
                  className="w-full bg-black border border-zinc-800 rounded-lg px-6 py-4 text-xs text-white focus:outline-none focus:border-[#D4AF37] transition-colors"
                  placeholder="Filter by title or project..."
                />
                <svg className="w-4 h-4 absolute right-4 top-1/2 -translate-y-1/2 text-zinc-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeWidth={2.5} /></svg>
              </div>

              <div className="max-h-[400px] overflow-y-auto pr-2 space-y-2 custom-scrollbar">
                {allPages
                  .filter(p =>
                    p.title.toLowerCase().includes(pagePickerSearch.toLowerCase()) ||
                    p.projectName.toLowerCase().includes(pagePickerSearch.toLowerCase())
                  )
                  .map((p, idx) => (
                    <button
                      key={`${p.projectId}-${p.id}-${idx}`}
                      onClick={() => handleSelectPage(p)}
                      className="w-full group flex items-center justify-between p-4 bg-zinc-900/50 hover:bg-[#D4AF37]/10 border border-zinc-800 hover:border-[#D4AF37]/30 rounded-lg transition-all text-left"
                    >
                      <div>
                        <div className="text-[11px] font-black text-white group-hover:text-[#D4AF37] transition-colors uppercase tracking-wider">{p.title}</div>
                        <div className="text-[9px] font-bold text-zinc-500 uppercase mt-1 tracking-widest">{p.projectName}</div>
                      </div>
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                        <svg className="w-4 h-4 text-[#D4AF37]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101" strokeWidth={2.5} /></svg>
                      </div>
                    </button>
                  ))}

                {allPages.length === 0 && (
                  <div className="text-center py-12">
                    <div className="w-10 h-10 border-2 border-zinc-800 border-t-[#D4AF37] rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Scanning Registry...</p>
                  </div>
                )}

                {allPages.length > 0 && allPages.filter(p =>
                  p.title.toLowerCase().includes(pagePickerSearch.toLowerCase()) ||
                  p.projectName.toLowerCase().includes(pagePickerSearch.toLowerCase())
                ).length === 0 && (
                    <p className="text-center py-8 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">No matching layers found</p>
                  )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentationView;
