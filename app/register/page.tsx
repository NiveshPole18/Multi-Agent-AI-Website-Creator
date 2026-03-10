'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight, User, Mail, Lock, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { ThreeBackground } from '@/components/visuals/three-background';
import Link from 'next/link';
import axios from 'axios';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

export default function Register() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        email: '',
        username: '',
        password: '',
        displayName: '',
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const response = await axios.post('/api/auth/register', formData);
            toast.success('Registration successful!');

            if (response.data.success && response.data.data?.tokens) {
                const { accessToken } = response.data.data.tokens;
                // In a real app, you might want to use cookies for SSR compatibility
                localStorage.setItem('auth_token', accessToken);
                toast.info('Session created. Redirecting...');
                router.push('/dashboard');
            } else {
                router.push('/login');
            }
        } catch (error: any) {
            console.error('Registration error:', error);

            if (error.response?.status === 400 && error.response.data?.error?.details) {
                const details = error.response.data.error.details;
                const messages = Object.values(details).join('; ');
                toast.error(`Validation Failed: ${messages}`);
            } else {
                const message = error.response?.data?.error?.message || 'Registration failed. Check details.';
                toast.error(message);
            }
        } finally {
            setIsLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({ ...formData, [e.target.id]: e.target.value });
    };

    return (
        <main className="relative min-h-screen bg-slate-950 text-white flex items-center justify-center p-4 overflow-hidden">
            <ThreeBackground />

            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5 }}
                className="relative z-10 w-full max-w-md"
            >
                <div className="flex justify-center mb-8">
                    <Link href="/" className="flex items-center gap-2 font-black text-2xl uppercase tracking-tighter hover:opacity-80 transition-opacity">
                        <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20">
                            <Sparkles className="text-white w-6 h-6" />
                        </div>
                        Multi-Agent <span className="text-blue-500">AI</span>
                    </Link>
                </div>

                <Card className="bg-slate-900/40 border-white/10 backdrop-blur-xl shadow-2xl">
                    <CardHeader className="text-center">
                        <CardTitle className="text-2xl font-black uppercase tracking-tight text-white">Create Account</CardTitle>
                        <CardDescription className="text-slate-400">Join the future of web architecture</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="displayName" className="text-xs font-bold uppercase tracking-widest text-slate-500">Full Name</Label>
                                <div className="relative">
                                    <User className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                                    <Input
                                        id="displayName"
                                        placeholder="John Doe"
                                        className="pl-10 bg-white/5 border-white/10 text-white focus:border-blue-500 transition-all"
                                        required
                                        value={formData.displayName}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="username" className="text-xs font-bold uppercase tracking-widest text-slate-500">Username</Label>
                                <div className="relative">
                                    <User className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                                    <Input
                                        id="username"
                                        placeholder="johndoe"
                                        className="pl-10 bg-white/5 border-white/10 text-white focus:border-blue-500 transition-all"
                                        required
                                        value={formData.username}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="email" className="text-xs font-bold uppercase tracking-widest text-slate-500">Email Address</Label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                                    <Input
                                        id="email"
                                        type="email"
                                        placeholder="john@example.com"
                                        className="pl-10 bg-white/5 border-white/10 text-white focus:border-blue-500 transition-all"
                                        required
                                        value={formData.email}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="password" className="text-xs font-bold uppercase tracking-widest text-slate-500">Password</Label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-500" />
                                    <Input
                                        id="password"
                                        type="password"
                                        placeholder="••••••••"
                                        className="pl-10 bg-white/5 border-white/10 text-white focus:border-blue-500 transition-all"
                                        required
                                        value={formData.password}
                                        onChange={handleChange}
                                    />
                                </div>
                                <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">
                                    Min 8 chars, 1 number, 1 special char
                                </p>
                            </div>

                            <Button
                                type="submit"
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black h-12 mt-4"
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                    <>
                                        REGISTER NOW
                                        <ArrowRight className="ml-2 w-4 h-4" />
                                    </>
                                )}
                            </Button>
                        </form>
                    </CardContent>
                    <CardFooter className="flex flex-col items-center gap-4 border-t border-white/5 mt-4 pt-6">
                        <p className="text-sm text-slate-400">
                            Already have an account?{' '}
                            <Link href="/login" className="text-blue-500 font-bold hover:underline">
                                Login here
                            </Link>
                        </p>
                    </CardFooter>
                </Card>
            </motion.div>
        </main>
    );
}
