
import React, { useState, useEffect, useCallback } from 'react';
import { Project } from './types';
import ProjectList from './components/ProjectList';
import DocumentationView from './components/DocumentationView';
import AdminDashboard from './components/AdminDashboard';
import ConsoleGuard from './components/ConsoleGuard';
import { sanityService } from './services/sanityService';

const App: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [initialSection, setInitialSection] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [showAdmin, setShowAdmin] = useState(false);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  };

  const loadWorkspaces = useCallback(async () => {
    setLoading(true);
    const data = await sanityService.fetchProjects();
    const isAdmin = sessionStorage.getItem('coveda_admin_active') === 'true';

    let finalProjects = (data || []).filter(p => {
      if (p.settings?.isAdminOnly && !isAdmin) return false;
      return true;
    });
    if (data.length === 0) {
      finalProjects = [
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
      ];
    }
    setProjects(finalProjects);

    // Initial Route Handling
    const pathParts = window.location.pathname.split('/').filter(Boolean);
    if (pathParts.length > 0) {
      if (pathParts[0] === 'admin') {
        setShowAdmin(true);
      } else {
        const match = finalProjects.find(p => p.id === pathParts[0]);
        if (match) {
          setSelectedProject(match);
          if (pathParts[1]) setInitialSection(pathParts[1]);
        } else {
          // Redirect to home if path doesn't match a project
          window.history.replaceState(null, '', '/');
        }
      }
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadWorkspaces();

    // Default to dark mode on initial load
    document.documentElement.classList.add('dark');

    // Handle Browser Back/Forward
    const handlePopState = () => {
      const pathParts = window.location.pathname.split('/').filter(Boolean);
      if (pathParts.length === 0) {
        setSelectedProject(null);
        setShowAdmin(false);
      } else if (pathParts[0] === 'admin') {
        setShowAdmin(true);
        setSelectedProject(null);
      } else {
        setShowAdmin(false);
        // We assume projects are already loaded by now
        setProjects(currentProjects => {
          const match = currentProjects.find(p => p.id === pathParts[0]);
          if (match) {
            setSelectedProject(match);
            if (pathParts[1]) setInitialSection(pathParts[1]);
          }
          return currentProjects;
        });
      }
    };

    window.addEventListener('popstate', handlePopState);

    // CoVedA Guardian: DevTools Obfuscation & Security Messaging
    const securityInterval = setInterval(() => {
      console.clear();
      console.log(
        "%cSTOP!",
        "color: #ff0000; font-size: 60px; font-weight: bold; -webkit-text-stroke: 1px black; font-family: sans-serif;"
      );
      console.log(
        "%cThis is a restricted CoVedA environment. Accessing the console or network parameters is strictly prohibited by security policy.",
        "color: #D4AF37; font-size: 14px; font-weight: bold; font-family: sans-serif;"
      );
      fetch('/SECURITY_ERROR_WE_DONT_ALLOW_THIS_ACCESS').catch(() => { });
    }, 2500);

    return () => {
      clearInterval(securityInterval);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [loadWorkspaces]);

  const handleSelectProject = (project: Project) => {
    setSelectedProject(project);
    window.history.pushState(null, '', `/${project.id}`);
  };

  const handleBack = () => {
    setSelectedProject(null);
    setShowAdmin(false);
    window.history.pushState(null, '', '/');
  };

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
      {!selectedProject && !showAdmin ? (
        <ProjectList
          projects={projects}
          onSelectProject={handleSelectProject}
          onRefresh={loadWorkspaces}
          onToggleTheme={toggleTheme}
          theme={theme}
        />
      ) : showAdmin ? (
        <AdminDashboard onBack={handleBack} onRefresh={loadWorkspaces} />
      ) : (
        <DocumentationView
          project={selectedProject!}
          onBack={handleBack}
          onToggleTheme={toggleTheme}
          theme={theme}
          initialSectionId={initialSection || undefined}
        />
      )}
    </div>
  );
};

export default App;
