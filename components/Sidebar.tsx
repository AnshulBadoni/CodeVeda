
import React from 'react';
import { SectionType, UserAccessLevel } from '../types';

interface SidebarProps {
  projectName: string;
  activeSection: SectionType;
  onSectionChange: (section: SectionType) => void;
  sections: SectionType[];
  onAddSection: () => void;
  onDeleteSection: (section: SectionType) => void;
  onMoveSection?: (section: SectionType, direction: 'up' | 'down') => void;
  searchQuery: string;
  onSearch: (query: string) => void;
  accessLevel: UserAccessLevel;
  isOpen?: boolean;
  onClose?: () => void;
  isEditing?: boolean;
  onRenameSection?: (sectionId: string, newTitle: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  projectName, 
  activeSection, 
  onSectionChange, 
  sections, 
  onAddSection,
  onDeleteSection,
  onMoveSection,
  searchQuery,
  onSearch,
  accessLevel,
  isOpen,
  onClose,
  isEditing,
  onRenameSection
}) => {
  const docSections = sections.filter(id => {
    const isSpecial = id === 'dashboard' || id === 'setup' || id === 'quickstarts';
    if (isSpecial) return false;
    if (!searchQuery) return true;
    return id.toLowerCase().includes(searchQuery.toLowerCase());
  });
  
  const canWrite = accessLevel === 'admin' || accessLevel === 'write';

  const handleSectionClick = (section: SectionType) => {
    onSectionChange(section);
    if (onClose) onClose();
  };

  return (
    <>
      {/* Mobile Overlay */}
      <div 
        className={`fixed inset-0 bg-black/50 z-[90] transition-opacity duration-300 md:hidden ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />
      
      <aside className={`fixed md:relative inset-y-0 left-0 w-64 flex flex-col h-full bg-[#09090b] border-r border-zinc-800 shrink-0 select-none z-[100] transform transition-transform duration-300 md:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="px-6 py-8 border-b border-zinc-800/50 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded bg-[#00334E] flex items-center justify-center text-white font-black text-xs">
              {projectName.charAt(0)}
            </div>
            <span className="text-[15px] font-bold text-zinc-100 truncate tracking-tight">{projectName}</span>
          </div>
          <button onClick={onClose} className="md:hidden text-zinc-500 hover:text-zinc-100">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-8">
          <div>
            <h4 className="px-3 text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em] mb-4">Core</h4>
            <div className="space-y-1">
              <SidebarItem 
                label="Overview" 
                icon={<HomeIcon />} 
                active={activeSection === 'dashboard'} 
                onClick={() => handleSectionClick('dashboard')} 
              />
              <SidebarItem 
                label="Quick Start" 
                icon={<ZapIcon />} 
                active={activeSection === 'quickstarts'} 
                onClick={() => handleSectionClick('quickstarts')} 
              />
            </div>
          </div>

          <div>
            <div className="px-3 mb-4 flex justify-between items-center group">
              <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-[0.2em]">Pages</h4>
              {canWrite && (
                <button 
                  onClick={(e) => { e.stopPropagation(); onAddSection(); }}
                  className="text-zinc-500 hover:text-[#D4AF37] transition-colors p-1"
                  title="Add Page"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" /></svg>
                </button>
              )}
            </div>

            <div className="px-3 mb-4">
              <div className="relative">
                <input 
                  type="text" 
                  placeholder="Filter layers..." 
                  value={searchQuery}
                  onChange={(e) => onSearch(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-md py-1.5 pl-8 pr-3 text-[11px] text-zinc-300 placeholder:text-zinc-600 focus:outline-none focus:border-[#D4AF37]/50 transition-colors"
                />
                <svg className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
            </div>

            <div className="space-y-1">
              {docSections.map(id => (
                <SidebarItem 
                  key={id}
                  icon={<FileIcon />}
                  label={id.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')} 
                  active={activeSection === id}
                  onClick={() => handleSectionClick(id as SectionType)}
                  onDelete={canWrite ? () => onDeleteSection(id as SectionType) : undefined}
                  onMove={isEditing && onMoveSection ? (dir) => onMoveSection(id as SectionType, dir) : undefined}
                  isEditing={isEditing}
                  onRename={onRenameSection ? (newTitle) => onRenameSection(id, newTitle) : undefined}
                />
              ))}
              
              {docSections.length === 0 && (
                <div className="px-3 py-4 text-center">
                  <p className="text-[11px] text-zinc-600 italic">No matches indexed</p>
                </div>
              )}

              {canWrite && (
                <button 
                  onClick={onAddSection}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded text-zinc-500 hover:text-zinc-200 transition-all text-[13px] font-semibold border border-dashed border-zinc-800 hover:border-zinc-600 mt-4 group"
                >
                  <svg className="w-4 h-4 opacity-50 group-hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                  <span>Provision Layer</span>
                </button>
              )}
            </div>
          </div>
        </nav>

        <div className="p-4 border-t border-zinc-800/50">
          <SidebarItem 
            label="Settings & Security" 
            icon={<SettingsIcon />} 
            active={activeSection === 'setup'} 
            onClick={() => handleSectionClick('setup')} 
          />
        </div>
      </aside>
    </>
  );
};

const SidebarItem: React.FC<{ 
  icon: React.ReactNode, 
  label: string, 
  active?: boolean, 
  onClick?: () => void, 
  onDelete?: () => void,
  onMove?: (direction: 'up' | 'down') => void,
  isEditing?: boolean,
  onRename?: (newTitle: string) => void
}> = ({ icon, label, active, onClick, onDelete, onMove, isEditing, onRename }) => {
  const [isRenaming, setIsRenaming] = React.useState(false);
  const [localTitle, setLocalTitle] = React.useState(label);

  React.useEffect(() => {
    setLocalTitle(label);
  }, [label]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (onRename && localTitle.trim() && localTitle !== label) {
      onRename(localTitle);
    }
    setIsRenaming(false);
  };

  return (
    <div 
      onClick={!isRenaming ? onClick : undefined}
      className={`group/item flex items-center gap-3.5 px-3 py-2.5 rounded-md cursor-pointer transition-all border relative ${active ? 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/20 font-bold' : 'text-zinc-300 hover:bg-zinc-800/70 hover:text-white border-transparent font-semibold'}`}
    >
      <div className={`w-4 h-4 flex items-center justify-center transition-colors ${active ? 'text-[#D4AF37]' : 'text-zinc-500'}`}>
        {icon}
      </div>

      {isRenaming && isEditing ? (
        <form onSubmit={handleSubmit} className="flex-1" onClick={e => e.stopPropagation()}>
          <input 
            autoFocus 
            value={localTitle} 
            onChange={e => setLocalTitle(e.target.value)} 
            onBlur={handleSubmit}
            className="w-full bg-black border border-[#D4AF37]/50 rounded px-1.5 py-0.5 text-[13px] text-white focus:outline-none"
          />
        </form>
      ) : (
        <span className="text-[13.5px] truncate tracking-tight flex-1">{label}</span>
      )}
      
      <div className="flex items-center gap-1 opacity-0 group-hover/item:opacity-100 transition-all">
        {isEditing && !isRenaming && onRename && (
          <button 
            onClick={(e) => { e.stopPropagation(); setIsRenaming(true); }}
            className="p-1 hover:text-[#D4AF37] transition-all text-zinc-500"
            title="Rename Layer"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
          </button>
        )}
        {onMove && (
          <div className="flex flex-col">
            <button 
              onClick={(e) => { e.stopPropagation(); onMove('up'); }}
              className="p-0.5 hover:text-[#D4AF37] transition-colors text-zinc-500"
              title="Move Up"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 15l7-7 7 7" /></svg>
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); onMove('down'); }}
              className="p-0.5 hover:text-[#D4AF37] transition-colors text-zinc-500"
              title="Move Down"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" /></svg>
            </button>
          </div>
        )}
        {onDelete && (
          <button 
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="p-1 hover:text-red-500 transition-all text-zinc-500"
            title="Delete Page"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
};

const HomeIcon = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>;
const ZapIcon = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>;
const FileIcon = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;
const SettingsIcon = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;

export default Sidebar;
