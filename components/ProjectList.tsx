
import React, { useState } from 'react';
import { Project } from '../types.ts';
import { sanityService } from '../services/sanityService.ts';

interface ProjectListProps {
  projects: Project[];
  onSelectProject: (p: Project) => void;
  onRefresh: () => void;
  onToggleTheme: () => void;
  theme: 'light' | 'dark';
}

const EMOJI_OPTIONS = [
  '📄', '📖', '📚', '🛠️', '🚀', '💡', '🛡️', '📦', '🎨', '📊',
  '🌐', '📱', '💻', '⚙️', '🔍', '📝', '⚡', '💎', '🎯', '🔥',
  '🌈', '✨', '🧩', '🧪', '📡', '🔒', '🔑', '📈', '🌍', '🏗️'
];

interface ThemeProfile {
  bg: string;
  darkBg: string;
  border: string;
  darkBorder: string;
  accent: string;
}

// Subdued, professional color profiles that respect light/dark modes
const CARD_PROFILES: ThemeProfile[] = [
  { bg: 'bg-zinc-50', darkBg: 'dark:bg-zinc-900', border: 'border-zinc-200', darkBorder: 'dark:border-zinc-800', accent: 'text-[#D4AF37]' },
  { bg: 'bg-slate-50', darkBg: 'dark:bg-[#0c0c0e]', border: 'border-slate-200', darkBorder: 'dark:border-zinc-800', accent: 'text-blue-500' },
  { bg: 'bg-white', darkBg: 'dark:bg-black', border: 'border-zinc-100', darkBorder: 'dark:border-zinc-900', accent: 'text-emerald-500' },
  { bg: 'bg-indigo-50/30', darkBg: 'dark:bg-indigo-950/10', border: 'border-indigo-100', darkBorder: 'dark:border-indigo-900/50', accent: 'text-indigo-500' },
];

interface ConfirmDialogState {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
}

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

