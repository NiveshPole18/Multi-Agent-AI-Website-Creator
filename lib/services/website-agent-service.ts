import { getModelExecutor } from './ai-service';
import { AI_CONFIG } from '@/lib/config';
import { AIJsonParser } from '../utils/json-parser';

export interface WebsiteGenerationResult {
    architecture: any;
    fileTree: any;
    files: Record<string, string>;
    envTemplate: string;
    dockerfile: string;
    readme: string;
}

// The "golden standard" design system injected into every generation
const DESIGN_SYSTEM_PROMPT = `
DESIGN PHILOSOPHY:
- Modern Dark Theme: Use bg-[#030712] or similar dark bases
- Glassmorphism & Depth: backdrop-blur-xl, fine borders (border-white/10), and subtle shadows
- Premium Typography: Gradient text (bg-clip-text) and large, clean headings
- Micro-interactions & Animations: Add hover scrolling animations everywhere, smooth transitions, hover glow effects, rotating elements, and subtle floating animations.
- 3D Elements & Backgrounds: MUST include 3D elements (using CSS transforms) and animated backgrounds (mesh gradients, aurora, dot grids, particle or generative effects).
- Navigation: MUST include a very good, premium glassmorphic navbar with smooth scroll and hover states in every website generated.
- High-Quality Imagery: If the website demands an image, fetch relevant and stunning images dynamically from source (e.g. \`https://source.unsplash.com/random/1920x1080/?\${keyword}\` or Pexels) based on the prompt/topic.
- Responsive: Ensure layouts work perfectly on mobile and desktop
`;

export class WebsiteAgentService {
    private ai = getModelExecutor();

    async generate(
        type: 'MONOLITHIC' | 'MICROSERVICES' | 'SERVERLESS',
        srs: any
    ): Promise<WebsiteGenerationResult> {
        console.log(`[WebsiteAgentService] Starting generation for ${type}...`);

        const manifest = await this.generateManifest(type, srs);
        const filePaths = this.flattenFileTree(manifest.fileTree);
        console.log(`[WebsiteAgentService] Populating ${filePaths.length} files for ${type}...`);

        const files: Record<string, string> = {};
        const parallelLimit = 4; // Number of parallel file generation tasks

        console.log(`[WebsiteAgentService] Starting parallel generation with limit ${parallelLimit}...`);

        const processFile = async (path: string) => {
            let retryCount = 0;
            const maxRetries = 2;
            let success = false;

            while (retryCount <= maxRetries && !success) {
                try {
                    const temp = retryCount === 0 ? 0.15 : 0.3;
                    const contents = await this.generateFileBatch(type, srs, manifest, [path], temp);

                    if (!contents[path] || contents[path].length < 10) {
                        throw new Error(`AI response missing or empty file: ${path}`);
                    }

                    files[path] = contents[path];
                    success = true;
                } catch (error: any) {
                    retryCount++;
                    console.warn(`[WebsiteAgentService] File ${path} failed (attempt ${retryCount}/${maxRetries + 1}):`, error.message);
                    if (retryCount <= maxRetries) {
                        await new Promise(r => setTimeout(r, 2000 * retryCount));
                    } else {
                        console.error(`[WebsiteAgentService] Critical failure for ${path}:`, error.message);
                        // We continue instead of throwing to allow other files to complete
                    }
                }
            }
        };

        // Process in chunks of parallelLimit to avoid overwhelming the queue too fast
        for (let i = 0; i < filePaths.length; i += parallelLimit) {
            const chunk = filePaths.slice(i, i + parallelLimit);
            await Promise.all(chunk.map(path => processFile(path)));
            console.log(`[WebsiteAgentService] Progressive progress: ${Math.min(i + parallelLimit, filePaths.length)}/${filePaths.length} files done.`);
        }

        return { ...manifest, files };
    }

