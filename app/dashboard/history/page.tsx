'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
    History,
    Layout,
    BarChart3,
    Plus,
    ExternalLink,
    Search,
    Calendar,
    Code2,
    ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ThreeBackground } from '@/components/visuals/three-background';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function HistoryPage() {
    const router = useRouter();
    const [projects, setProjects] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const token = localStorage.getItem('auth_token');
                if (!token) {
                    router.push('/login');
                    return;
                }

                const res = await fetch('/api/projects', {
                    headers: {
                        'Authorization': `Bearer ${token}`
                    }
                });
                const data = await res.json();
                if (data.success) {
                    setProjects(data.data.projects);
                }
                setLoading(false);
            } catch (error) {
                console.error('Failed to fetch project history', error);
                setLoading(false);
            }
        };
        fetchHistory();
    }, [router]);

    const filteredProjects = projects.filter(p =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className="relative min-h-screen text-slate-100 flex overflow-hidden">
            <ThreeBackground />

            {/* Sidebar - Reusing the same structure for consistency */}
            <aside className="w-64 border-r border-slate-800/50 bg-slate-950/30 backdrop-blur-xl hidden md:flex flex-col">
                <div className="p-6">
                    <Link href="/" className="flex items-center gap-2 font-bold text-xl uppercase tracking-tighter text-blue-500">
                        <Layout className="w-6 h-6" />
                        Architect
                    </Link>
                </div>

                <nav className="flex-1 px-4 space-y-2">
                    <Link href="/dashboard">
                        <Button variant="ghost" className="w-full justify-start gap-3 text-slate-400 hover:text-white">
                            <BarChart3 className="w-4 h-4" /> Dashboard
                        </Button>
                    </Link>
                    <Link href="/generator">
                        <Button variant="ghost" className="w-full justify-start gap-3 text-slate-400 hover:text-white">
                            <Plus className="w-4 h-4" /> New Project
                        </Button>
                    </Link>
                    <Link href="/dashboard/history">
                        <Button variant="ghost" className="w-full justify-start gap-3 bg-blue-600/10 text-blue-400 border border-blue-600/20">
                            <History className="w-4 h-4" /> History
                        </Button>
                    </Link>
                </nav>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto p-8 relative z-10 scrollbar-hide">
                <header className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Project History</h1>
                        <p className="text-slate-400 mt-1">Review and manage all your AI-generated architectures.</p>
                    </div>
                    <div className="relative w-full md:w-72">
                        <Search className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                        <Input
                            placeholder="Search projects..."
                            className="pl-10 bg-slate-900/50 border-slate-800"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </header>

                <section className="space-y-4">
                    {loading ? (
                        [1, 2, 3].map(i => (
                            <div key={i} className="h-24 rounded-xl bg-slate-900/50 animate-pulse border border-slate-800" />
                        ))
                    ) : filteredProjects.length > 0 ? (
                        <div className="space-y-3">
                            {filteredProjects.map((project, i) => (
                                <motion.div
                                    key={project.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.05 }}
                                >
                                    <Card className="bg-slate-900/40 border-slate-800 shadow-xl group hover:border-blue-500/50 transition-all duration-300 backdrop-blur-md text-slate-100">
                                        <CardContent className="p-4 flex items-center justify-between">
                                            <div className="flex items-center gap-4">
                                                <div className="w-12 h-12 rounded-lg bg-blue-600/10 flex items-center justify-center border border-blue-600/20">
                                                    <Code2 className="w-6 h-6 text-blue-400" />
                                                </div>
                                                <div>
                                                    <h3 className="font-bold group-hover:text-blue-400 transition-colors">{project.name}</h3>
                                                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                                                        <span className="flex items-center gap-1">
                                                            <Calendar className="w-3 h-3" />
                                                            {new Date(project.createdAt).toLocaleDateString()}
                                                        </span>
                                                        <span>•</span>
                                                        <span className="uppercase tracking-widest font-bold text-[9px] text-slate-600">ID: {project.id.slice(-8)}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <Link href={`/generator/${project.id}/comparison`}>
                                                    <Button variant="ghost" size="sm" className="hidden md:flex items-center gap-2 text-slate-400 hover:text-blue-400">
                                                        View Comparison <ChevronRight className="w-4 h-4" />
                                                    </Button>
                                                </Link>
                                                <Link href={`/generator/${project.id}/comparison`}>
                                                    <Button size="icon" variant="ghost" className="md:hidden text-slate-400">
                                                        <ExternalLink className="w-4 h-4" />
                                                    </Button>
                                                </Link>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </motion.div>
                            ))}
                        </div>
                    ) : (
                        <div className="py-20 text-center bg-slate-900/20 rounded-2xl border border-dashed border-slate-800">
                            <History className="w-12 h-12 text-slate-800 mx-auto mb-4" />
                            <p className="text-slate-500">No matching projects found in your history.</p>
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}