const ProjectList: React.FC<ProjectListProps> = ({ projects, onSelectProject, onRefresh, onToggleTheme, theme }) => {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState>({
    isOpen: false, title: '', message: '', onConfirm: () => { }
  });
  const [deletePasswordInput, setDeletePasswordInput] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [targetProjectId, setTargetProjectId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const [newProject, setNewProject] = useState<Omit<Project, 'id'>>({
    name: '',
    version: '1.0.0',
    description: '',
    icon: '📄',
    accentColor: '#00334E',
    category: 'Report',
    location: 'Global',
    date: 'Feb 2025',
    deletePassword: '',
    settings: { isLocked: false, isAdminOnly: false }
  });

  const filteredProjects = projects.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      await sanityService.createProject(newProject);
      setIsModalOpen(false);
      onRefresh();
    } catch (err) {
      console.error('Persistence issue:', err);
      setIsModalOpen(false);
      onRefresh();
    } finally {
      setIsCreating(false);
      setNewProject({
        name: '', version: '1.0.0', description: '', icon: '📄',
        accentColor: '#00334E', category: 'Report', location: 'Global',
        date: 'Feb 2025', deletePassword: '',
        settings: { isLocked: false, isAdminOnly: false }
      });
    }
  };

  const showConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmDialog({ isOpen: true, title, message, onConfirm });
  };

  const handleDeleteInitiate = (e: React.MouseEvent, p: Project) => {
    e.stopPropagation();
    setTargetProjectId(p.id);
    setDeletePasswordInput('');
    setDeleteError('');
    showConfirm(
      'Purge Workspace',
      `Confirm permanent deletion of ${p.name}.`,
      () => { }
    );
  };

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const handleConfirmDelete = async () => {
    const project = projects.find(p => p.id === targetProjectId);
    if (!project) return;

    if (project.deletePassword && deletePasswordInput !== project.deletePassword) {
      setDeleteError('Key verification failed.');
      return;
    }

    try {
      const result = await sanityService.deleteProject(project.id);
      if (result.success) {
        showToast(`Workspace "${project.name}" purged successfully`, 'success');
        setConfirmDialog(p => ({ ...p, isOpen: false }));
        onRefresh();
      } else {
        showToast(`Purge failed: ${result.code || 'UNKNOWN'}`, 'error');
        setDeleteError(`System Error: ${result.code || 'FAIL'}`);
      }
    } catch (err) {
      showToast('Critical system synchronization failure', 'error');
      setDeleteError('System synchronization failed.');
    }
  };

  const getProfile = (id: string) => {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = id.charCodeAt(i) + ((hash << 5) - hash);
    }
    return CARD_PROFILES[Math.abs(hash) % CARD_PROFILES.length];
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#050505] transition-colors duration-500 font-sans">
      <header className="fixed top-0 inset-x-0 h-20 bg-white/80 dark:bg-[#050505]/80 backdrop-blur-xl border-b border-zinc-100 dark:border-zinc-900/50 z-50 px-6 md:px-12">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between">
          <div className="flex items-center gap-4 cursor-pointer" onClick={() => window.location.reload()}>
            <img
              src="logo-alternative.png"
              alt="Logo"
              className="size-44 mt-4 -mx-6 lg:mx-0 object-contain"
            />
          </div>

          <div className="flex items-center gap-4">
            <div className="relative group hidden lg:block">
              <input
                type="text"
                placeholder="Search registry..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-64 bg-zinc-100 dark:bg-zinc-900 border border-transparent dark:border-zinc-800 rounded-lg px-12 py-2 text-xs font-bold focus:outline-none focus:bg-zinc-200 dark:focus:bg-zinc-800 transition-all dark:text-zinc-100"
              />
              <svg className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeWidth={2.5} /></svg>
            </div>

            <button onClick={onToggleTheme} className="p-3 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-400 transition-all">
              {theme === 'dark' ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41m12.72-12.72l-1.41 1.41" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z" />
                </svg>
              )}
            </button>

            <button
              onClick={() => setIsModalOpen(true)}
              className="bg-[#00334E] dark:bg-white text-white dark:text-black px-4 md:px-6 py-2.5 rounded-lg text-[10px] lg:text-xs font-black uppercase tracking-widest transition-all active:scale-95 shadow-lg shadow-[#00334E]/20 dark:shadow-white/5"
            >
              <svg className="w-4 h-4 font-bold" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" stroke="#000000"><g id="SVGRepo_bgCarrier" stroke-width="0"></g><g id="SVGRepo_tracerCarrier" stroke-linecap="round" stroke-linejoin="round"></g><g id="SVGRepo_iconCarrier"> <path d="M5 12H19" stroke="#000000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path> <path d="M12 5L12 19" stroke="#000000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path> </g></svg>
            </button>
          </div>
        </div>
      </header>

      <main className="pt-36 pb-24 px-6 md:px-12 max-w-7xl mx-auto">
        <div className="mb-16">
          <p className="text-[#D4AF37] text-[10px] font-black uppercase tracking-[0.5em] mb-4">Registry</p>
          <h1 className="text-5xl md:text-7xl font-black text-zinc-900 dark:text-white tracking-tighter leading-none mb-6">
            Workspace Lakes
          </h1>
          <p className="text-zinc-500 dark:text-zinc-500 text-sm font-medium max-w-lg leading-relaxed">
            Professional documentation layers synthesized for enterprise precision. Navigate the registry to explore technical standards.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-8">
          {filteredProjects.map((p) => {
            const profile = getProfile(p.id);
            return (
              <div
                key={p.id}
                onClick={() => onSelectProject(p)}
                className={`group relative flex flex-col mx-auto w-80 lg:w-[400px] h-80 rounded-xl border ${profile.border} ${profile.darkBorder} ${profile.bg} ${profile.darkBg} overflow-hidden transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-zinc-200 dark:hover:shadow-black/40`}
              >
                {/* Accent line at top */}
                <div className={`h-1.5 w-full bg-current ${profile.accent} opacity-20`} />

                <div className="p-8 md:p-10 h-full flex flex-col">
                  <div className="flex justify-between items-start mb-6">
                    <span className={`text-[10px] font-black uppercase tracking-[0.3em] ${profile.accent}`}>
                      {p.category || 'REPORT'}
                    </span>
                    <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-600">
                      {p.version}
                    </span>
                  </div>

                  <h2 className="text-3xl font-black text-zinc-900 dark:text-white tracking-tighter leading-[1.1] mb-6">
                    {p.name}
                  </h2>

                  <p className="text-zinc-500 dark:text-zinc-400 text-xs md:text-sm font-medium leading-relaxed line-clamp-4">
                    {p.description || "Detailed technical report and documentation standards for this specialized workspace lake."}
                  </p>

                  <div className="mt-auto flex items-center justify-between">
                    <button className="bg-zinc-900 dark:bg-white px-7 py-3 rounded-lg group-hover:scale-105 transition-transform active:scale-95">
                      <span className="text-[11px] font-black text-white dark:text-black uppercase tracking-widest">Read Article</span>
                    </button>

                    <button
                      onClick={(e) => handleDeleteInitiate(e, p)}
                      className="p-3 text-zinc-300 dark:text-zinc-700 hover:text-red-500 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" strokeWidth={2.5} /></svg>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Creation card */}
          <div
            onClick={() => setIsModalOpen(true)}
            className="relative flex flex-col mx-auto w-80 lg:w-[400px] h-80 aspect-[4/5] sm:aspect-[3/4.5] group cursor-pointer border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl transition-all hover:border-[#D4AF37] dark:hover:border-[#D4AF37] hover:bg-zinc-50 dark:hover:bg-white/5"
          >
            <div className="m-auto flex flex-col items-center gap-6">
              <div className="w-14 h-14 rounded-xl border-2 border-zinc-100 dark:border-zinc-800 flex items-center justify-center text-zinc-300 group-hover:scale-110 group-hover:border-[#D4AF37] group-hover:text-[#D4AF37] transition-all">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 6v6m0 0v6m0-6h6m-6 0H6" strokeWidth={3} /></svg>
              </div>
              <span className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-200 transition-colors">
                Initialize Lake
              </span>
            </div>
          </div>
        </div>

        <div className="mt-16 flex justify-center">
          <button
            onClick={() => {
              window.history.pushState(null, '', '/admin');
              // Trigger popstate manually for App.tsx to catch it since pushState doesn't trigger it by default for the same framework
              window.dispatchEvent(new PopStateEvent('popstate'));
            }}
            className="px-6 py-2 rounded-full border border-zinc-200 dark:border-zinc-800 text-xs font-bold text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors uppercase tracking-wider"
          >
            Admin Access
          </button>
        </div>
      </main>

      {/* Confirmation Modal */}
      {confirmDialog.isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-black/70 backdrop-blur-md">
          <div className="bg-[#18181b] border border-zinc-800 w-full max-w-sm rounded-xl overflow-hidden shadow-2xl animate-in zoom-in-95">
            <div className="p-10 space-y-8 text-center">
              <div className="space-y-3">
                <h2 className="text-sm font-black uppercase tracking-[0.2em] text-[#D4AF37]">{confirmDialog.title}</h2>
                <p className="text-xs font-medium text-zinc-400 leading-relaxed">{confirmDialog.message}</p>
              </div>

              <div className="space-y-4">
                <input
                  type="password" autoFocus required
                  value={deletePasswordInput}
                  onChange={e => setDeletePasswordInput(e.target.value)}
                  className="w-full bg-black border border-zinc-800 rounded-lg px-6 py-4 text-xs text-white focus:outline-none focus:border-red-500 transition-colors"
                  placeholder="Registry Admin Key"
                />
                {deleteError && <p className="text-red-500 text-[9px] font-black uppercase tracking-widest">{deleteError}</p>}

                <div className="flex gap-4">
                  <button
                    onClick={() => setConfirmDialog(p => ({ ...p, isOpen: false }))}
                    className="flex-1 py-4 text-[10px] font-black uppercase tracking-widest border border-zinc-800 text-zinc-500 hover:text-white transition-colors rounded-lg"
                  >
                    Discard
                  </button>
                  <button
                    onClick={handleConfirmDelete}
                    className="flex-1 py-4 text-[10px] font-black uppercase tracking-widest bg-red-600 text-white hover:bg-red-700 active:scale-95 transition-all rounded-lg shadow-lg shadow-red-600/20"
                  >
                    Confirm
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Provisioning Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#0c0c0e] border border-zinc-200 dark:border-zinc-800 w-full max-w-lg rounded-xl overflow-hidden shadow-2xl animate-in zoom-in-95">
            <div className="px-10 py-8 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center">
              <div>
                <h2 className="text-[11px] font-black uppercase tracking-[0.3em] text-[#D4AF37]">Lake Provisioning</h2>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeWidth={2.5} /></svg>
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="p-10 space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Icon</label>
                  <button
                    type="button"
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    className="w-full h-10 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-lg flex items-center justify-center text-xl hover:border-zinc-300 transition-all"
                  >
                    {newProject.icon}
                  </button>
                  {showEmojiPicker && (
                    <div className="absolute top-24 left-10 right-10 bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl p-5 shadow-2xl z-[160] grid grid-cols-6 gap-3">
                      {EMOJI_OPTIONS.map(e => (
                        <button key={e} type="button" onClick={() => { setNewProject({ ...newProject, icon: e }); setShowEmojiPicker(false); }} className="p-3 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-2xl active:scale-90 transition-all">{e}</button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="space-y-3">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Workspace Name</label>
                  <input required autoFocus value={newProject.name} onChange={e => setNewProject({ ...newProject, name: e.target.value })} className="w-full h-10 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-lg px-6 text-sm font-bold focus:outline-none focus:border-zinc-400 dark:text-zinc-100 placeholder:text-zinc-400" placeholder="e.g. Design Report" />
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Abstract</label>
                <textarea rows={2} value={newProject.description} onChange={e => setNewProject({ ...newProject, description: e.target.value })} className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-lg p-6 text-sm font-medium focus:outline-none focus:border-zinc-400 resize-none dark:text-zinc-100 placeholder:text-zinc-400" placeholder="A brief synthesis of the scope..." />
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Administrative Key</label>
                <input
                  type="password" required
                  value={newProject.deletePassword}
                  onChange={e => setNewProject({ ...newProject, deletePassword: e.target.value })}
                  className="w-full h-14 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-lg px-6 text-sm font-bold focus:outline-none focus:border-[#00334E] dark:text-zinc-100 placeholder:text-zinc-400"
                  placeholder="Set management password"
                />
              </div>

              <div className="space-y-3 pb-4 border-b border-zinc-100 dark:border-zinc-800">
                <label className="flex items-center gap-3 cursor-pointer group">
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={newProject.settings?.isAdminOnly}
                      onChange={e => setNewProject(prev => ({
                        ...prev,
                        settings: { ...prev.settings!, isAdminOnly: e.target.checked }
                      }))}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-zinc-200 dark:bg-zinc-800 rounded-full peer peer-checked:bg-[#D4AF37] transition-all" />
                    <div className="absolute left-1 top-1 w-3 h-3 bg-white dark:bg-zinc-400 rounded-full peer-checked:translate-x-5 transition-all" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest group-hover:text-zinc-900 dark:group-hover:text-zinc-200 transition-colors">Admin Only Visibility</span>
                    <span className="text-[8px] font-bold text-zinc-400 dark:text-zinc-600 uppercase tracking-wider">Hide from common registry until admin login</span>
                  </div>
                </label>
              </div>

              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 text-[10px] font-black uppercase tracking-widest text-zinc-500 bg-zinc-100 dark:bg-zinc-900 rounded-lg transition-colors hover:bg-zinc-200">Discard</button>
                <button disabled={isCreating} className="flex-[2] py-4 text-[10px] font-black uppercase tracking-widest text-white bg-[#00334E] dark:bg-white dark:text-black rounded-lg active:scale-95 transition-all shadow-xl shadow-[#00334E]/20">
                  {isCreating ? 'Provisioning...' : 'Deploy Workspace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Toasts */}
      <div className="fixed bottom-6 right-6 z-[250] space-y-3 pointer-events-none">
        {toasts.map(t => (
          <div key={t.id} className="pointer-events-auto px-6 py-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl flex items-center gap-4 transition-all animate-in slide-in-from-right duration-300">
            <div className={`w-2 h-2 rounded-full ${t.type === 'success' ? 'bg-green-500' : t.type === 'error' ? 'bg-red-500' : 'bg-[#D4AF37]'}`} />
            <span className="text-xs font-black uppercase tracking-widest text-zinc-900 dark:text-white">{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProjectList;
