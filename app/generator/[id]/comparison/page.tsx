'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Columns2,
    ChevronLeft,
    Zap,
    Layers,
    Cloud,
    CheckCircle2,
    AlertCircle,
    Download,
    Code2,
    Settings,
    ShieldCheck,
    Search,
    Sparkles,
    Send,
    Bot,
    User,
    Loader2,
    MessageSquare,
    X,
    ChevronRight,
    RefreshCw,
    Eye,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SandboxPreview } from '@/components/sandbox-preview';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card } from '@/components/ui/card';
import Link from 'next/link';

interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    updatedFiles?: string[];
}

const ARCH_CONFIG = {
    MONOLITHIC: {
        label: 'Monolithic',
        icon: Layers,
        color: 'blue',
        activeClass: 'data-[state=active]:bg-blue-600 data-[state=active]:text-white',
        badgeClass: 'bg-blue-900/30 text-blue-300 border-blue-800/50',
        description: 'Single unified Next.js 14 app. Best for rapid development.',
    },
    MICROSERVICES: {
        label: 'Microservices',
        icon: Zap,
        color: 'orange',
        activeClass: 'data-[state=active]:bg-orange-600 data-[state=active]:text-white',
        badgeClass: 'bg-orange-900/30 text-orange-300 border-orange-800/50',
        description: 'Independent services per domain. Best for scaling teams.',
    },
    SERVERLESS: {
        label: 'Serverless',
        icon: Cloud,
        color: 'purple',
        activeClass: 'data-[state=active]:bg-purple-600 data-[state=active]:text-white',
        badgeClass: 'bg-purple-900/30 text-purple-300 border-purple-800/50',
        description: 'API Routes & edge functions. Best for zero-maintenance.',
    },
} as const;

type ArchType = keyof typeof ARCH_CONFIG;