    private async generateManifest(type: string, srs: any) {
        const archNote: Record<string, string> = {
            MONOLITHIC: 'Single Next.js 14 app. All features in /app directory. One package.json.',
            MICROSERVICES: 'Next.js frontend in /frontend/, Express API in /api-gateway/, and service folders like /services/auth/, /services/projects/. Each has own package.json.',
            SERVERLESS: 'Next.js 14 with heavy API route usage. All backend is /app/api/ serverless functions. Edge runtime where possible.',
        };

        const systemPrompt = `You are an expert Solutions Architect. Generate a complete and professional multi-page file tree for a ${type} application.
${DESIGN_SYSTEM_PROMPT}

Architecture: ${archNote[type]}

Guidelines:
1. DESIGN FOR MULTI-PAGE: Include professional routes in the /app directory (e.g., /app/about, /app/features, /app/contact, /app/dashboard).
2. Create a clean component library in /components.
3. Include standard config files: globals.css, tailwind.config.ts, prisma/schema.prisma, package.json, etc.
4. Use Next.js 14 App Router (page.tsx, layout.tsx).

RETURN ONLY VALID JSON.`;

        const prompt = `Project: ${srs.title}
Description: ${srs.description}
Requirements: ${Array.isArray(srs.functionalRequirements) ? srs.functionalRequirements.join(', ') : srs.functionalRequirements}

Generate a complex, multi-page architecture + comprehensive file tree. Analyze the project description and requirements to decide on the best page and folder structure. Include deep-level routes and a consistent design system.

Return this JSON structure (add all necessary files to make it a $50k agency-level project):
{
  "architecture": { "type": "${type}", "details": "Detailed breakdown of the multi-page strategy" },
  "fileTree": {
     "app": {
       "layout.tsx": null,
       "page.tsx": null,
       "globals.css": null
     },
     "package.json": null
     // ... define a deep, complete file tree here ...
     // IMPORTANT: Values MUST be null for files. Objects only for directories.
  },
  "envTemplate": "DATABASE_URL=\\nNEXTAUTH_SECRET=",
  "dockerfile": "FROM node:20-alpine\\nWORKDIR /app\\nCOPY . .\\nRUN npm ci && npm run build\\nCMD [\\"node\\", \\".next/standalone/server.js\\"]",
  "readme": "# ${srs.title}\\n\\n## Features\\n- Premium 3D Design\\n- Multi-page architecture\\n- Responsive for all devices\\n\\n## Getting Started\\nnpm install && npm run dev"
}`;

        const result = await this.ai.execute({
            prompt, systemPrompt,
            model: AI_CONFIG.primaryModel,
            temperature: 0.1,
            maxTokens: 8000,
            responseMimeType: 'application/json'
        });

        return AIJsonParser.parse(result.content);
    }

    private async generateFileBatch(type: string, srs: any, manifest: any, paths: string[], temperature: number = 0.15) {
        const cssGuidance = paths.some(p => p.endsWith('.css')) ? `
FOR globals.css SPECIFICALLY — this must be a masterpiece:
\`\`\`css
:root {
  --primary: #8b5cf6;
  --primary-glow: rgba(139, 92, 246, 0.4);
  --secondary: #06b6d4;
  --accent: #f59e0b;
  --bg: #030712;
  --surface: rgba(255,255,255,0.03);
  --border: rgba(255,255,255,0.08);
}
* { box-sizing: border-box; margin: 0; padding: 0; }
html { scroll-behavior: smooth; }
body { background: var(--bg); color: #e2e8f0; font-family: 'Inter', system-ui, sans-serif; }

@keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-18px); } }
@keyframes glow-pulse { 0%,100% { box-shadow: 0 0 20px var(--primary-glow); } 50% { box-shadow: 0 0 60px var(--primary-glow), 0 0 100px rgba(139,92,246,0.2); } }
@keyframes gradient-shift { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
@keyframes fade-up { from { opacity:0; transform:translateY(24px); } to { opacity:1; transform:translateY(0); } }
@keyframes spin-slow { to { transform: rotate(360deg); } }
@keyframes shimmer { 0% { transform:translateX(-100%); } 100% { transform:translateX(100%); } }

.animate-float { animation: float 6s ease-in-out infinite; }
.animate-glow { animation: glow-pulse 3s ease-in-out infinite; }
.animate-fade-up { animation: fade-up 0.6s ease-out forwards; }
.gradient-text { background: linear-gradient(135deg, #8b5cf6, #06b6d4, #f59e0b); background-size: 200%; -webkit-background-clip: text; -webkit-text-fill-color: transparent; animation: gradient-shift 4s ease infinite; }
.glass { background: var(--surface); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); border: 1px solid var(--border); }
.card-3d { transform-style: preserve-3d; transition: transform 0.3s ease; }
.card-3d:hover { transform: perspective(1000px) rotateY(-5deg) rotateX(3deg) scale(1.02); }
.glow-border { position: relative; } 
.glow-border::before { content:''; position:absolute; inset:-1px; border-radius:inherit; background:linear-gradient(135deg,var(--primary),var(--secondary)); z-index:-1; opacity:0; transition:opacity 0.3s; }
.glow-border:hover::before { opacity:1; }
.dot-grid { background-image: radial-gradient(circle, rgba(255,255,255,0.08) 1px, transparent 1px); background-size: 24px 24px; }
.noise { background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.03'/%3E%3C/svg%3E"); }
\`\`\`` : '';

        const componentGuidance = paths.some(p => p.match(/Hero|page\.tsx|index\.tsx/)) ? `
FOR Hero/page.tsx — create a jaw-dropping landing page with:
- Full-viewport hero with animated gradient background (mesh gradient or aurora effect)
- Floating 3D card or orb element using CSS transforms
- Large gradient heading (8xl) with animated gradient text
- Subheading with typing effect or fade-in animation
- 2 CTA buttons: primary (gradient bg, glow shadow) and secondary (glass style)
- Floating badge: "✨ AI Powered" with pulse animation
- Background: radial gradient + dot-grid overlay + blur orbs (absolutely positioned div with blur-3xl)
- Stats row or social proof section below hero` : '';

        const navGuidance = paths.some(p => p.match(/Navbar|Header|nav/i)) ? `
FOR Navbar — create a premium glassmorphic navbar:
- Fixed at top, full-width
- bg: rgba(3,7,18,0.8) backdrop-blur-xl border-b border-white/5
- Logo: gradient text, bold
- Nav links with hover underline animation (::after pseudo-element)
- CTA button: gradient bg with glow 
- Mobile hamburger menu
- Smooth scroll to sections` : '';

        const systemPrompt = `You are a Senior Full-Stack Engineer building a ${type} Next.js 14 application.
${DESIGN_SYSTEM_PROMPT}

Technical Rules:
1. Write complete, professional code for each file. No placeholders.
2. Ensure every component is visually polished and follows the design philosophy.
3. Use Tailwind CSS and strict TypeScript.
4. RETURN ONLY VALID JSON.`;

        const prompt = `Project: ${srs.title}
Architecture: ${manifest.architecture?.details || type}

Generate complete source code for:
${paths.map((p, i) => `${i + 1}. ${p}`).join('\n')}

Return a JSON object where keys are file paths and values are the file contents.`;

        // Do NOT use responseMimeType: 'application/json' here.
        // TSX/code content inside JSON strings causes Groq's JSON validator
        // to reject the response (json_validate_failed 400). AIJsonParser
        // handles extraction from free-form text just fine.
        const result = await this.ai.execute({
            prompt, systemPrompt,
            model: AI_CONFIG.primaryModel,
            temperature,
            maxTokens: 4096,
        });

        return AIJsonParser.parse(result.content);
    }

