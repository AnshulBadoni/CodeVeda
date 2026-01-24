
import React, { useState, useEffect, useCallback } from 'react';
import { Project } from './types';
import ProjectList from './components/ProjectList';
import DocumentationView from './components/DocumentationView';
import ConsoleGuard from './components/ConsoleGuard';
import { sanityService } from './services/sanityService';

const App: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  };

  const loadWorkspaces = useCallback(async () => {
    setLoading(true);
    const data = await sanityService.fetchProjects();
    
    if (data.length === 0) {
      setProjects([
        {
          id: 'setup-guide',
          name: 'CoVedA Core',
          version: '2.0.0',
          description: 'The foundation for your enterprise documentation lake. Secure, scalable, and professional.',
          icon: '📖',
          accentColor: '#00334E',
          category: 'Core System',
          location: 'Global',
          date: 'Feb 2025'
        }
      ]);
    } else {
      setProjects(data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadWorkspaces();
    // Default to dark mode on initial load
    document.documentElement.classList.add('dark');

    // CoVedA Guardian: DevTools Obfuscation & Security Messaging
    const securityInterval = setInterval(() => {
      // Clear console and show security warning
      console.clear();
      console.log(
        "%cSTOP!", 
        "color: #ff0000; font-size: 60px; font-weight: bold; -webkit-text-stroke: 1px black; font-family: sans-serif;"
      );
      console.log(
        "%cThis is a restricted CoVedA environment. Accessing the console or network parameters is strictly prohibited by security policy.", 
        "color: #D4AF37; font-size: 14px; font-weight: bold; font-family: sans-serif;"
      );
      
      // Injecting security message into the Network tab via failed fetch
      fetch('/SECURITY_ERROR_WE_DONT_ALLOW_THIS_ACCESS').catch(() => {});
    }, 2500);

    return () => clearInterval(securityInterval);
  }, [loadWorkspaces]);

  const handleBack = () => setSelectedProject(null);

  if (loading && projects.length === 0) {
    return (
      <div className="h-screen w-screen bg-[#09090b] flex flex-col items-center justify-center">
        <div className="w-12 h-12 border-2 border-zinc-800 border-t-zinc-400 rounded-full animate-spin"></div>
        <div className="mt-4 text-xs font-bold uppercase tracking-[0.3em] text-zinc-500">Connecting CoVedA...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <ConsoleGuard />
      {!selectedProject ? (
        <ProjectList 
          projects={projects} 
          onSelectProject={setSelectedProject} 
          onRefresh={loadWorkspaces}
          onToggleTheme={toggleTheme}
          theme={theme}
        />
      ) : (
        <DocumentationView 
          project={selectedProject} 
          onBack={handleBack} 
          onToggleTheme={toggleTheme}
          theme={theme}
        />
      )}
    </div>
  );
};

export default App;
