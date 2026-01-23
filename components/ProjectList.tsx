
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

const ProjectList: React.FC<ProjectListProps> = ({ projects, onSelectProject, onRefresh, onToggleTheme, theme }) => {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  
  // Deletion state
  const [deleteConfirmProject, setDeleteConfirmProject] = useState<Project | null>(null);
  const [deletePasswordInput, setDeletePasswordInput] = useState('');
  const [deleteError, setDeleteError] = useState('');

  const [newProject, setNewProject] = useState<Omit<Project, 'id'>>({
    name: '',
    version: '1.0.0',
    description: '',
    icon: '📄',
    accentColor: '#00334E',
    category: 'Application',
    location: 'Global',
    date: 'Feb 2025',
    deletePassword: ''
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
      // Reset form
      setNewProject({
        name: '', version: '1.0.0', description: '', icon: '📄', 
        accentColor: '#00334E', category: 'Application', location: 'Global', 
        date: 'Feb 2025', deletePassword: ''
      });
    }
  };

  const handleDeleteInitiate = (e: React.MouseEvent, p: Project) => {
    e.stopPropagation();
    setDeleteConfirmProject(p);
    setDeletePasswordInput('');
    setDeleteError('');
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmProject) return;
    
    // Check password
    if (deleteConfirmProject.deletePassword && deletePasswordInput !== deleteConfirmProject.deletePassword) {
      setDeleteError('Incorrect password. Deletion aborted.');
      return;
    }

    try {
      await sanityService.deleteProject(deleteConfirmProject.id);
      setDeleteConfirmProject(null);
      onRefresh();
    } catch (err) {
      setDeleteError('Failed to delete workspace.');
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#050505] transition-colors duration-500 font-sans">
      {/* Refined Minimalist Header */}
      <header className="fixed top-0 inset-x-0 h-16 bg-white/80 dark:bg-[#050505]/80 backdrop-blur-xl border-b border-zinc-200 dark:border-zinc-900 z-50 px-6 md:px-12">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between">
          <div className="flex items-center gap-4 cursor-pointer" onClick={() => window.location.reload()}>
            <img 
              src="https://copilot.microsoft.com/th/id/BCO.a81fc92a-d59d-4cb3-b2a4-711bc7a6d333.png" 
              alt="Logo" 
              className="w-8 h-8 object-contain dark:invert"
            />
            <span className="text-2xl font-black tracking-tighter text-[#00334E] dark:text-zinc-100">CoVedA</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative group hidden sm:block">
              <input 
                type="text" 
                placeholder="Search lakes..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-64 bg-zinc-100 dark:bg-zinc-900 border border-transparent dark:border-zinc-800 rounded px-10 py-2 text-xs focus:outline-none transition-all dark:text-zinc-100"
              />
              <svg className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeWidth={2}/></svg>
            </div>
            
            <button onClick={onToggleTheme} className="p-2.5 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 hover:text-[#00334E] dark:hover:text-white transition-all border border-transparent dark:border-zinc-800">
              {theme === 'dark' ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41m12.72-12.72l-1.41 1.41" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z" />
                </svg>
              )}
            </button>
            
            <button 
              onClick={() => setIsModalOpen(true)}
              className="bg-zinc-900 dark:bg-white text-white dark:text-black px-5 py-2 rounded text-xs font-bold transition-all active:scale-95 whitespace-nowrap"
            >
              Create Workspace
            </button>
          </div>
        </div>
      </header>

      <main className="pt-32 pb-24 px-6 md:px-12 max-w-7xl mx-auto">
        {/* Registry Heading Section */}
        <div className="mb-12">
          <p className="text-[#D4AF37] text-[10px] font-black uppercase tracking-[0.3em] mb-2">Registry</p>
          <h1 className="text-5xl md:text-6xl font-black text-zinc-900 dark:text-white tracking-tighter leading-none mb-8">
            Workspace Lakes
          </h1>
          <div className="w-full h-px bg-zinc-200 dark:bg-zinc-800/50" />
        </div>

        {/* Project Lakes Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((p) => (
            <div 
              key={p.id}
              onClick={() => onSelectProject(p)}
              className="flex flex-col group cursor-pointer bg-white dark:bg-[#0c0c0e]/50 border border-zinc-200 dark:border-zinc-800 rounded-lg overflow-hidden hover:border-zinc-400 dark:hover:border-zinc-700 transition-all relative"
            >
              <div className="p-8 flex flex-col h-full">
                {/* Meta Header */}
                <div className="flex justify-between items-start mb-6">
                  <div 
                    className="w-10 h-10 rounded flex items-center justify-center text-xl shadow-sm"
                    style={{ backgroundColor: p.accentColor || '#00334E' }}
                  >
                    <span className="text-white drop-shadow-sm">{p.icon}</span>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500">{p.version}</p>
                    <p className="text-[9px] font-black text-[#D4AF37] uppercase tracking-widest mt-1">Live</p>
                  </div>
                </div>

                {/* Body */}
                <h4 className="text-xl font-black text-zinc-900 dark:text-zinc-100 mb-2 tracking-tight">
                  {p.name}
                </h4>
                <p className="text-zinc-500 dark:text-zinc-500 text-xs leading-relaxed line-clamp-2 mb-10 font-medium">
                  {p.description || "The core reference for syntax and architectural standards."}
                </p>

                {/* Footer Meta */}
                <div className="mt-auto pt-4 border-t border-zinc-100 dark:border-zinc-900 flex items-center justify-between">
                  <span className="text-[9px] font-black uppercase tracking-widest text-zinc-400 dark:text-zinc-600">
                    {p.category || "Application"}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-[9px] font-bold text-zinc-400 dark:text-zinc-600 uppercase tracking-widest">
                      {p.date || "Feb 2025"}
                    </span>
                    <button 
                      onClick={(e) => handleDeleteInitiate(e, p)}
                      className="opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-red-500 transition-all p-1"
                      title="Delete Workspace"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" strokeWidth={2}/></svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Deploy Placeholder Card */}
          <div 
            onClick={() => setIsModalOpen(true)}
            className="flex flex-col group cursor-pointer"
          >
            <div className="h-full min-h-[280px] rounded-lg border-2 border-dashed border-zinc-200 dark:border-zinc-900 flex flex-col items-center justify-center gap-4 transition-all hover:bg-zinc-50 dark:hover:bg-white/[0.02] hover:border-zinc-400 dark:hover:border-zinc-800">
              <div className="w-10 h-10 rounded border border-zinc-200 dark:border-zinc-800 flex items-center justify-center text-zinc-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 6v6m0 0v6m0-6h6m-6 0H6" strokeWidth={2}/></svg>
              </div>
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-400 group-hover:text-zinc-900 dark:group-hover:text-zinc-200">
                Deploy Knowledge Lake
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* Workspace Creation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white dark:bg-[#0c0c0e] border border-zinc-200 dark:border-zinc-800 w-full max-w-xl rounded-lg overflow-hidden shadow-2xl animate-in zoom-in-95">
            <div className="px-8 py-6 border-b border-zinc-100 dark:border-zinc-800 flex justify-between items-center">
              <div>
                <h2 className="text-[11px] font-black uppercase tracking-[0.2em] text-[#D4AF37]">Lake Provisioning</h2>
                <p className="text-[10px] font-bold text-zinc-500 mt-1">Configure registry parameters for the workspace.</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeWidth={2}/></svg>
              </button>
            </div>
            
            <form onSubmit={handleCreateProject} className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Visual Identifier</label>
                  <div className="relative">
                    <button 
                      type="button"
                      onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                      className="w-full h-12 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded flex items-center justify-center text-2xl hover:border-zinc-300 transition-all"
                    >
                      {newProject.icon}
                    </button>
                    {showEmojiPicker && (
                      <div className="absolute top-full left-0 mt-2 w-full bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded p-3 shadow-2xl z-50 grid grid-cols-6 gap-2">
                        {EMOJI_OPTIONS.map(e => (
                          <button key={e} type="button" onClick={() => { setNewProject({...newProject, icon: e}); setShowEmojiPicker(false); }} className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded text-xl active:scale-90 transition-transform">{e}</button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Workspace Name</label>
                  <input required autoFocus value={newProject.name} onChange={e => setNewProject({...newProject, name: e.target.value})} className="w-full h-12 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded px-5 text-sm font-bold focus:outline-none focus:border-zinc-400 dark:text-zinc-100" placeholder="e.g. Janus Portal" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Lake Abstract</label>
                <textarea rows={2} value={newProject.description} onChange={e => setNewProject({...newProject, description: e.target.value})} className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded p-5 text-sm font-medium focus:outline-none focus:border-zinc-400 resize-none dark:text-zinc-100" placeholder="Scope of knowledge..." />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Delete Password</label>
                <input 
                  type="password" 
                  required 
                  value={newProject.deletePassword} 
                  onChange={e => setNewProject({...newProject, deletePassword: e.target.value})} 
                  className="w-full h-12 bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded px-5 text-sm font-bold focus:outline-none focus:border-red-400/50 dark:text-zinc-100" 
                  placeholder="Set management password" 
                />
              </div>

              <div className="flex gap-4 pt-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-3 text-[10px] font-black uppercase tracking-widest text-zinc-500 bg-zinc-100 dark:bg-zinc-900 rounded">Discard</button>
                <button disabled={isCreating} className="flex-[2] py-3 text-[10px] font-black uppercase tracking-widest text-white bg-zinc-900 dark:bg-white dark:text-black rounded active:scale-[0.98] transition-all">
                  {isCreating ? 'Provisioning...' : 'Deploy Workspace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmProject && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white dark:bg-[#0c0c0e] border border-red-900/30 w-full max-sm rounded-lg overflow-hidden shadow-2xl">
            <div className="px-6 py-5 border-b border-zinc-100 dark:border-zinc-900 flex justify-between items-center">
              <div>
                <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-red-500">Destructive Action</h2>
                <p className="text-[9px] font-bold text-zinc-500 mt-1">Delete "{deleteConfirmProject.name}" permanently?</p>
              </div>
              <button onClick={() => setDeleteConfirmProject(null)} className="text-zinc-400 hover:text-white">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Verify Password</label>
                <input 
                  type="password" autoFocus required value={deletePasswordInput} onChange={e => setDeletePasswordInput(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-900 border border-red-900/20 rounded px-4 py-3 text-xs text-red-500 focus:outline-none focus:border-red-500"
                  placeholder="••••••••"
                />
                {deleteError && <p className="text-red-500 text-[9px] font-bold uppercase tracking-widest mt-1">{deleteError}</p>}
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={() => setDeleteConfirmProject(null)} className="flex-1 py-3 text-[9px] font-black uppercase tracking-widest text-zinc-500 bg-zinc-100 dark:bg-zinc-900 rounded">Cancel</button>
                <button onClick={handleConfirmDelete} className="flex-1 py-3 text-[9px] font-black uppercase tracking-widest text-white bg-red-600 rounded shadow-lg shadow-red-900/20 active:scale-[0.98] transition-all">Confirm Delete</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectList;