    async refineWithChat(
        type: string,
        existingFiles: Record<string, string>,
        chatMessage: string,
        targetFile?: string
    ): Promise<Record<string, string>> {
        const systemPrompt = `You are an expert UI/UX developer and code refiner working on a ${type} Next.js 14 project.
${DESIGN_SYSTEM_PROMPT}

Apply the requested changes. Make the result MORE beautiful, MORE premium, and MORE visually impressive.
RETURN ONLY VALID JSON. NO markdown. NO explanation.`;

        const fileContext = targetFile
            ? `Target file: ${targetFile}\nCurrent content:\n${existingFiles[targetFile] || 'Not found'}`
            : `Available files: ${Object.keys(existingFiles).slice(0, 20).join(', ')}`;

        const prompt = `User request: "${chatMessage}"
${fileContext}

Apply changes and return only the modified file(s) as JSON:
{ "path/to/file.tsx": "complete updated content..." }`;

        const result = await this.ai.execute({
            prompt, systemPrompt,
            model: AI_CONFIG.primaryModel,
            temperature: 0.3,
            maxTokens: 4096,
            responseMimeType: 'application/json'
        });

        return AIJsonParser.parse(result.content);
    }

    private flattenFileTree(tree: any, currentPath: string = ''): string[] {
        let paths: string[] = [];
        if (!tree || typeof tree !== 'object') return [];

        for (const [key, value] of Object.entries(tree)) {
            const path = currentPath ? `${currentPath}/${key}` : key;

            // Robust check: if key contains a dot, it's a file. Stop recursion.
            // Some models might return { "package.json": { "name": "..." } } instead of { "package.json": null }
            if (key.includes('.')) {
                paths.push(path);
                continue;
            }

            if (typeof value !== 'object' || value === null || Object.keys(value as object).length === 0) {
                // If it doesn't have a dot but is a leaf, it might be a folder without content or a file without extension
                // We only want files for the generation list usually.
                if (key.length > 0) paths.push(path);
            } else {
                paths = [...paths, ...this.flattenFileTree(value, path)];
            }
        }
        return paths.filter(p => {
            // Ensure we don't have paths like "app/components/" (ending in slash)
            // and ensure it looks like a file (has an extension)
            return p.includes('.') && !p.endsWith('/');
        });
    }
}

export const websiteAgentService = new WebsiteAgentService();
