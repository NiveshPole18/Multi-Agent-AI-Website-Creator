'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3,
  Code2,
  Plus,
  Layout,
  Settings,
  LogOut,
  ExternalLink,
  History,
  TrendingUp,
  Cpu,
  Globe
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ThreeBackground } from '@/components/visuals/three-background';
import Link from 'next/link';

export default function DashboardPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const token = localStorage.getItem('auth_token');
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
        console.error('Failed to fetch projects', error);
        setLoading(false);
      }
    };
    fetchProjects();
  }, []);

  const stats = [
    { label: 'Total Websites', value: projects.length, icon: Globe, color: 'text-blue-400' },
    { label: 'Agents Deployed', value: projects.length * 3, icon: Cpu, color: 'text-purple-400' },
    { label: 'Uptime Score', value: '99.9%', icon: TrendingUp, color: 'text-green-400' },
    { label: 'Storage Used', value: `${(projects.length * 2.4).toFixed(1)} MB`, icon: BarChart3, color: 'text-orange-400' },
  ];

  return (
    <div className="relative min-h-screen text-slate-100 flex overflow-hidden">
      <ThreeBackground />

      {/* Sidebar */}
      <aside className="w-64 border-r border-slate-800/50 bg-slate-950/30 backdrop-blur-xl hidden md:flex flex-col">
        <div className="p-6">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl uppercase tracking-tighter text-blue-500">
            <Layout className="w-6 h-6" />
            Architect
          </Link>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          <Link href="/dashboard">
            <Button variant="ghost" className="w-full justify-start gap-3 bg-blue-600/10 text-blue-400 border border-blue-600/20">
              <BarChart3 className="w-4 h-4" /> Dashboard
            </Button>
          </Link>
          <Link href="/generator">
            <Button variant="ghost" className="w-full justify-start gap-3 text-slate-400 hover:text-white">
              <Plus className="w-4 h-4" /> New Project
            </Button>
          </Link>
          <Link href="/dashboard/history">
            <Button variant="ghost" className="w-full justify-start gap-3 text-slate-400 hover:text-white">
              <History className="w-4 h-4" /> History
            </Button>
          </Link>
        </nav>

        <div className="p-4 border-t border-slate-800/50">
          <Button variant="ghost" className="w-full justify-start gap-3 text-slate-500 hover:text-red-400">
            <LogOut className="w-4 h-4" /> Logout
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-8 relative z-10 scrollbar-hide">
        <header className="flex items-center justify-between mb-12">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">System Overview</h1>
            <p className="text-slate-400 mt-1">Manage your AI-generated architectures and deployment stats.</p>
          </div>
          <Link href="/generator">
            <Button className="bg-blue-600 hover:bg-blue-700 shadow-lg shadow-blue-900/20">
              <Plus className="w-4 h-4 mr-2" /> Create New Site
            </Button>
          </Link>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <Card className="bg-slate-900/40 border-slate-800 shadow-xl backdrop-blur-md text-slate-100">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <stat.icon className={`w-5 h-5 ${stat.color}`} />
                  </div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-xs text-slate-500 uppercase tracking-widest font-bold mt-1">{stat.label}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Projects Section */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Recent Projects</h2>
            <Button variant="ghost" className="text-sm text-blue-400">View All</Button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {loading ? (
              [1, 2].map(i => (
                <div key={i} className="h-48 rounded-xl bg-slate-900/50 animate-pulse border border-slate-800" />
              ))
            ) : projects.length > 0 ? (
              projects.map((project, i) => (
                <motion.div
                  key={project.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                >
                  <Card className="bg-slate-900/40 border-slate-800 shadow-xl group hover:border-blue-500/50 transition-all duration-500 overflow-hidden backdrop-blur-md text-slate-100">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <div className="space-y-1">
                        <CardTitle className="text-lg font-bold group-hover:text-blue-400 transition-colors">
                          {project.name}
                        </CardTitle>
                        <CardDescription className="text-xs text-slate-500">
                          ID: {project.id.slice(-12)} • {new Date(project.createdAt).toLocaleDateString()}
                        </CardDescription>
                      </div>
                      <Link href={`/generator/${project.id}/comparison`}>
                        <Button size="icon" variant="ghost" className="text-slate-400 group-hover:text-blue-400">
                          <ExternalLink className="w-4 h-4" />
                        </Button>
                      </Link>
                    </CardHeader>
                    <CardContent>
                      <div className="mt-4 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="flex -space-x-2">
                            {[1, 2, 3].map(j => (
                              <div key={j} className={`w-6 h-6 rounded-full border-2 border-slate-900 bg-slate-800 flex items-center justify-center`}>
                                <Code2 className="w-3 h-3 text-slate-400" />
                              </div>
                            ))}
                          </div>
                          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">3 Architectures Built</p>
                        </div>
                        <div className="px-2 py-0.5 rounded bg-green-500/10 border border-green-500/20 text-[10px] text-green-500 font-bold">
                          READY
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))
            ) : (
              <div className="col-span-2 py-12 text-center bg-slate-900/20 rounded-2xl border border-dashed border-slate-800">
                <Layout className="w-12 h-12 text-slate-800 mx-auto mb-4" />
                <p className="text-slate-500">No projects found. Ready to architect something?</p>
                <Link href="/generator">
                  <Button variant="outline" className="mt-4 border-slate-700">Start Generating</Button>
                </Link>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
