import React, { useState } from 'react';
import { Project } from '../types';
import { sanityService } from '../services/sanityService';

interface ProjectListProps {
  projects: Project[];
  onSelectProject: (p: Project) => void;
  onRefresh: () => void;
  onToggleTheme: () => void;
  theme: 'light' | 'dark';
}

const ProjectList: React.FC<ProjectListProps> = ({ projects, onSelectProject, onRefresh, onToggleTheme, theme }) => {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newProject, setNewProject] = useState<Omit<Project, 'id'>>({
    name: '',
    version: '1.0.0',
    description: '',
    icon: '📄',
    accentColor: '#00334E',
    category: 'Application',
    location: 'Global',
    date: 'Feb 2025'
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
      alert('Action blocked.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#09090b] flex flex-col">
      <header className="px-8 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-[#09090b]/80 backdrop-blur-sm sticky top-0 z-50 flex justify-between items-center">
        <div className="flex items-center gap-3">
           <img 
              src="https://copilot.microsoft.com/th/id/BCO.a81fc92a-d59d-4cb3-b2a4-711bc7a6d333.png" 
              alt="CoVedA Logo" 
              className="w-10 h-10 object-contain"
           />
           <span className="text-2xl font-black tracking-tighter text-[#00334E] dark:text-white">CoVedA</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="relative hidden md:block">
            <input 
              type="text" 
              placeholder="Search lakes..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded px-4 py-2 pl-10 text-sm w-72 focus:outline-none focus:border-zinc-400 text-slate-900 dark:text-white transition-all"
            />
            <svg className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>
          <button 
            onClick={onToggleTheme}
            className="p-2 rounded bg-zinc-100 dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors border border-transparent"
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
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-zinc-900 dark:bg-white hover:bg-zinc-800 dark:hover:bg-zinc-200 text-white dark:text-black px-5 py-2 rounded text-sm font-bold transition-all border border-zinc-200 dark:border-zinc-800"
          >
            Create Workspace
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-8 py-16">
        <div className="mb-12 border-b border-zinc-200 dark:border-zinc-800 pb-10">
           <p className="text-xs font-bold uppercase tracking-[0.3em] text-[#D4AF37] mb-3">Registry</p>
           <h1 className="text-6xl font-black tracking-tighter text-slate-900 dark:text-white">Workspace Lakes</h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredProjects.map((p) => (
            <div 
              key={p.id}
              onClick={() => onSelectProject(p)}
              className="group bg-white dark:bg-[#0c0c0e] border border-zinc-200 dark:border-zinc-800 p-8 rounded cursor-pointer hover:border-zinc-400 dark:hover:border-zinc-600 transition-all flex flex-col h-64"
            >
              <div className="flex justify-between items-start mb-6">
                <div 
                  className="w-11 h-11 flex items-center justify-center rounded text-white text-xl"
                  style={{ backgroundColor: p.accentColor }}
                >
                  {p.icon}
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">{p.version}</span>
                  <span className="text-[9px] text-[#D4AF37] font-black uppercase mt-1">Live</span>
                </div>
              </div>
              <h3 className="font-bold text-xl text-slate-900 dark:text-zinc-100 mb-2 group-hover:text-[#00334E] dark:group-hover:text-white transition-colors">{p.name}</h3>
              <p className="text-sm text-slate-500 dark:text-zinc-400 line-clamp-2 leading-relaxed mb-auto">
                {p.description}
              </p>
              <div className="pt-4 flex justify-between items-center text-[9px] text-zinc-400 font-bold uppercase tracking-widest border-t border-zinc-100 dark:border-zinc-800 mt-4">
                <span>{p.category}</span>
                <span>{p.date}</span>
              </div>
            </div>
          ))}
          
          <button 
            onClick={() => setIsModalOpen(true)}
            className="border border-dashed border-zinc-200 dark:border-zinc-800 rounded h-64 flex flex-col items-center justify-center hover:bg-zinc-50 dark:hover:bg-zinc-900/40 transition-all text-zinc-400 group"
          >
            <div className="w-11 h-11 border border-zinc-200 dark:border-zinc-800 rounded flex items-center justify-center mb-4 group-hover:border-zinc-400 transition-all">
               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em]">Deploy Knowledge Lake</span>
          </button>
        </div>
      </main>

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#18181b] border border-zinc-200 dark:border-zinc-800 w-full max-w-xl rounded overflow-hidden">
            <div className="px-8 py-5 border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center">
              <h2 className="text-[10px] font-bold uppercase tracking-widest text-zinc-500">Initialize Workspace</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="p-8 space-y-5">
              <div className="grid grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Project Name</label>
                  <input required value={newProject.name} onChange={e => setNewProject({...newProject, name: e.target.value})} className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 rounded px-4 py-2.5 text-sm focus:outline-none focus:border-zinc-400 transition-colors text-slate-900 dark:text-white" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Version</label>
                  <input value={newProject.version} onChange={e => setNewProject({...newProject, version: e.target.value})} className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 rounded px-4 py-2.5 text-sm focus:outline-none focus:border-zinc-400 transition-colors text-slate-900 dark:text-white" />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Description</label>
                <textarea rows={3} value={newProject.description} onChange={e => setNewProject({...newProject, description: e.target.value})} className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 rounded px-4 py-2.5 text-sm focus:outline-none focus:border-zinc-400 transition-colors resize-none text-slate-900 dark:text-white" />
              </div>
              <div className="grid grid-cols-3 gap-5">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Icon</label>
                  <input value={newProject.icon} onChange={e => setNewProject({...newProject, icon: e.target.value})} className="w-full bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 rounded px-4 py-2.5 text-center text-xl" />
                </div>
                <div className="col-span-2 space-y-1.5">
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">Brand Color</label>
                  <div className="flex gap-4">
                    <input type="color" value={newProject.accentColor} onChange={e => setNewProject({...newProject, accentColor: e.target.value})} className="w-12 h-10 bg-transparent p-0 border-none cursor-pointer rounded overflow-hidden" />
                    <input value={newProject.accentColor} onChange={e => setNewProject({...newProject, accentColor: e.target.value})} className="flex-1 bg-zinc-50 dark:bg-[#09090b] border border-zinc-200 dark:border-zinc-800 rounded px-4 py-2.5 text-sm font-mono text-slate-900 dark:text-white" />
                  </div>
                </div>
              </div>
              <div className="pt-6 flex gap-4">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white text-[10px] font-bold py-3.5 rounded transition-colors uppercase tracking-widest border border-transparent dark:border-zinc-800">Cancel</button>
                <button disabled={isCreating} className="flex-1 bg-zinc-900 dark:bg-white text-white dark:text-black text-[10px] font-bold py-3.5 rounded transition-colors uppercase tracking-widest disabled:opacity-50">
                  {isCreating ? 'Deploying...' : 'Confirm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectList;