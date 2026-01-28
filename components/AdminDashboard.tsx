import React, { useState, useEffect } from 'react';
import { sanityService } from '../services/sanityService';
import { Project } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, AreaChart, Area } from 'recharts';
import AIChatWidget from './AIChatWidget';
import ProjectAdminView from './ProjectAdminView';

interface AdminStats {
    projects: (Project & { docCount?: number })[];
    docCount: number;
    imageCount: number;
    totalSize: number;
    recentActivity: { title: string; project: string; time: string; type: string }[];
}

interface SearchResult {
    id: string;
    title: string;
    subtitle: string;
    project: string;
}

interface Toast {
    id: number;
    message: string;
    type: 'success' | 'error' | 'info';
}

const COLORS = ['#D4AF37', '#00334E', '#A1A1AA', '#FFFFFF'];
const ACCENT_GOLD = '#D4AF37';

const AdminDashboard: React.FC<{ onBack: () => void, onRefresh?: () => void }> = ({ onBack, onRefresh }) => {
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
    const [isChatOpen, setIsChatOpen] = useState(false);

    // New Features State
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
    const [isExporting, setIsExporting] = useState(false);
    const [confirmAction, setConfirmAction] = useState<{ type: 'delete' | 'reset', projectId: string } | null>(null);
    const [selectedProject, setSelectedProject] = useState<(Project & { docCount?: number }) | null>(null);
    const [toasts, setToasts] = useState<Toast[]>([]);

    useEffect(() => {
        if (isAuthenticated) {
            loadStats();
        }
    }, [isAuthenticated]);

    useEffect(() => {
        const delayDebounceFn = setTimeout(async () => {
            if (searchQuery.length > 2) {
                const results = await sanityService.globalSearch(searchQuery);
                setSearchResults(results);
            } else {
                setSearchResults([]);
            }
        }, 500);
        return () => clearTimeout(delayDebounceFn);
    }, [searchQuery]);

    const loadStats = async () => {
        setLoading(true);
        const data = await sanityService.getAdminStats();
        setStats(data);
        setLoading(false);
    };

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        if (password === 'admin123' || password === 'coveda-master') {
            setIsAuthenticated(true);
            sessionStorage.setItem('coveda_admin_active', 'true');
        } else {
            setError('ACCESS DENIED');
        }
    };

    const formatBytes = (bytes: number, decimals = 2) => {
        if (!+bytes) return '0 B';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
    };

    const togglePasswordReveal = (id: string, type: string) => {
        setRevealedPasswords(prev => ({
            ...prev,
            [`${id}-${type}`]: !prev[`${id}-${type}`]
        }));
    };

    // --- New Feature Handlers ---

    const handleExport = async () => {
        setIsExporting(true);
        try {
            const blob = await sanityService.exportSystemData();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `coveda-system-dump-${new Date().toISOString()}.json`;
            a.click();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            console.error('Export failed');
        } finally {
            setIsExporting(false);
        }
    };

    const getProjectHealth = (project: Project & { docCount?: number }) => {
        const docs = project.docCount || 0;
        // Simple heuristic: >10 docs is A, >5 is B, >0 is C, 0 is F
        let score = 0;
        if (docs > 10) score = 95;
        else if (docs > 5) score = 80;
        else if (docs > 0) score = 60;
        else score = 20;

        let grade = 'F';
        let color = 'text-red-500 bg-red-500/10 border-red-500/20';

        if (score >= 90) { grade = 'A'; color = 'text-[#D4AF37] bg-[#D4AF37]/10 border-[#D4AF37]/20'; }
        else if (score >= 80) { grade = 'B'; color = 'text-blue-400 bg-blue-400/10 border-blue-400/20'; }
        else if (score >= 60) { grade = 'C'; color = 'text-zinc-400 bg-zinc-400/10 border-zinc-400/20'; }

        return { grade, color, score };
    };

    const handleToggleLock = async (project: Project) => {
        const newStatus = !project.settings?.isLocked;
        await sanityService.adminUpdateProject(project.id, {
            settings: { ...project.settings, isLocked: newStatus }
        } as Partial<Project>); // Cast to handle nested partial update simply
        loadStats(); // Refresh
    };

    const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
        const id = Date.now();
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => {
            setToasts(prev => prev.filter(t => t.id !== id));
        }, 4000);
    };

    const handleDeleteProject = async (id: string) => {
        try {
            const result = await sanityService.adminDeleteProject(id);
            if (result.success) {
                showToast('Executive project purge complete', 'success');
                setConfirmAction(null);
                loadStats();
                if (onRefresh) onRefresh();
            } else {
                showToast(`Executive purge failed: ${result.code || 'UNKNOWN'}`, 'error');
            }
        } catch (err) {
            showToast('Critical synchronization failure', 'error');
        }
    };

    if (!isAuthenticated) {
        return (
            <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-4 font-sans relative overflow-hidden">
                <div className="absolute inset-0 z-0 opacity-10 pointer-events-none">
                    <img
                        src={`https://image.pollinations.ai/prompt/abstract%20gold%20digital%20network%20dark%20background%20elegant%20minimalist?width=1920&height=1080&nologo=true`}
                        alt="bg"
                        className="w-full h-full object-cover grayscale"
                    />
                </div>
                <div className="bg-zinc-900/90 backdrop-blur-xl border border-zinc-800 p-10 rounded-2xl w-full max-w-md shadow-2xl relative z-10 border-t-4 border-t-[#D4AF37]">
                    <div className="mb-8 text-center">
                        <div className="w-16 h-16 bg-[#D4AF37]/10 rounded-full flex items-center justify-center text-[#D4AF37] mx-auto mb-4">
                            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                        </div>
                        <h2 className="text-2xl font-black text-white tracking-tight mb-2">CoVedA Admin</h2>
                        <p className="text-zinc-500 text-xs font-medium tracking-wide">Secure Environment Access</p>
                    </div>
                    <form onSubmit={handleLogin} className="space-y-6">
                        <div className="space-y-2">
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-[#D4AF37] focus:outline-none transition-all text-sm placeholder:text-zinc-700"
                                placeholder="Master Password"
                            />
                        </div>
                        {error && <p className="text-red-500 text-xs font-bold text-center bg-red-500/10 py-2 rounded-lg">{error}</p>}
                        <div className="grid grid-cols-2 gap-4">
                            <button type="button" onClick={onBack} className="px-4 py-3 bg-zinc-800 text-zinc-400 font-bold text-xs uppercase rounded-xl hover:bg-zinc-700 transition-colors tracking-wide">Cancel</button>
                            <button type="submit" className="px-4 py-3 bg-[#D4AF37] text-black font-black text-xs uppercase rounded-xl hover:bg-[#b5952f] transition-all shadow-lg shadow-[#D4AF37]/20 tracking-wide">Authenticate</button>
                        </div>
                    </form>
                </div>
            </div>
        );
    }

    if (loading || !stats) {
        return (
            <div className="min-h-screen bg-[#09090b] flex flex-col items-center justify-center gap-4">
                <div className="w-12 h-12 border-2 border-zinc-800 border-t-[#D4AF37] rounded-full animate-spin" />
                <div className="text-[#D4AF37] text-xs font-bold uppercase tracking-[0.3em] animate-pulse">Loading Analytics...</div>
            </div>
        );
    }

    if (selectedProject) {
        return (
            <ProjectAdminView
                project={selectedProject}
                onBack={() => setSelectedProject(null)}
            />
        );
    }

    // Derived Data for Visualizations
    const storageLimit = 10 * 1024 * 1024 * 1024; // 10GB Mock
    const storageUsed = stats.totalSize;
    const storagePercentage = Math.round((storageUsed / storageLimit) * 100);

    const gaugeData = [
        { name: 'Used', value: storageUsed, fill: '#D4AF37' },
        { name: 'Free', value: storageLimit - storageUsed, fill: '#27272a' }
    ];

    const projectData = stats.projects.map(p => ({
        name: p.name.substring(0, 10), // Truncate for chart
        docs: p.docCount || 0,
        full: p
    })).sort((a, b) => b.docs - a.docs);

    return (
        <div className="min-h-screen bg-[#09090b] text-white font-sans selection:bg-[#D4AF37]/30 overflow-x-hidden pb-12 relative">

            {/* Top Nav */}
            <header className="fixed top-0 inset-x-0 h-16 border-b border-zinc-800 bg-[#09090b]/90 backdrop-blur-md z-50 flex items-center justify-between px-6 lg:px-12">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-[#D4AF37] rounded-lg flex items-center justify-center text-black font-black text-lg">A</div>
                    <h1 className="font-black text-lg tracking-tight hidden md:block">CoVedA <span className="text-zinc-500 font-medium">Admin</span></h1>
                </div>

                {/* Global Search */}
                <div className="flex-1 max-w-xl mx-4 relative group">
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Search system documentation..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-[#D4AF37] transition-all placeholder:text-zinc-600"
                        />
                        <svg className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                    </div>

                    {/* Dropdown Results */}
                    {searchResults.length > 0 && (
                        <div className="absolute top-full left-0 right-0 mt-2 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl overflow-hidden py-2 z-50 animate-in fade-in slide-in-from-top-2">
                            <div className="px-4 py-2 text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Search Results</div>
                            {searchResults.map(result => (
                                <div key={result.id} className="px-4 py-3 hover:bg-zinc-800/50 cursor-pointer transition-colors border-l-2 border-transparent hover:border-[#D4AF37]">
                                    <div className="text-sm font-bold text-white">{result.title}</div>
                                    <div className="text-xs text-zinc-500">{result.subtitle} <span className="text-zinc-700">•</span> <span className="text-[#D4AF37]">{result.project}</span></div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-4">
                    <button
                        onClick={() => setIsChatOpen(true)}
                        className="hidden md:flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 rounded-full text-xs font-bold text-zinc-300 transition-colors border border-zinc-700"
                    >
                        <div className="w-2 h-2 rounded-full bg-[#D4AF37] animate-pulse" />
                        AI Assistant
                    </button>
                    <button onClick={onBack} className="p-2 text-zinc-400 hover:text-white transition-colors bg-zinc-900 hover:bg-zinc-800 rounded-lg border border-zinc-800">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
            </header>

            <main className="pt-24 px-6 lg:px-12 max-w-[1600px] mx-auto space-y-6">

                {/* Dashboard Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">

                    {/* Storage Gauge Card */}
                    <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl flex flex-col relative overflow-hidden group hover:border-zinc-700 transition-colors">
                        <h3 className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-4">Storage Usage</h3>
                        <div className="h-[140px] relative -mt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={gaugeData} cx="50%" cy="100%" startAngle={180} endAngle={0} innerRadius={60} outerRadius={80} paddingAngle={0} dataKey="value" stroke="none">
                                        <Cell key="used" fill="#D4AF37" />
                                        <Cell key="free" fill="#27272a" />
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 text-center pointer-events-none mb-1">
                                <div className="text-3xl font-black text-white tracking-tight">{storagePercentage}%</div>
                            </div>
                        </div>
                        <div className="flex justify-between mt-2 text-xs font-medium text-zinc-500 border-t border-zinc-800/50 pt-3">
                            <span>{formatBytes(storageUsed)} Used</span>
                            <span>10 GB Total</span>
                        </div>
                    </div>

                    {/* Visual Hero Card (Pollinations AI) */}
                    <div className="md:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl relative overflow-hidden flex items-center group">
                        <div className="absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/80 to-transparent z-10 pointer-events-none" />
                        <img
                            src={`https://image.pollinations.ai/prompt/luxurious%20gold%20geometric%20abstract%203d%20shapes%20on%20black%20silk?width=800&height=400&nologo=true`}
                            alt="hero"
                            className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-700 grayscale hover:grayscale-0"
                        />
                        <div className="relative z-20 p-8 w-full">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h2 className="text-3xl font-black text-white mb-2 tracking-tight">Enterprise Overview</h2>
                                    <p className="text-zinc-400 text-sm max-w-sm">System integrity verified. All services operational.</p>
                                </div>
                            </div>
                            <div className="flex gap-8 mt-6">
                                <div>
                                    <div className="text-zinc-500 text-[10px] uppercase tracking-widest font-black">Modules</div>
                                    <div className="text-2xl font-bold text-white">{stats.docCount}</div>
                                </div>
                                <div>
                                    <div className="text-zinc-500 text-[10px] uppercase tracking-widest font-black">Warning</div>
                                    <div className="text-2xl font-bold text-zinc-600">0</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Asset Distribution Card */}
                    <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl flex flex-col justify-between">
                        <div>
                            <h3 className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-1">Asset Library</h3>
                            <div className="text-3xl font-black text-white">{stats.imageCount} <span className="text-zinc-500 text-sm font-medium">items</span></div>
                        </div>
                        <div className="h-24 mt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={[4, 7, 5, 10, 8, 6, 9, 12, 8, 10]}>
                                    <Bar dataKey="value" fill="#27272a" radius={[2, 2, 2, 2]} className="hover:fill-[#D4AF37] transition-colors" />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                {/* Project Density & Export */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 bg-zinc-900/50 border border-zinc-800 p-8 rounded-2xl">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="text-zinc-500 text-[10px] font-black uppercase tracking-widest">Workspace Density</h3>
                            <button
                                onClick={handleExport}
                                disabled={isExporting}
                                className="flex items-center gap-2 text-[#D4AF37] text-xs font-bold hover:text-white transition-colors disabled:opacity-50"
                            >
                                {isExporting ? 'Exporting...' : 'Export System Data'}
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                            </button>
                        </div>
                        <div className="h-[250px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={projectData}>
                                    <defs>
                                        <linearGradient id="colorDocs" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.2} />
                                            <stop offset="95%" stopColor="#D4AF37" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                                    <XAxis dataKey="name" stroke="#52525b" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                                    <YAxis stroke="#52525b" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
                                    <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px' }} itemStyle={{ color: '#fff', fontSize: '12px' }} />
                                    <Area type="monotone" dataKey="docs" stroke="#D4AF37" strokeWidth={2} fillOpacity={1} fill="url(#colorDocs)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="bg-zinc-900/50 border border-zinc-800 p-8 rounded-2xl flex flex-col justify-center items-center relative">
                        <h3 className="absolute top-6 left-6 text-zinc-500 text-[10px] font-black uppercase tracking-widest">Content Mix</h3>
                        <div className="w-full h-[200px] mt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={[{ name: 'Images', value: stats.imageCount, fill: '#D4AF37' }, { name: 'Docs', value: stats.docCount, fill: '#FFFFFF' }, { name: 'Other', value: 5, fill: '#27272a' }]} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value" stroke="none">
                                        <Cell key="Images" fill="#D4AF37" />
                                        <Cell key="Docs" fill="#FFFFFF" />
                                        <Cell key="Other" fill="#27272a" />
                                    </Pie>
                                    <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px' }} />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="flex gap-6 mt-6">
                            <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-[#D4AF37]" /><span className="text-xs text-zinc-400 font-bold">Media</span></div>
                            <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-white" /><span className="text-xs text-zinc-400 font-bold">Text</span></div>
                        </div>
                    </div>
                </div>

                {/* Management Table */}
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden pb-12">
                    <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/30">
                        <h3 className="text-zinc-200 text-sm font-black tracking-wide uppercase">Project Management Console</h3>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-zinc-900/50 text-zinc-500 uppercase tracking-widest text-[10px] font-bold">
                                <tr>
                                    <th className="px-6 py-4">Health Score</th>
                                    <th className="px-6 py-4">Project</th>
                                    <th className="px-6 py-4">Credentials</th>
                                    <th className="px-6 py-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-800/50">
                                {stats.projects.map((project) => {
                                    const health = getProjectHealth(project);
                                    return (
                                        <tr key={project.id} className={`transition-colors group ${project.settings?.isLocked ? 'bg-red-500/5' : 'hover:bg-zinc-800/20'}`}>
                                            <td className="px-6 py-4 cursor-pointer" onClick={() => setSelectedProject(project)}>
                                                <div className="flex items-center gap-3">
                                                    <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-black ${health.color} border px-2`}>
                                                        {health.grade}
                                                    </span>
                                                    <div className="w-16 h-1 bg-zinc-800 rounded-full overflow-hidden">
                                                        <div className="h-full bg-[#D4AF37]" style={{ width: `${health.score}%` }} />
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 cursor-pointer" onClick={() => setSelectedProject(project)}>
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-white hover:text-[#D4AF37] transition-colors">{project.name}</span>
                                                    {project.settings?.isLocked && <svg className="w-4 h-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>}
                                                </div>
                                                <div className="text-[10px] font-mono text-zinc-600 mt-0.5">{project.id}</div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex flex-col gap-1.5">
                                                    {['readPassword', 'writePassword'].map(field => {
                                                        const val = project.settings?.[field as keyof typeof project.settings] as string;
                                                        const key = `${project.id}-${field}`;
                                                        if (!val) return null;
                                                        return (
                                                            <div key={field} className="flex items-center gap-2">
                                                                <span className="text-[10px] text-zinc-600 uppercase tracking-wider w-12">{field.replace('Password', '')}</span>
                                                                <span className={`font-mono text-xs ${revealedPasswords[key] ? 'text-white bg-zinc-800 px-2 py-0.5 rounded' : 'text-zinc-700'}`}>
                                                                    {revealedPasswords[key] ? val : '••••••••'}
                                                                </span>
                                                                <button onClick={() => togglePasswordReveal(project.id, field)} className="text-zinc-600 hover:text-white transition-colors">
                                                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                                                                </button>
                                                            </div>
                                                        )
                                                    })}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        onClick={() => handleToggleLock(project)}
                                                        className={`p-2 rounded-lg border transition-colors ${project.settings?.isLocked ? 'border-red-500/30 text-red-500 bg-red-500/10' : 'border-zinc-700 text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
                                                        title={project.settings?.isLocked ? "Unlock Project" : "Lock Project"}
                                                    >
                                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={project.settings?.isLocked ? "M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" : "M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"} /></svg>
                                                    </button>
                                                    <button
                                                        onClick={() => setConfirmAction({ type: 'delete', projectId: project.id })}
                                                        className="p-2 rounded-lg border border-zinc-700 text-zinc-400 hover:text-red-500 hover:border-red-500/30 hover:bg-red-500/10 transition-colors"
                                                        title="Delete Project"
                                                    >
                                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>

            </main>

            {/* Confirmation Modal */}
            {confirmAction && (
                <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl max-w-sm w-full shadow-2xl animate-in zoom-in-95">
                        <div className="w-12 h-12 bg-red-500/10 rounded-full flex items-center justify-center text-red-500 mx-auto mb-4">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                        </div>
                        <h3 className="text-lg font-bold text-white text-center mb-2">Confirm Action</h3>
                        <p className="text-zinc-400 text-sm text-center mb-6">
                            Are you sure you want to {confirmAction.type} this project? This action cannot be undone.
                        </p>
                        <div className="grid grid-cols-2 gap-3">
                            <button onClick={() => setConfirmAction(null)} className="px-4 py-2 bg-zinc-800 text-white rounded-lg font-bold text-sm hover:bg-zinc-700">Cancel</button>
                            <button
                                onClick={() => handleDeleteProject(confirmAction.projectId)}
                                className="px-4 py-2 bg-red-500 text-white rounded-lg font-bold text-sm hover:bg-red-600 shadow-lg shadow-red-500/20"
                            >
                                Confirm Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <AIChatWidget
                pageTitle="Admin Dashboard Audit"
                pageContext={JSON.stringify(stats, null, 2)}
                isOpen={isChatOpen}
                onClose={() => setIsChatOpen(false)}
            />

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

export default AdminDashboard;
