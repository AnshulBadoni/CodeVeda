import React, { useState, useEffect } from 'react';
import { sanityService } from '../services/sanityService';
import { Project } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

interface AdminStats {
    projects: Project[];
    docCount: number;
    imageCount: number;
    totalSize: number;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

const AdminDashboard: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const [stats, setStats] = useState<AdminStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});

    useEffect(() => {
        if (isAuthenticated) {
            loadStats();
        }
    }, [isAuthenticated]);

    const loadStats = async () => {
        setLoading(true);
        const data = await sanityService.getAdminStats();
        setStats(data);
        setLoading(false);
    };

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        // In a real app, this should be a secure check.
        // For this MVP, we use a hardcoded admin password or check against a known value.
        // Assuming 'admin' for simplicity or checking against a project's admin password logic if extended.
        if (password === 'admin123' || password === 'coveda-master') {
            setIsAuthenticated(true);
        } else {
            setError('Invalid admin credentials.');
        }
    };

    const formatBytes = (bytes: number, decimals = 2) => {
        if (!+bytes) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
    };

    const togglePasswordReveal = (id: string, type: string) => {
        setRevealedPasswords(prev => ({
            ...prev,
            [`${id}-${type}`]: !prev[`${id}-${type}`]
        }));
    };

    if (!isAuthenticated) {
        return (
            <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-4">
                <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-2xl w-full max-w-md shadow-2xl">
                    <div className="flex justify-center mb-6">
                        <div className="w-16 h-16 bg-[#D4AF37]/10 rounded-full flex items-center justify-center text-[#D4AF37]">
                            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                        </div>
                    </div>
                    <h2 className="text-2xl font-black text-white text-center mb-2">Admin Access</h2>
                    <p className="text-zinc-500 text-center text-sm mb-8">Restricted environment. Authentication required.</p>
                    <form onSubmit={handleLogin} className="space-y-4">
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Master Password"
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-white focus:border-[#D4AF37] focus:outline-none transition-colors"
                        />
                        {error && <p className="text-red-500 text-xs font-bold text-center">{error}</p>}
                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={onBack}
                                className="flex-1 px-4 py-3 bg-zinc-800 text-zinc-400 rounded-xl font-bold text-sm hover:bg-zinc-700 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="flex-1 px-4 py-3 bg-[#D4AF37] text-black rounded-xl font-bold text-sm hover:bg-[#b5952f] transition-colors"
                            >
                                Authenticate
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        );
    }

    if (loading || !stats) {
        return (
            <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-[#D4AF37] border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    const storageData = [
        { name: 'Used', value: stats.totalSize },
        { name: 'Free (Est)', value: 10 * 1024 * 1024 * 1024 - stats.totalSize } // Assuming 10GB limit for visualization
    ];

    return (
        <div className="min-h-screen bg-[#09090b] text-white font-sans selection:bg-[#D4AF37]/30">
            {/* Header */}
            <header className="border-b border-zinc-800 bg-zinc-900/50 backdrop-blur-xl sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-[#D4AF37] rounded-lg flex items-center justify-center text-black font-black text-lg">
                            A
                        </div>
                        <h1 className="font-black text-lg tracking-tight">CoVedA <span className="text-zinc-500 font-medium">Admin</span></h1>
                    </div>
                    <button onClick={onBack} className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
                {/* KV Stats */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl">
                        <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-1">Total Storage</p>
                        <h3 className="text-3xl font-black text-white">{formatBytes(stats.totalSize)}</h3>
                    </div>
                    <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl">
                        <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-1">Documents</p>
                        <h3 className="text-3xl font-black text-[#00C49F]">{stats.docCount}</h3>
                    </div>
                    <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl">
                        <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-1">Images</p>
                        <h3 className="text-3xl font-black text-[#FFBB28]">{stats.imageCount}</h3>
                    </div>
                    <div className="bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl">
                        <p className="text-zinc-500 text-xs font-bold uppercase tracking-widest mb-1">Projects</p>
                        <h3 className="text-3xl font-black text-[#FF8042]">{stats.projects.length}</h3>
                    </div>
                </div>

                {/* Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="bg-zinc-900/50 border border-zinc-800 p-8 rounded-2xl h-[400px] flex flex-col">
                        <h3 className="text-lg font-black mb-6">Storage Distribution</h3>
                        <div className="flex-1 w-full relative">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={storageData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={80}
                                        outerRadius={120}
                                        paddingAngle={5}
                                        dataKey="value"
                                    >
                                        {storageData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={index === 0 ? '#D4AF37' : '#333'} stroke="none" />
                                        ))}
                                    </Pie>
                                    <Tooltip
                                        contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '0.5rem', color: '#fff' }}
                                        formatter={(value: number) => formatBytes(value)}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center pointer-events-none">
                                <div className="text-3xl font-black text-white">{formatBytes(stats.totalSize)}</div>
                                <div className="text-xs text-zinc-500 font-bold uppercase tracking-widest">Used</div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-zinc-900/50 border border-zinc-800 p-8 rounded-2xl overflow-hidden h-[400px]">
                        <h3 className="text-lg font-black mb-6">Project Distribution</h3>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={stats.projects.map(p => ({ name: p.name, size: 1 }))}> {/* Mock size per project as 1 for now or derive from docs */}
                                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                                <XAxis dataKey="name" stroke="#52525b" tick={{ fontSize: 10 }} />
                                <YAxis stroke="#52525b" tick={{ fontSize: 10 }} />
                                <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '0.5rem' }} />
                                <Bar dataKey="size" fill="#00334E" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Password Table */}
                <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden">
                    <div className="p-6 border-b border-zinc-800">
                        <h3 className="text-lg font-black">Project Security Audit</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-zinc-900/80 text-zinc-400 uppercase tracking-widest text-[10px] font-bold">
                                <tr>
                                    <th className="px-6 py-4">Project</th>
                                    <th className="px-6 py-4">ID</th>
                                    <th className="px-6 py-4">Read Key</th>
                                    <th className="px-6 py-4">Write Key</th>
                                    <th className="px-6 py-4">Admin Key</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-800">
                                {stats.projects.map((project) => (
                                    <tr key={project.id} className="hover:bg-zinc-800/30 transition-colors">
                                        <td className="px-6 py-4 font-bold text-white max-w-[200px] truncate">{project.name}</td>
                                        <td className="px-6 py-4 font-mono text-zinc-500">{project.id}</td>
                                        {['readPassword', 'writePassword', 'adminPassword'].map((field) => {
                                            const val = project.settings?.[field as keyof typeof project.settings] as string;
                                            const key = `${project.id}-${field}`;
                                            const isRevealed = revealedPasswords[key];

                                            return (
                                                <td key={field} className="px-6 py-4 font-mono">
                                                    {val ? (
                                                        <div className="flex items-center gap-2">
                                                            <span className={isRevealed ? 'text-[#00C49F]' : 'text-zinc-600'}>
                                                                {isRevealed ? val : '••••••••'}
                                                            </span>
                                                            <button
                                                                onClick={() => togglePasswordReveal(project.id, field)}
                                                                className="text-zinc-500 hover:text-white transition-colors"
                                                            >
                                                                {isRevealed ? (
                                                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858-5.908a9.018 9.018 0 012.18-.328 1 1 0 01.983.823 8.32 8.32 0 001.037 4.168 1 1 0 01-1.636 1.157 7.002 7.002 0 01-1.424-2.146" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                                                                ) : (
                                                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                                                                )}
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <span className="text-zinc-700 text-xs italic">None</span>
                                                    )}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default AdminDashboard;