export default function ComparisonPage() {
    const params = useParams();
    const router = useRouter();
    const projectId = params.id as string;

    const [outputs, setOutputs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedAgent, setSelectedAgent] = useState<ArchType>('MONOLITHIC');
    const [isTesting, setIsTesting] = useState(false);
    const [isOptimizing, setIsOptimizing] = useState(false);
    const [testReports, setTestReports] = useState<Record<string, any>>({});
    const [chatOpen, setChatOpen] = useState(false);
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
        {
            role: 'assistant',
            content: 'Hi! I can help you refine the generated code. Ask me to fix styling, add features, change colors, or anything else about the current architecture.',
            timestamp: new Date(),
        }
    ]);
    const [chatInput, setChatInput] = useState('');
    const [isChatLoading, setIsChatLoading] = useState(false);
    const chatEndRef = useRef<HTMLDivElement>(null);
    const chatInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatMessages]);

    useEffect(() => {
        const fetchOutputs = async () => {
            try {
                const res = await fetch(`/api/projects/${projectId}/outputs`);
                const data = await res.json();
                if (!data.success) throw new Error(data.error?.message || 'Failed to load');
                setOutputs(data.data.outputs);
            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };
        if (projectId) fetchOutputs();
    }, [projectId]);

    const activeOutput = outputs.find(o => o.agentType === selectedAgent);
    const activeReport = testReports[selectedAgent];
    const fileCount = activeOutput?.files ? Object.keys(activeOutput.files).length : 0;

    const handleRunTests = async () => {
        try {
            setIsTesting(true);
            const res = await fetch(`/api/projects/${projectId}/test`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ agentType: selectedAgent }),
            });
            const data = await res.json();
            if (!data.success) throw new Error(data.error?.message || 'Test failed');
            setTestReports(prev => ({ ...prev, [selectedAgent]: data.data.report }));
        } catch (err: any) {
            console.error('Test error:', err);
        } finally {
            setIsTesting(false);
        }
    };

    const handleOptimize = async () => {
        try {
            setIsOptimizing(true);
            const res = await fetch(`/api/projects/${projectId}/optimize`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    agentType: selectedAgent,
                    issues: ['Performance boost', 'Accessibility fixes', 'ESLint resolution']
                }),
            });
            const data = await res.json();
            if (!data.success) throw new Error(data.error?.message || 'Optimize failed');
            setOutputs(prev => prev.map(o =>
                o.agentType === selectedAgent ? { ...o, files: data.data.files } : o
            ));
        } catch (err: any) {
            console.error('Optimization error:', err);
        } finally {
            setIsOptimizing(false);
        }
    };

    const handleDownload = () => {
        if (!activeOutput) return;
        window.location.href = `/api/projects/${projectId}/download?agentType=${selectedAgent}`;
    };

    const handleChatSend = async () => {
        const msg = chatInput.trim();
        if (!msg || isChatLoading) return;

        setChatInput('');
        const userMsg: ChatMessage = { role: 'user', content: msg, timestamp: new Date() };
        setChatMessages(prev => [...prev, userMsg]);
        setIsChatLoading(true);

        try {
            const res = await fetch(`/api/projects/${projectId}/refine`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: msg,
                    agentType: selectedAgent,
                }),
            });
            const data = await res.json();

            if (!data.success) throw new Error(data.error?.message || 'Refinement failed');

            const updatedFileKeys = Object.keys(data.data.updatedFiles || {});

            // Update the outputs state with new files
            setOutputs(prev => prev.map(o =>
                o.agentType === selectedAgent ? { ...o, files: data.data.files } : o
            ));

            const assistantMsg: ChatMessage = {
                role: 'assistant',
                content: `Done! I've updated ${updatedFileKeys.length} file${updatedFileKeys.length !== 1 ? 's' : ''}: ${updatedFileKeys.map(f => f.split('/').pop()).join(', ')}. The preview has been refreshed.`,
                timestamp: new Date(),
                updatedFiles: updatedFileKeys,
            };
            setChatMessages(prev => [...prev, assistantMsg]);
        } catch (err: any) {
            setChatMessages(prev => [...prev, {
                role: 'assistant',
                content: `Sorry, something went wrong: ${err.message}`,
                timestamp: new Date(),
            }]);
        } finally {
            setIsChatLoading(false);
        }
    };

    if (loading) return (
        <div className="h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
            <motion.div
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
                className="text-blue-500"
            >
                <Columns2 className="w-12 h-12" />
            </motion.div>
            <p className="text-slate-400 font-medium animate-pulse tracking-widest uppercase text-xs">Architecting Comparison...</p>
        </div>
    );

    if (error) return (
        <div className="h-screen bg-slate-950 flex items-center justify-center p-6">
            <Card className="bg-red-950/20 border-red-900/50 p-8 max-w-md text-center">
                <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <h2 className="text-xl font-bold text-red-200 mb-2">Load Error</h2>
                <p className="text-red-400/80 mb-6">{error}</p>
                <Link href="/generator">
                    <Button variant="outline" className="border-red-900 text-red-400 hover:bg-red-900/20">
                        Return to Generator
                    </Button>
                </Link>
            </Card>
        </div>
    );

    const config = ARCH_CONFIG[selectedAgent];

    return (
        <div className="flex flex-col h-screen bg-slate-950 text-slate-100 overflow-hidden">
            {/* Header */}
            <header className="px-6 py-3 border-b border-slate-800 bg-slate-900/50 flex items-center justify-between shadow-lg z-10 shrink-0">
                <div className="flex items-center gap-4">
                    <Link href="/generator">
                        <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white">
                            <ChevronLeft className="w-4 h-4 mr-1" /> Back
                        </Button>
                    </Link>
                    <div className="h-4 w-px bg-slate-800" />
                    <h1 className="text-sm font-bold flex items-center gap-2">
                        Comparison Hub
                        <span className="text-slate-500 font-mono text-[10px] bg-slate-800 px-2 py-0.5 rounded">
                            {projectId.slice(-8)}
                        </span>
                    </h1>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        className="bg-slate-900 border-slate-800 text-xs hover:bg-slate-800"
                        onClick={() => { setChatOpen(o => !o); setTimeout(() => chatInputRef.current?.focus(), 100); }}
                    >
                        <MessageSquare className="w-3.5 h-3.5 mr-1.5 text-green-400" />
                        AI Refine
                        {chatMessages.filter(m => m.role === 'user').length > 0 && (
                            <span className="ml-1.5 bg-green-600 text-white text-[9px] rounded-full w-4 h-4 flex items-center justify-center">
                                {chatMessages.filter(m => m.role === 'user').length}
                            </span>
                        )}
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        className="bg-slate-900 border-slate-800 text-xs hover:bg-slate-800"
                        onClick={handleDownload}
                        disabled={!activeOutput}
                    >
                        <Download className="w-3.5 h-3.5 mr-1.5 text-slate-400" /> Export
                    </Button>
                    <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700 text-xs font-bold"
                        onClick={() => {
                            // Find the SandboxPreview component's view state and toggle it 
                            // Note: We can also just rely on the existing tabs if they are integrated
                        }}
                    >
                        <Eye className="w-3.5 h-3.5 mr-1.5" />
                        Live Preview
                    </Button>
                </div>
            </header>

            {/* Architecture Tabs */}
            <div className="px-6 py-2 bg-slate-900/30 border-b border-slate-800 flex items-center justify-between shrink-0">
                <Tabs value={selectedAgent} onValueChange={v => setSelectedAgent(v as ArchType)} className="w-auto">
                    <TabsList className="bg-slate-900 border border-slate-800 h-9 p-1">
                        {(Object.keys(ARCH_CONFIG) as ArchType[]).map(type => {
                            const c = ARCH_CONFIG[type];
                            const Icon = c.icon;
                            const out = outputs.find(o => o.agentType === type);
                            const count = out?.files ? Object.keys(out.files).length : 0;
                            return (
                                <TabsTrigger
                                    key={type}
                                    value={type}
                                    className={`gap-2 px-4 text-xs transition-all ${c.activeClass}`}
                                >
                                    <Icon className="w-3.5 h-3.5" />
                                    {c.label}
                                    {count > 0 && (
                                        <span className="text-[9px] bg-white/10 px-1.5 py-0.5 rounded-full">{count}</span>
                                    )}
                                </TabsTrigger>
                            );
                        })}
                    </TabsList>
                </Tabs>
                <div className="flex items-center gap-4 text-[10px] text-slate-500 uppercase tracking-widest font-bold">
                    <span className="flex items-center gap-1.5"><ShieldCheck className="w-3 h-3 text-green-500" /> Isolated Sandbox</span>
                    <span className="flex items-center gap-1.5"><Search className="w-3 h-3 text-blue-500" /> AI Auditor</span>
                    {fileCount > 0 && (
                        <span className="flex items-center gap-1.5 text-slate-400">
                            <Code2 className="w-3 h-3 text-slate-500" /> {fileCount} files
                        </span>
                    )}
                </div>
            </div>

            {/* Main */}
            <main className="flex-1 flex overflow-hidden">
                {/* Left sidebar: metadata */}
                <div className="w-56 shrink-0 border-r border-slate-800 p-4 overflow-y-auto bg-slate-900/10 space-y-6">
                    {/* Architecture Info */}
                    <section className="space-y-2">
                        <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">Architecture</h3>
                        <Card className={`border p-3 ${config.badgeClass}`}>
                            <p className="text-xs font-bold uppercase tracking-tight">{selectedAgent}</p>
                            <p className="text-[10px] leading-relaxed mt-1 opacity-80">{config.description}</p>
                        </Card>
                        {activeOutput?.architecture?.details && (
                            <p className="text-[10px] text-slate-500 leading-relaxed">
                                {activeOutput.architecture.details}
                            </p>
                        )}
                    </section>

                    {/* File Count */}
                    <section className="space-y-2">
                        <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">File Stats</h3>
                        <div className="grid grid-cols-2 gap-2">
                            <div className="bg-slate-900/60 border border-slate-800 rounded p-2 text-center">
                                <p className="text-lg font-bold text-slate-200">{fileCount}</p>
                                <p className="text-[9px] text-slate-500 uppercase">Files</p>
                            </div>
                            <div className="bg-slate-900/60 border border-slate-800 rounded p-2 text-center">
                                <p className="text-lg font-bold text-slate-200">
                                    {activeOutput?.files
                                        ? Math.round(Object.values(activeOutput.files as Record<string, string>).join('').length / 1024)
                                        : 0}k
                                </p>
                                <p className="text-[9px] text-slate-500 uppercase">Chars</p>
                            </div>
                        </div>
                    </section>

                    {/* Quality Assurance */}
                    <section className="space-y-2">
                        <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">QA</h3>

                        {activeReport && (
                            <div className="p-3 rounded bg-slate-900/80 border border-slate-800/50 mb-2">
                                <div className="flex items-center justify-between mb-1.5">
                                    <span className="text-[10px] text-slate-400">Score</span>
                                    <span className={`text-sm font-bold ${activeReport.score > 80 ? 'text-green-500' : 'text-yellow-500'}`}>
                                        {activeReport.score}%
                                    </span>
                                </div>
                                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${activeReport.score || 0}%` }}
                                        className={`h-full ${activeReport.score > 80 ? 'bg-green-500' : 'bg-blue-600'}`}
                                    />
                                </div>
                                <div className="flex items-center justify-between mt-2 text-[10px]">
                                    <span className="text-slate-500">ESLint</span>
                                    {activeReport.results?.eslint?.success
                                        ? <CheckCircle2 className="w-3 h-3 text-green-500" />
                                        : <AlertCircle className="w-3 h-3 text-red-500" />
                                    }
                                </div>
                            </div>
                        )}

                        <Button
                            variant="outline"
                            className="w-full text-[10px] font-bold py-4 border-slate-800 bg-slate-900/50 hover:bg-slate-800"
                            onClick={handleRunTests}
                            disabled={isTesting || isOptimizing || !activeOutput}
                        >
                            {isTesting
                                ? <span className="flex items-center gap-2"><Settings className="w-3.5 h-3.5 animate-spin" /> Auditing...</span>
                                : 'Run AI Audit'
                            }
                        </Button>
                        <Button
                            variant="outline"
                            className="w-full text-[10px] font-bold py-4 border-blue-900/50 bg-blue-950/20 text-blue-400 hover:bg-blue-900/30"
                            onClick={handleOptimize}
                            disabled={isOptimizing || isTesting || !activeOutput}
                        >
                            {isOptimizing
                                ? <span className="flex items-center gap-2"><Settings className="w-3.5 h-3.5 animate-spin" /> Optimizing...</span>
                                : <span className="flex items-center gap-1.5"><Sparkles className="w-3 h-3" /> AI Optimize</span>
                            }
                        </Button>
                    </section>

                    {/* Tech Stack */}
                    <section className="space-y-2">
                        <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">Stack</h3>
                        <div className="flex flex-wrap gap-1.5">
                            {['Next.js 14', 'TypeScript', 'Tailwind', 'Prisma', 'MongoDB'].map(tech => (
                                <span key={tech} className="px-2 py-0.5 bg-slate-900 border border-slate-800 rounded text-[9px] font-mono text-slate-400">
                                    {tech}
                                </span>
                            ))}
                        </div>
                    </section>
                </div>

                {/* Center: Code Preview */}
                <div className="flex-1 p-3 bg-slate-950 overflow-hidden relative">
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={selectedAgent}
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 1.02 }}
                            transition={{ duration: 0.15 }}
                            className="h-full"
                        >
                            <SandboxPreview
                                files={activeOutput?.files || {}}
                                template={selectedAgent === 'MONOLITHIC' ? 'nextjs' : 'react'}
                            />
                        </motion.div>
                    </AnimatePresence>
                </div>

                {/* Right: AI Chat Panel */}
                <AnimatePresence>
                    {chatOpen && (
                        <motion.div
                            initial={{ width: 0, opacity: 0 }}
                            animate={{ width: 340, opacity: 1 }}
                            exit={{ width: 0, opacity: 0 }}
                            transition={{ duration: 0.2, ease: 'easeInOut' }}
                            className="shrink-0 border-l border-slate-800 bg-slate-900/50 flex flex-col overflow-hidden"
                        >
                            {/* Chat Header */}
                            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-900/80 shrink-0">
                                <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 bg-green-600/20 rounded-full flex items-center justify-center">
                                        <Bot className="w-3.5 h-3.5 text-green-400" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-slate-200">AI Refiner</p>
                                        <p className="text-[9px] text-slate-500">{selectedAgent} mode</p>
                                    </div>
                                </div>
                                <button onClick={() => setChatOpen(false)} className="text-slate-500 hover:text-slate-300">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            {/* Suggested prompts */}
                            {chatMessages.length <= 1 && (
                                <div className="px-3 py-2 border-b border-slate-800/50 space-y-1.5">
                                    <p className="text-[9px] text-slate-500 uppercase tracking-widest font-bold">Quick Actions</p>
                                    {[
                                        'Fix the CSS and make it look modern',
                                        'Add a dark/light mode toggle',
                                        'Make the homepage more attractive',
                                        'Fix Tailwind CSS configuration',
                                    ].map(suggestion => (
                                        <button
                                            key={suggestion}
                                            onClick={() => { setChatInput(suggestion); chatInputRef.current?.focus(); }}
                                            className="w-full text-left text-[10px] text-slate-400 hover:text-slate-200 bg-slate-800/40 hover:bg-slate-800 border border-slate-800/60 rounded px-2 py-1.5 transition-colors flex items-center gap-1.5"
                                        >
                                            <ChevronRight className="w-3 h-3 text-slate-600" />
                                            {suggestion}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Messages */}
                            <div className="flex-1 overflow-y-auto p-3 space-y-3">
                                {chatMessages.map((msg, i) => (
                                    <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                                        <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${msg.role === 'user' ? 'bg-blue-600/20' : 'bg-green-600/20'}`}>
                                            {msg.role === 'user'
                                                ? <User className="w-3.5 h-3.5 text-blue-400" />
                                                : <Bot className="w-3.5 h-3.5 text-green-400" />
                                            }
                                        </div>
                                        <div className={`max-w-[240px] text-[11px] leading-relaxed rounded-lg px-3 py-2 ${msg.role === 'user'
                                            ? 'bg-blue-600/20 text-blue-100 rounded-tr-none'
                                            : 'bg-slate-800/60 text-slate-300 rounded-tl-none'
                                            }`}>
                                            {msg.content}
                                            {msg.updatedFiles && msg.updatedFiles.length > 0 && (
                                                <div className="mt-2 space-y-0.5">
                                                    {msg.updatedFiles.map(f => (
                                                        <div key={f} className="text-[9px] font-mono text-green-400 flex items-center gap-1">
                                                            <CheckCircle2 className="w-2.5 h-2.5" />
                                                            {f}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                {isChatLoading && (
                                    <div className="flex gap-2">
                                        <div className="w-6 h-6 rounded-full bg-green-600/20 flex items-center justify-center shrink-0">
                                            <Bot className="w-3.5 h-3.5 text-green-400" />
                                        </div>
                                        <div className="bg-slate-800/60 rounded-lg rounded-tl-none px-3 py-2 flex items-center gap-1.5">
                                            <Loader2 className="w-3 h-3 text-slate-400 animate-spin" />
                                            <span className="text-[11px] text-slate-400">Refining code...</span>
                                        </div>
                                    </div>
                                )}
                                <div ref={chatEndRef} />
                            </div>

                            {/* Input */}
                            <div className="p-3 border-t border-slate-800 bg-slate-900/80 shrink-0">
                                <div className="flex items-center gap-2 bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2">
                                    <input
                                        ref={chatInputRef}
                                        type="text"
                                        value={chatInput}
                                        onChange={e => setChatInput(e.target.value)}
                                        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleChatSend(); } }}
                                        placeholder={`Refine ${selectedAgent.toLowerCase()} code...`}
                                        disabled={isChatLoading || !activeOutput}
                                        className="flex-1 bg-transparent text-[12px] text-slate-200 placeholder-slate-600 outline-none"
                                    />
                                    <button
                                        onClick={handleChatSend}
                                        disabled={isChatLoading || !chatInput.trim() || !activeOutput}
                                        className="text-blue-400 hover:text-blue-300 disabled:text-slate-600 transition-colors"
                                    >
                                        {isChatLoading
                                            ? <Loader2 className="w-4 h-4 animate-spin" />
                                            : <Send className="w-4 h-4" />
                                        }
                                    </button>
                                </div>
                                <p className="text-[9px] text-slate-600 mt-1.5 text-center">
                                    Changes apply to {selectedAgent} tab only
                                </p>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </main>
        </div>
    );
}
