import React, { useState, useEffect } from 'react';
import { Project } from '../types';
import { sanityService } from '../services/sanityService';
import { RadialBarChart, RadialBar, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface ProjectAdminViewProps {
    project: Project & { docCount?: number };
    onBack: () => void;
}

interface AnalyticsData {
    history: any[];
    contentStats: {
        wordCount: number;
        codeBlockCount: number;
        mediaCount: number;
        readingTime: number;
        contentScore: number;
    };
    healthBreakdown: {
        seo: number;
        structure: number;
        completeness: number;
    }
}

const ProjectAdminView: React.FC<ProjectAdminViewProps> = ({ project, onBack }) => {
    const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'audit' | 'settings'>('overview');
    const [isAdminOnly, setIsAdminOnly] = useState(project.settings?.isAdminOnly || false);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        loadAnalytics();
    }, [project.id]);

    const loadAnalytics = async () => {
        setLoading(true);
        const data = await sanityService.getProjectAnalytics(project.id);
        setAnalytics(data);
        setLoading(false);
    };

    if (loading || !analytics) {
        return (
            <div className="flex flex-col items-center justify-center p-20">
                <div className="w-10 h-10 border-2 border-zinc-800 border-t-[#D4AF37] rounded-full animate-spin mb-4" />
                <div className="text-[#D4AF37] text-xs font-bold uppercase tracking-widest animate-pulse">Analyzing Project DNA...</div>
            </div>
        );
    }

    const healthGrade =
        analytics.contentStats.contentScore >= 90 ? 'A' :
            analytics.contentStats.contentScore >= 80 ? 'B' :
                analytics.contentStats.contentScore >= 60 ? 'C' : 'F';

    const healthColor =
        healthGrade === 'A' ? 'text-[#D4AF37] bg-[#D4AF37]/10' :
            healthGrade === 'B' ? 'text-blue-400 bg-blue-400/10' :
                healthGrade === 'C' ? 'text-zinc-400 bg-zinc-400/10' : 'text-red-500 bg-red-500/10';

    const radarData = [
        { name: 'SEO', value: analytics.healthBreakdown.seo, fill: '#D4AF37' },
        { name: 'Structure', value: analytics.healthBreakdown.structure, fill: '#FFFFFF' },
        { name: 'Completeness', value: analytics.healthBreakdown.completeness, fill: '#00334E' },
    ];

    return (
        <div className="bg-zinc-900 min-h-screen text-white rounded-2xl overflow-hidden relative border border-zinc-800">

            {/* Hero Header */}
            <div className="h-48 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#09090b] z-10" />
                <img
                    src={`https://image.pollinations.ai/prompt/abstract%20digital%20visualization%20of%20${project.category}%20concept%20dark%20gold%20theme?width=1200&height=400&nologo=true`}
                    alt="hero"
                    className="w-full h-full object-cover opacity-30 grayscale"
                />
                <div className="absolute bottom-6 left-6 z-20 flex items-end gap-6 w-full">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                            <button onClick={onBack} className="text-zinc-500 hover:text-white transition-colors flex items-center gap-1 text-xs font-bold uppercase tracking-widest">
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                                Back to Dashboard
                            </button>
                        </div>
                        <h1 className="text-4xl font-black tracking-tight text-white mb-1">{project.name}</h1>
                        <p className="text-zinc-400 text-sm max-w-xl line-clamp-1">{project.description}</p>
                    </div>

                    <div className="mr-12 flex flex-col items-end">
                        <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest mb-1">Health Grade</div>
                        <div className={`text-5xl font-black ${healthColor} px-4 py-2 rounded-xl border border-white/5`}>{healthGrade}</div>
                    </div>
                </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex border-b border-zinc-800 px-6">
                {['overview', 'history', 'audit', 'settings'].map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab as any)}
                        className={`px-6 py-4 text-xs font-bold uppercase tracking-widest border-b-2 transition-colors ${activeTab === tab ? 'border-[#D4AF37] text-white' : 'border-transparent text-zinc-500 hover:text-zinc-300'}`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            <div className="p-6 lg:p-12">

                {/* VIEW: OVERVIEW */}
                {activeTab === 'overview' && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                        {/* Stats Cards */}
                        <div className="space-y-4">
                            <div className="bg-zinc-800/50 p-6 rounded-xl border border-zinc-700/50">
                                <div className="text-zinc-500 text-[10px] uppercase tracking-widest font-black mb-2">Docs Volume</div>
                                <div className="text-3xl font-black text-white">{analytics.contentStats.wordCount} <span className="text-sm font-medium text-zinc-500">words</span></div>
                                <div className="mt-2 text-xs text-zinc-400 flex items-center gap-2">
                                    <span className="text-[#D4AF37]">~{analytics.contentStats.readingTime} min</span> reading time
                                </div>
                            </div>

                            <div className="bg-zinc-800/50 p-6 rounded-xl border border-zinc-700/50">
                                <div className="text-zinc-500 text-[10px] uppercase tracking-widest font-black mb-2">Code Density</div>
                                <div className="text-3xl font-black text-white">{analytics.contentStats.codeBlockCount} <span className="text-sm font-medium text-zinc-500">blocks</span></div>
                            </div>

                            <div className="bg-zinc-800/50 p-6 rounded-xl border border-zinc-700/50">
                                <div className="text-zinc-500 text-[10px] uppercase tracking-widest font-black mb-2">Rich Media</div>
                                <div className="text-3xl font-black text-white">{analytics.contentStats.mediaCount} <span className="text-sm font-medium text-zinc-500">assets</span></div>
                            </div>
                        </div>

                        {/* Radar Chart */}
                        <div className="lg:col-span-2 bg-zinc-800/30 p-8 rounded-xl border border-zinc-700/50 relative">
                            <h3 className="absolute top-6 left-6 text-zinc-500 text-[10px] font-black uppercase tracking-widest">Content DNA</h3>
                            <div className="h-[300px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <RadialBarChart cx="50%" cy="50%" innerRadius="10%" outerRadius="80%" barSize={20} data={radarData}>
                                        <RadialBar
                                            label={{ position: 'insideStart', fill: '#000' }}
                                            background
                                            dataKey="value"
                                        />
                                        <Legend iconSize={10} layout="vertical" verticalAlign="middle" wrapperStyle={{ right: 0, top: 0, bottom: 0 }} />
                                        <Tooltip contentStyle={{ backgroundColor: '#18181b', borderRadius: '8px', border: '1px solid #27272a' }} />
                                    </RadialBarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                    </div>
                )}

                {/* VIEW: HISTORY */}
                {activeTab === 'history' && (
                    <div className="max-w-3xl mx-auto">
                        <h3 className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-6">Activity Timeline</h3>
                        <div className="relative border-l border-zinc-800 ml-3 space-y-8 pb-12">
                            {analytics.history.map((item, idx) => (
                                <div key={idx} className="relative pl-8 group">
                                    <div className={`absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-[#09090b] ${item.type === 'create' ? 'bg-[#D4AF37]' : 'bg-zinc-600 group-hover:bg-[#D4AF37]'} transition-colors`} />
                                    <div>
                                        <div className="text-sm font-bold text-white group-hover:text-[#D4AF37] transition-colors cursor-pointer">{item.title}</div>
                                        <div className="text-xs text-zinc-500 mt-1 flex items-center gap-2">
                                            <span>{new Date(item.date).toLocaleDateString()}</span>
                                            <span>•</span>
                                            <span className="uppercase text-[10px] tracking-wider">{item.type}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                            {analytics.history.length === 0 && (
                                <div className="text-zinc-500 text-sm italic pl-8">No recorded activity.</div>
                            )}
                        </div>
                    </div>
                )}

                {/* VIEW: AUDIT */}
                {activeTab === 'audit' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {[
                            { label: 'Search Optimization', score: analytics.healthBreakdown.seo, desc: 'Presence of subtitles and description tags.' },
                            { label: 'Structural Integrity', score: analytics.healthBreakdown.structure, desc: 'Balance of code blocks and media.' },
                            { label: 'Content Depth', score: analytics.healthBreakdown.completeness, desc: 'Average word count per documentation page.' }
                        ].map(metric => (
                            <div key={metric.label} className="bg-zinc-800/30 p-6 rounded-xl border border-zinc-700/50">
                                <div className="flex justify-between items-start mb-4">
                                    <div>
                                        <div className="text-white font-bold text-sm">{metric.label}</div>
                                        <div className="text-zinc-500 text-xs mt-1">{metric.desc}</div>
                                    </div>
                                    <div className={`text-xl font-black ${metric.score > 80 ? 'text-[#D4AF37]' : metric.score > 50 ? 'text-zinc-400' : 'text-red-500'}`}>
                                        {metric.score}/100
                                    </div>
                                </div>
                                <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
                                    <div className={`h-full ${metric.score > 80 ? 'bg-[#D4AF37]' : metric.score > 50 ? 'bg-zinc-500' : 'bg-red-500'}`} style={{ width: `${metric.score}%` }} />
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* VIEW: SETTINGS */}
                {activeTab === 'settings' && (
                    <div className="max-w-xl mx-auto space-y-8">
                        <div>
                            <h3 className="text-zinc-500 text-[10px] font-black uppercase tracking-widest mb-6">Security & Visibility</h3>

                            <div className="bg-zinc-800/30 p-8 rounded-xl border border-zinc-800 space-y-6">
                                <div className="flex items-center justify-between">
                                    <div className="space-y-1">
                                        <div className="text-sm font-bold text-white uppercase tracking-wider">Admin-Only Access</div>
                                        <div className="text-[10px] text-zinc-500 font-medium">Hide this project from the main registry for non-admins.</div>
                                    </div>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={isAdminOnly}
                                            onChange={(e) => setIsAdminOnly(e.target.checked)}
                                            className="sr-only peer"
                                        />
                                        <div className="w-11 h-6 bg-zinc-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#D4AF37]"></div>
                                    </label>
                                </div>

                                <div className="pt-4 border-t border-zinc-800">
                                    <button
                                        onClick={async () => {
                                            setIsSaving(true);
                                            await sanityService.adminUpdateProject(project.id, {
                                                settings: { ...project.settings, isAdminOnly }
                                            });
                                            setIsSaving(false);
                                            alert('Workspace security parameters updated.');
                                        }}
                                        disabled={isSaving}
                                        className="w-full py-4 bg-[#D4AF37] text-black font-black text-[10px] uppercase tracking-widest rounded-lg hover:bg-[#b8962d] active:scale-[0.98] transition-all disabled:opacity-50"
                                    >
                                        {isSaving ? 'Synchronizing...' : 'Save Configuration'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
};

export default ProjectAdminView;
