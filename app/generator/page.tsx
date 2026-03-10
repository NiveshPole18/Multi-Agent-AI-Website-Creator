'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
    Send,
    Upload,
    FileText,
    Settings,
    PanelLeft,
    Monitor,
    Code2,
    Terminal,
    ArrowRight,
    Plus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useRouter } from 'next/navigation';

import { useEffect } from 'react';

export default function GeneratorPage() {
    const router = useRouter();
    const [simplePrompt, setSimplePrompt] = useState('');
    const [detailedPrompt, setDetailedPrompt] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [isBuilding, setIsBuilding] = useState(false);
    const [activeTab, setActiveTab] = useState('simple');
    const [project, setProject] = useState<any>(null);
    const [srs, setSrs] = useState<any>(null);
    const [logs, setLogs] = useState<string[]>(['[system] Generator standby.', '[system] Ready for input prompts...']);

    useEffect(() => {
        const token = localStorage.getItem('auth_token');
        if (!token) {
            router.push('/login');
        }
    }, [router]);

    const addLog = (msg: string) => {
        setLogs(prev => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
    };

    const handleGenerateSRS = async () => {
        try {
            const token = localStorage.getItem('auth_token');
            if (!token) {
                router.push('/login');
                return;
            }

            setIsGenerating(true);
            addLog('Initializing project...');

            const createRes = await fetch('/api/projects/create', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    name: simplePrompt.slice(0, 20) || 'New Website',
                    prompt: simplePrompt,
                    detailedPrompt: detailedPrompt,
                }),
            });

            const createData = await createRes.json();
            if (!createData.success) throw new Error(createData.error.message);

            const newProject = createData.data.project;
            setProject(newProject);
            addLog(`Project created: ${newProject.id}`);

            addLog('Generating SRS using DeepSeek-Coder...');
            const srsRes = await fetch(`/api/projects/${newProject.id}/srs`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
            });

            const srsData = await srsRes.json();
            if (!srsData.success) throw new Error(srsData.error.message);

            setSrs(srsData.data.srs);
            addLog('SRS generated successfully.');
            setIsGenerating(false);
        } catch (error: any) {
            addLog(`Error: ${error.message}`);
            setIsGenerating(false);
        }
    };

    const handleBuildWebsite = async () => {
        if (!project) return;
        try {
            const token = localStorage.getItem('auth_token');
            if (!token) {
                router.push('/login');
                return;
            }

            setIsBuilding(true);
            addLog('Starting multi-agent build process...');
            addLog('Triggering parallel generation (Monolithic, Microservices, Serverless)...');

            const res = await fetch(`/api/projects/${project.id}/generate`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`
                },
            });

            const data = await res.json();
            if (!data.success) throw new Error(data.error.message);

            addLog('Generation complete for all 3 agents!');
            setIsBuilding(false);
            addLog('Navigating to Comparison Mode...');
            router.push(`/generator/${project.id}/comparison`);
        } catch (error: any) {
            addLog(`Build Error: ${error.message}`);
            setIsBuilding(false);
        }
    };

    return (
        <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden">
            {/* Left Panel: Controls & Input */}
            <div className="w-1/2 flex flex-col border-r border-slate-800 bg-slate-900/50">
                <header className="px-6 py-4 flex items-center justify-between border-b border-slate-800">
                    <div className="flex items-center gap-2">
                        <PanelLeft className="w-5 h-5 text-blue-400" />
                        <h1 className="font-bold text-lg">Website AI Generator</h1>
                    </div>
                    <Button variant="ghost" size="icon">
                        <Settings className="w-5 h-5 text-slate-400" />
                    </Button>
                </header>

                <main className="flex-1 overflow-y-auto p-6 space-y-8">
                    {srs ? (
                        <motion.section
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="space-y-6"
                        >
                            <div className="flex items-center justify-between">
                                <h2 className="text-xl font-semibold flex items-center gap-2">
                                    <FileText className="w-5 h-5 text-green-500" />
                                    Generated SRS
                                </h2>
                                <Button variant="outline" size="sm" onClick={() => setSrs(null)}>Edit Prompts</Button>
                            </div>

                            <div className="space-y-4">
                                <Card className="bg-slate-800/50 border-slate-700">
                                    <CardHeader className="py-3">
                                        <CardTitle className="text-sm">Functional Requirements</CardTitle>
                                    </CardHeader>
                                    <CardContent className="text-xs text-slate-300 space-y-1">
                                        {srs.functionalRequirements.map((req: string, i: number) => (
                                            <p key={i}>• {req}</p>
                                        ))}
                                    </CardContent>
                                </Card>

                                <Card className="bg-slate-800/50 border-slate-700">
                                    <CardHeader className="py-3">
                                        <CardTitle className="text-sm">Database Schema</CardTitle>
                                    </CardHeader>
                                    <CardContent className="text-xs font-mono text-blue-300 whitespace-pre-wrap bg-slate-900 p-2 rounded">
                                        {typeof srs.databaseSchema === 'object'
                                            ? JSON.stringify(srs.databaseSchema, null, 2)
                                            : srs.databaseSchema}
                                    </CardContent>
                                </Card>
                            </div>

                            <div className="pt-4 space-y-2">
                                <p className="text-xs text-slate-500 text-center">Ready to build? Select an agent strategy.</p>
                                <div className="grid grid-cols-3 gap-2">
                                    <Button variant="secondary" className="text-xs bg-slate-800 border-slate-700">Monolithic</Button>
                                    <Button variant="secondary" className="text-xs bg-slate-800 border-slate-700">Microservices</Button>
                                    <Button variant="secondary" className="text-xs bg-slate-800 border-slate-700">Serverless</Button>
                                </div>
                                <Button
                                    className="w-full mt-4 bg-green-600 hover:bg-green-700 text-white font-bold"
                                    onClick={handleBuildWebsite}
                                    disabled={isBuilding}
                                >
                                    {isBuilding ? 'Building (Running 3 Agents)...' : 'Confirm & Build Website'}
                                </Button>
                            </div>
                        </motion.section>
                    ) : (
                        <>
                            <section className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-xl font-semibold flex items-center gap-2">
                                        <Send className="w-5 h-5 text-blue-500" />
                                        Input Prompts
                                    </h2>
                                </div>

                                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                                    <TabsList className="grid w-full grid-cols-2 bg-slate-800">
                                        <TabsTrigger value="simple">Simple Prompt</TabsTrigger>
                                        <TabsTrigger value="detailed">Detailed Prompt</TabsTrigger>
                                    </TabsList>

                                    <TabsContent value="simple" className="mt-4">
                                        <Card className="bg-slate-800/50 border-slate-700">
                                            <CardHeader>
                                                <CardTitle className="text-sm">Describe your dream website</CardTitle>
                                                <CardDescription className="text-slate-400 text-xs shadow-none">
                                                    Just tell us what you want to build in a few words.
                                                </CardDescription>
                                            </CardHeader>
                                            <CardContent>
                                                <Textarea
                                                    placeholder="e.g. A modern portfolio for a photographer..."
                                                    className="min-h-[120px] bg-slate-900 border-slate-700 text-slate-200 placeholder:text-slate-500"
                                                    value={simplePrompt}
                                                    onChange={(e) => setSimplePrompt(e.target.value)}
                                                    disabled={isGenerating}
                                                />
                                            </CardContent>
                                        </Card>
                                    </TabsContent>

                                    <TabsContent value="detailed" className="mt-4">
                                        <Card className="bg-slate-800/50 border-slate-700">
                                            <CardHeader>
                                                <CardTitle className="text-sm">Detailed Requirements</CardTitle>
                                                <CardDescription className="text-slate-400 text-xs shadow-none">
                                                    Specify architecture, features, and color schemes.
                                                </CardDescription>
                                            </CardHeader>
                                            <CardContent>
                                                <Textarea
                                                    placeholder="e.g. React/Next.js frontend, shadcn components..."
                                                    className="min-h-[120px] bg-slate-900 border-slate-700 text-slate-200 placeholder:text-slate-500"
                                                    value={detailedPrompt}
                                                    onChange={(e) => setDetailedPrompt(e.target.value)}
                                                    disabled={isGenerating}
                                                />
                                            </CardContent>
                                        </Card>
                                    </TabsContent>
                                </Tabs>
                            </section>

                            <section className="space-y-4">
                                <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider">Reference Files</h2>
                                <div className="border-2 border-dashed border-slate-700 rounded-xl p-8 flex flex-col items-center justify-center gap-3 bg-slate-800/20 hover:bg-slate-800/40 transition cursor-pointer">
                                    <div className="p-3 bg-slate-800 rounded-full">
                                        <Upload className="w-6 h-6 text-slate-400" />
                                    </div>
                                    <p className="text-sm text-slate-400">Upload images, PDFs, or design docs</p>
                                    <Button variant="outline" size="sm" className="bg-slate-800 border-slate-700 shadow-none" disabled={isGenerating}>
                                        Browse Files
                                    </Button>
                                </div>
                            </section>

                            <div className="pt-4">
                                <Button
                                    className="w-full py-6 bg-blue-600 hover:bg-blue-700 text-white font-bold text-lg shadow-lg group shadow-blue-900/20"
                                    onClick={handleGenerateSRS}
                                    disabled={isGenerating || (!simplePrompt && !detailedPrompt)}
                                >
                                    {isGenerating ? 'Generating SRS...' : 'Generate SRS & Build'}
                                    <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition" />
                                </Button>
                            </div>
                        </>
                    )}
                </main>
            </div>

            {/* Right Panel: Preview & Editor */}
            <div className="flex-1 flex flex-col bg-slate-950">
                <header className="px-6 py-4 flex items-center justify-between border-b border-slate-800 bg-slate-900/30">
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2 px-3 py-1 bg-slate-800 rounded-md ring-1 ring-blue-500/20">
                            <Monitor className="w-4 h-4 text-blue-400" />
                            <span className="text-xs font-medium uppercase tracking-tight">Live Preview</span>
                        </div>
                        <div className="flex items-center gap-2 px-3 py-1 text-slate-500">
                            <Code2 className="w-4 h-4" />
                            <span className="text-xs font-medium uppercase tracking-tight">Source Editor</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" className="text-xs text-slate-400 shadow-none">
                            <Plus className="w-4 h-4 mr-1" /> Compare Mode
                        </Button>
                        <Button variant="outline" size="sm" className="text-xs border-slate-700 bg-slate-900 shadow-none text-slate-300" disabled={!srs}>
                            Download Artifacts
                        </Button>
                    </div>
                </header>

                <div className="flex-1 flex flex-col">
                    <div className="flex-1 p-6 relative">
                        <div className="w-full h-full bg-slate-900/50 rounded-xl border border-slate-800 flex items-center justify-center">
                            <div className="text-center space-y-4">
                                {isGenerating || isBuilding ? (
                                    <motion.div
                                        animate={{ scale: [1, 1.1, 1] }}
                                        transition={{ repeat: Infinity, duration: 2 }}
                                        className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto"
                                    >
                                        <Settings className="w-8 h-8 text-blue-500 animate-spin" />
                                    </motion.div>
                                ) : (
                                    <Monitor className="w-16 h-16 text-slate-700 mx-auto" />
                                )}
                                <p className="text-slate-500 font-medium">
                                    {isGenerating ? 'AI Architect is analyzing requirements...' :
                                        isBuilding ? 'AI Agents are coding your website...' :
                                            'Initialize generation to see preview'}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="h-48 border-t border-slate-800 bg-slate-900/80 p-4 font-mono text-[10px] overflow-hidden flex flex-col">
                        <div className="flex items-center gap-2 mb-2 text-slate-400 flex-shrink-0">
                            <Terminal className="w-3 h-3" />
                            <span className="uppercase tracking-widest">Console Output</span>
                        </div>
                        <div className="space-y-1 overflow-y-auto flex-1 scrollbar-hide">
                            {logs.map((log, i) => (
                                <p key={i} className={log.includes('Error') ? 'text-red-400' : 'text-slate-500'}>{log}</p>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
