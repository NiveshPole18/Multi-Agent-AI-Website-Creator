'use client';

import React from 'react';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Zap,
  ArrowRight,
  Monitor,
  Cpu,
  Globe,
  Layout,
  Layers,
  Shield,
  Search
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ThreeBackground } from '@/components/visuals/three-background';
import Link from 'next/link';

export default function Home() {
  return (
    <main className="relative min-h-screen bg-slate-950 text-white overflow-hidden">
      <ThreeBackground />

      {/* Navigation */}
      <nav className="relative z-50 flex items-center justify-between px-8 py-6 max-w-7xl mx-auto border-b border-white/5 backdrop-blur-sm">
        <div className="flex items-center gap-2 font-black text-2xl uppercase tracking-tighter">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Sparkles className="text-white w-6 h-6" />
          </div>
          Multi-Agent <span className="text-blue-500">AI</span>
        </div>
        <div className="hidden md:flex items-center gap-8">
          <Link href="/dashboard" className="text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white transition-colors">
            Dashboard
          </Link>
          <Link href="/generator" className="text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white transition-colors">
            Generator
          </Link>
          <div className="h-4 w-[1px] bg-white/10 mx-2" />
          <Link href="/login" className="text-xs font-bold uppercase tracking-widest text-slate-400 hover:text-white transition-colors">
            Login
          </Link>
          <Link href="/register">
            <Button className="bg-white text-black hover:bg-slate-200 rounded-full px-6 font-bold shadow-xl shadow-white/5">
              Get Started
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative z-10 max-w-7xl mx-auto px-8 py-24 md:py-32 flex flex-col items-center text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-[10px] font-bold uppercase tracking-[0.2em] mb-8"
        >
          <Zap className="w-3.5 h-3.5" /> 3 Specialized Parallel Agents
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-6xl md:text-9xl font-black tracking-tighter mb-8 leading-[0.85] uppercase"
        >
          THE FUTURE <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-blue-600 to-purple-600">
            OF WEB
          </span><br />
          CREATION.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="max-w-2xl text-lg md:text-xl text-slate-400 mb-12 font-medium"
        >
          Orchestrate specialist AI agents to build, audit, and optimize complex web architectures in minutes. Not days.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="flex flex-col sm:row gap-4 justify-center"
        >
          <Link href="/generator">
            <Button className="px-10 py-8 bg-blue-600 hover:bg-blue-700 text-white font-black text-lg shadow-2xl shadow-blue-500/40 group">
              BUILD YOUR WEBSITE
              <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition" />
            </Button>
          </Link>
        </motion.div>
      </div>

      {/* Trust Bar */}
      <div className="relative z-10 p-12 mt-12 bg-slate-900/10 border-t border-white/5 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-center gap-12 md:gap-24 opacity-30 grayscale hover:grayscale-0 transition-all duration-700">
          <div className="flex items-center gap-2 font-bold text-xl"><Cpu className="w-6 h-6" /> OLLAMA</div>
          <div className="flex items-center gap-2 font-bold text-xl"><Globe className="w-6 h-6" /> NEXT.JS</div>
          <div className="flex items-center gap-2 font-bold text-xl"><Layers className="w-6 h-6" /> PRISMA</div>
          <div className="flex items-center gap-2 font-bold text-xl"><Shield className="w-6 h-6" /> DOCKER</div>
        </div>
      </div>

      <footer className="relative z-10 border-t border-white/5 py-8 text-center bg-slate-950/50 backdrop-blur-xl">
        <p className="text-[10px] uppercase tracking-widest font-bold text-slate-600">
          &copy; 2026 Architect AI. Self-Hosted. Local First. Completely Free.
        </p>
      </footer>
    </main>
  );
}
