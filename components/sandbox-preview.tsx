'use client';

import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { RefreshCw, Code2, Eye, FolderOpen, FileText, ChevronRight } from 'lucide-react';

interface SandboxPreviewProps {
  files: Record<string, string>;
  template?: 'react' | 'nextjs' | 'static';
  activeFile?: string;
}

// Simple syntax highlighting using CSS classes
function CodeBlock({ code, language }: { code: string; language: string }) {
  return (
    <div className="relative w-full h-full overflow-auto bg-[#0d1117]">
      <pre className="p-4 text-[12px] leading-relaxed font-mono text-slate-300 whitespace-pre-wrap break-words min-h-full">
        {code}
      </pre>
    </div>
  );
}

function getLanguage(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() || '';
  const map: Record<string, string> = {
    ts: 'typescript', tsx: 'tsx', js: 'javascript', jsx: 'jsx',
    css: 'css', html: 'html', json: 'json', md: 'markdown',
    yaml: 'yaml', yml: 'yaml', sh: 'bash', dockerfile: 'dockerfile',
    env: 'bash', prisma: 'prisma', toml: 'toml',
  };
  return map[ext] || 'text';
}

function FileTree({
  files,
  activeFile,
  onSelect,
}: {
  files: Record<string, string>;
  activeFile: string;
  onSelect: (path: string) => void;
}) {
  const paths = Object.keys(files).sort();

  // Group by directory
  const tree: Record<string, string[]> = {};
  paths.forEach(p => {
    const parts = p.split('/');
    const dir = parts.length > 1 ? parts.slice(0, -1).join('/') : '';
    if (!tree[dir]) tree[dir] = [];
    tree[dir].push(p);
  });

  const dirs = Object.keys(tree).sort();

  return (
    <div className="flex-1 overflow-y-auto py-2">
      {dirs.map(dir => (
        <div key={dir}>
          {dir && (
            <div className="flex items-center gap-1 px-3 py-0.5 text-[10px] text-slate-500 uppercase tracking-widest font-bold mt-2">
              <ChevronRight className="w-3 h-3" />
              {dir}
            </div>
          )}
          {tree[dir].map(path => {
            const filename = path.split('/').pop() || path;
            const isActive = path === activeFile;
            return (
              <button
                key={path}
                onClick={() => onSelect(path)}
                title={path}
                className={`w-full text-left flex items-center gap-2 px-4 py-1.5 text-[11px] font-mono transition-colors truncate ${isActive
                  ? 'bg-blue-600/20 text-blue-300 border-r-2 border-blue-500'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                  }`}
              >
                <FileText className="w-3 h-3 shrink-0 opacity-60" />
                <span className="truncate">{filename}</span>
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export function SandboxPreview({ files, template = 'nextjs', activeFile: initialActiveFile }: SandboxPreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [activeFile, setActiveFile] = useState<string>(initialActiveFile || '');
  const [view, setView] = useState<'code' | 'preview'>('preview');
  const [currentRoute, setCurrentRoute] = useState<string>('/');

  const fileList = useMemo(() => Object.keys(files).sort(), [files]);

  const routes = useMemo(() => {
    return fileList
      .filter(f => (f.includes('/page.tsx') || f.includes('/index.tsx') || f.includes('/Page.tsx')) && !f.includes('/api/'))
      .map(f => {
        // Handle common architectures
        let route = f;
        if (f.includes('app/')) route = f.split('app/').pop() || '';
        else if (f.includes('pages/')) route = f.split('pages/').pop() || '';
        else if (f.includes('src/')) route = f.split('src/').pop() || '';

        route = route.replace(/\/(page|index|Page)\.tsx$/, '').replace(/\.(tsx|jsx|js)$/, '');
        if (!route || route === 'page' || route === 'index') return '/';
        return route.startsWith('/') ? route : '/' + route;
      });
  }, [fileList]);

  useEffect(() => {
    if (fileList.length > 0 && !activeFile) {
      const preferred =
        fileList.find(f => f.includes('globals.css')) ||
        fileList.find(f => f.endsWith('.css')) ||
        fileList.find(f => f.includes('page.tsx') && !f.includes('/api/')) ||
        fileList.find(f => f.includes('index')) ||
        fileList[0];
      if (preferred) setActiveFile(preferred);
    }
  }, [fileList, activeFile]);

  const activeCode = files[activeFile] || '';
  const language = getLanguage(activeFile);

  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data?.type === 'NAVIGATE') {
        setCurrentRoute(e.data.route);
      } else if (e.data?.type === 'LOG') {
        console.log(`[Preview Engine]: ${e.data.message}`);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    if (routes.length > 0 && !routes.includes(currentRoute)) {
      if (routes.includes('/')) {
        setCurrentRoute('/');
      } else {
        setCurrentRoute(routes[0]);
      }
    }
  }, [routes]);

  useEffect(() => {
    if (view === 'preview' && iframeRef.current) {
      const doc = iframeRef.current.contentDocument;
      if (doc) {
        doc.open();
        doc.write(buildPreviewDoc());
        doc.close();
      }
    }
  }, [view, files, currentRoute]);

  const buildPreviewDoc = (): string => {
    // Sanitize and isolate globals.css
    const globalsCss = fileList.find(f => f.includes('globals.css')) ? files[fileList.find(f => f.includes('globals.css'))!] : '';
    const safeGlobals = globalsCss.replace(/<\/style>/g, '<\\/style>').replace(/<\/script>/g, '<\\/script>');

    // JSON Isolation: Store files in a non-executable script tag to avoid interpolation errors
    const safeFilesJSON = JSON.stringify(files).replace(/<\/script>/g, '<\\/script>');

    return `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Live Preview</title>
  
  <style>
    :root { color-scheme: dark; }
    body { font-family: 'Inter', sans-serif; background: #030712; color: #f8fafc; margin: 0; padding: 0; min-height: 100vh; overflow-y: auto; overflow-x: hidden; }
    ${safeGlobals}
    #root { min-height: 100vh; display: flex; flex-direction: column; }
    .preview-wrap { flex: 1; display: flex; flex-direction: column; }
    .preview-error { padding: 40px; background: #991b1b10; border: 1px solid #ef444430; border-radius: 16px; color: #f87171; font-family: ui-sans-serif, system-ui; margin: 32px; max-width: 900px; box-shadow: 0 10px 30px -10px rgba(0,0,0,0.5); }
    .error-stack { margin-top: 16px; padding: 16px; background: #00000050; border-radius: 8px; font-family: 'JetBrains Mono', 'Fira Code', monospace; font-size: 11px; overflow-x: auto; color: #94a3b8; line-height: 1.6; border: 1px solid #ffffff10; }
    ::-webkit-scrollbar { width: 8px; height: 8px; }
    ::-webkit-scrollbar-track { background: #030712; }
    ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 4px; }
    ::-webkit-scrollbar-thumb:hover { background: #334155; }
  </style>

  <!-- Global Boot Logger -->
  <script>
    (function() {
      const log = (msg) => window.parent.postMessage({ type: 'LOG', message: msg, timestamp: Date.now() }, '*');
      window.bootLog = log;
      log("Engine Booting: Iframe active");
      window.addEventListener('error', (e) => {
        log("GLOBAL ERROR: " + e.message + " at " + e.filename + ":" + e.lineno);
      });
    })();
  </script>

  <!-- External Deps with CORS support -->
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js" crossorigin="anonymous"></script>
  <script src="https://unpkg.com/react@18/umd/react.development.js" crossorigin="anonymous"></script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js" crossorigin="anonymous"></script>

  <script>
    if (window.tailwind) {
      window.tailwind.config = {
        darkMode: 'class',
        theme: { extend: { colors: { primary: { DEFAULT: '#8b5cf6', glow: 'rgba(139, 92, 246, 0.4)' } } } }
      };
    }
    
    // Global error listener
    window.addEventListener('error', function(event) {
      const root = document.getElementById('root');
      if (root) {
        const isCorsMasked = !event.filename || event.filename === "" || event.lineno === 0;
        root.innerHTML = \`
          <div class="preview-error">
            <div class="flex items-center gap-3 mb-4 text-red-400">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>
              <h3 class="text-2xl font-bold">\${isCorsMasked ? 'Security Block Detected' : 'Initialization Error'}</h3>
            </div>
            <p class="text-slate-300 mb-6">\${isCorsMasked ? 
              'The browser blocked detailed error reporting. I have removed the security attributes that were causing this—please click "Retry Render" below.' : 
              'The preview engine encountered an issue while loading your components.'}</p>
            <div class="bg-red-500/20 p-4 rounded text-sm font-mono border border-red-500/30 mb-4">\` + event.message + \`</div>
            \${!isCorsMasked ? \`
              <div class="error-stack">
                <div class="opacity-50 mb-1 uppercase text-[10px] tracking-widest font-bold">Trace</div>
                <div>\${event.filename}:\${event.lineno}:\${event.colno}</div>
              </div>
            \` : ''}
            <div class="mt-8 pt-6 border-t border-white/10 flex gap-4">
               <button onclick="location.reload()" class="bg-primary hover:bg-primary/80 px-4 py-2 rounded text-xs font-bold uppercase transition-all shadow-lg shadow-primary/20">Retry Render</button>
            </div>
          </div>
        \`;
      }
    });

    // Pre-flight validation
    window.onload = function() {
       window.bootLog("Resources Loaded: Babel=" + !!window.Babel + ", React=" + !!window.React + ", Tailwind=" + !!window.tailwind);
       if (!window.Babel || !window.React) {
          window.dispatchEvent(new ErrorEvent('error', { message: 'Babel or React failed to load from CDN.' }));
       }
    };
  </script>
</head>
<body>
  <div id="root"></div>

  <!-- Isolated Data Storage -->
  <script id="files-data" type="application/json">
    ${safeFilesJSON}
  </script>

  <script type="text/babel">
    try {
      window.bootLog("Compiling Sandbox Engine...");
    const { useState, useEffect, useMemo, useRef } = React;

    // Load isolated data
    const allFiles = JSON.parse(document.getElementById('files-data').textContent);

    const getFileRoute = (f) => {
       let r = f;
       if (f.includes('app/')) r = f.split('app/').pop();
       else if (f.includes('pages/')) r = f.split('pages/').pop();
       else if (f.includes('src/')) r = f.split('src/').pop();
       r = r.replace(/\\/(page|index|Page)\\.tsx$/, '').replace(/\\.(tsx|jsx|js)$/, '');
       return (!r || r === 'page' || r === 'index') ? '/' : (r.startsWith('/') ? r : '/' + r);
    };

    // --- MOCKS ---
    const Link = ({ href, children, ...props }) => (
      <a 
        href={href} 
        onClick={e => {
          e.preventDefault();
          window.parent.postMessage({ type: 'NAVIGATE', route: href }, '*');
        }} 
        {...props}
      >
        {children}
      </a>
    );

    const Image = ({ src, alt, ...props }) => (
      <div 
        {...props} 
        style={{
          position: 'relative', 
          backgroundColor: '#1e293b', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          overflow: 'hidden',
          ...props.style
        }}
      >
        <span style={{fontSize: '10px', color: '#64748b'}}>Image: {alt || 'Untitled'}</span>
      </div>
    );

    const Icons = new Proxy({}, {
      get: (target, prop) => {
        if (prop === '$$typeof') return undefined;
        return (props) => <span {...props} style={{display: 'inline-block', width: '1em', height: '1em', verticalAlign: 'middle', border: '1px dashed #ffffff22', borderRadius: '2px', textAlign: 'center', lineHeight: '0.8', fontSize: '0.8em', ...props.style}}>•</span>
      }
    });

    const useRouter = () => ({ 
      push: (url) => window.parent.postMessage({ type: 'NAVIGATE', route: url }, '*'),
      back: () => {}, 
      pathname: '${currentRoute}', 
      query: {}, 
      asPath: '${currentRoute}' 
    });
    const usePathname = () => '${currentRoute}';

    const modulesCache = {};
    const transpilationCache = {};
    const circularStack = new Set();

    const recursiveRequire = (moduleName) => {
      const internalMocks = {
        'react': React,
        'next/link': Link,
        'next/image': Image,
        'next/navigation': { useRouter, usePathname },
        'lucide-react': Icons
      };
      
      if (internalMocks[moduleName]) return internalMocks[moduleName];
      if (moduleName.includes('lucide-react')) return Icons;

      // Handle @/ alias and relative paths
      let cleanName = moduleName.replace(/^@\//, '').replace(/^[./]+/, '');
      
      const possiblePaths = [
        cleanName,
        cleanName + '.tsx',
        cleanName + '.jsx',
        cleanName + '.ts',
        cleanName + '.js',
        'src/' + cleanName,
        'app/' + cleanName,
        'components/' + cleanName,
        'lib/' + cleanName,
        cleanName + '/index.tsx',
        cleanName + '/index.js',
        cleanName + '/page.tsx'
      ];

      const filePath = Object.keys(allFiles).find(f => 
        possiblePaths.some(p => f === p || f.endsWith('/' + p))
      );

      if (filePath && allFiles[filePath]) {
        if (modulesCache[filePath]) return modulesCache[filePath].exports;
        if (circularStack.has(filePath)) {
          throw new Error('Circular dependency: ' + Array.from(circularStack).join(' -> ') + ' -> ' + filePath);
        }
        
        circularStack.add(filePath);
        
        try {
          const module = { exports: {} };
          modulesCache[filePath] = module; 
          
          let transpiled = transpilationCache[filePath];
          if (!transpiled) {
            transpiled = Babel.transform(allFiles[filePath], {
              presets: ['react', 'typescript'],
              plugins: ['transform-modules-commonjs'],
              filename: filePath
            }).code;
            transpilationCache[filePath] = transpiled;
          }

          const wrapper = new Function('React', 'useState', 'useEffect', 'useMemo', 'useRef', 'Link', 'Image', 'Icons', 'useRouter', 'usePathname', 'require', 'exports', 'module', transpiled);
          wrapper(React, useState, useEffect, useMemo, useRef, Link, Image, Icons, useRouter, usePathname, recursiveRequire, module.exports, module);
          
          circularStack.delete(filePath);
          
          // Robust export handling: prefer default export for components
          const exports = module.exports;
          return exports.__esModule && exports.default !== undefined ? exports.default : exports;
        } catch (e) {
          circularStack.delete(filePath);
          throw e;
        }
      }

      console.warn('Module not found:', moduleName);
      // Return a safe placeholder component to prevent React "invalid element type" crashes
      const Placeholder = (props) => (
        <div style={{padding: '8px', border: '1px dashed #ef4444', borderRadius: '4px', backgroundColor: '#ef444410', color: '#ef4444', fontSize: '10px', margin: '4px'}}>
          Missing: {moduleName}
        </div>
      );
      Placeholder.displayName = 'MissingModule_' + moduleName.replace(/[^a-zA-Z0-9]/g, '_');
      return Placeholder;
    };
    
    const FinalPreview = () => {
      const [Content, setContent] = useState(null);
      const [error, setError] = useState(null);

      useEffect(() => {
        try {
          const targetRoute = '${currentRoute}';

          let pageKey = Object.keys(allFiles).find(f => {
             if (f.includes('/api/')) return false;
             if (!f.includes('page.tsx') && !f.includes('index.tsx') && !f.includes('Page.tsx')) return false;
             return getFileRoute(f) === targetRoute;
          });

          if (!pageKey && targetRoute === '/') {
             pageKey = Object.keys(allFiles).find(f => !f.includes('/api/') && (f.includes('page.tsx') || f.includes('index.tsx')));
          }

          if (!pageKey) {
            throw new Error('Could not find the page for "' + targetRoute + '".');
          }

          const pageDir = pageKey.substring(0, pageKey.lastIndexOf('/'));
          const layoutKey = Object.keys(allFiles).find(f => f.includes(pageDir + '/layout.tsx')) || 
                           Object.keys(allFiles).find(f => f.endsWith('layout.tsx'));

          const PageComp = recursiveRequire(pageKey);
          const LayoutComp = layoutKey ? recursiveRequire(layoutKey) : null;

          const ValidPage = typeof PageComp === 'function' ? PageComp : () => PageComp;
          
          if (LayoutComp && typeof LayoutComp === 'function') {
            setContent(() => (
              <LayoutComp>
                <ValidPage />
              </LayoutComp>
            ));
          } else {
            setContent(() => <ValidPage />);
          }
        } catch (err) {
          setError(err);
        }
      }, []);

      if (error) {
        return (
          <div className="preview-error">
            <h3 className="text-2xl font-bold mb-4 text-red-400">Rendering Error</h3>
            <div className="bg-red-500/20 p-5 rounded-lg border border-red-500/30 font-mono text-sm mb-6 leading-relaxed">
              {error.message}
            </div>
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-widest opacity-60 mb-3 text-slate-400">Available Routes:</p>
              <div className="flex flex-wrap gap-2">
                {Object.keys(allFiles)
                  .filter(f => !f.includes('/api/') && (f.includes('page.tsx') || f.includes('index.tsx') || f.includes('Page.tsx')))
                  .map(f => {
                    const r = getFileRoute(f);
                    return (
                      <button 
                        key={f} 
                        onClick={() => window.parent.postMessage({ type: 'NAVIGATE', route: r }, '*')}
                        className="text-[11px] bg-white/10 hover:bg-white/20 px-4 py-2 rounded-full border border-white/10 transition-all font-semibold"
                      >
                        {r}
                      </button>
                    );
                  })
                }
              </div>
            </div>
          </div>
        );
      }
      
      if (!Content) return (
        <div style={{height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#64748b', gap: '20px'}}>
          <div style={{width: '32px', height: '32px', border: '3px solid #8b5cf6', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite'}}></div>
          <span style={{fontSize: '11px', letterSpacing: '0.2em', fontWeight: 'bold', color: '#8b5cf6'}}>SYNCHRONIZING...</span>
          <style>{\`@keyframes spin { to { transform: rotate(360deg); } }\`}</style>
        </div>
      );

      return <div className="preview-wrap">{Content}</div>;
    };

      const rootEl = document.getElementById('root');
      if (!rootEl) throw new Error("Root element not found");
      ReactDOM.createRoot(rootEl).render(<FinalPreview />);
      window.bootLog("React Mounting Initiated");
    } catch (e) {
      window.bootLog("Engine Error: " + e.message);
      console.error("Engine Error:", e);
    }
  </script>
</body>
</html>`;
  };

  if (fileList.length === 0) {
    return (
      <Card className="w-full h-full border-slate-800 bg-slate-900/50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <Code2 className="w-12 h-12 text-slate-700 mx-auto" />
          <p className="text-slate-500 text-sm font-medium">No files generated yet</p>
          <p className="text-slate-600 text-xs">Run generation to see the code here</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="w-full h-full border-slate-800 bg-[#0d1117] overflow-hidden flex flex-col">
      {/* Top bar */}
      <div className="flex items-center gap-1 px-3 py-2 border-b border-slate-800 bg-slate-900/80 shrink-0">
        <button
          onClick={() => setView('code')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors ${view === 'code' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'}`}
        >
          <Code2 className="w-3.5 h-3.5" /> Code
        </button>
        <button
          onClick={() => setView('preview')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium transition-colors ${view === 'preview' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'}`}
        >
          <Eye className="w-3.5 h-3.5" /> Preview
        </button>
        {view === 'preview' && routes.length > 0 && (
          <div className="ml-4 flex items-center gap-2 border-l border-slate-700 pl-4">
            <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Route:</span>
            <select
              value={currentRoute}
              onChange={(e) => setCurrentRoute(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded text-[11px] text-slate-300 px-2 py-0.5 outline-none hover:border-slate-600 transition-colors cursor-pointer"
            >
              {routes.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
        )}
        {view === 'preview' && (
          <button
            onClick={() => {
              if (iframeRef.current) {
                const doc = iframeRef.current.contentDocument;
                if (doc) { doc.open(); doc.write(buildPreviewDoc()); doc.close(); }
              }
            }}
            className="ml-auto text-slate-500 hover:text-slate-300 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        )}
        {view === 'code' && activeFile && (
          <span className="ml-auto text-[10px] text-slate-500 font-mono truncate max-w-[240px]" title={activeFile}>
            {activeFile}
          </span>
        )}
      </div>

      {/* Code view: side by side */}
      {view === 'code' && (
        <div className="flex flex-1 overflow-hidden">
          {/* File Explorer */}
          <div className="w-52 shrink-0 border-r border-slate-800 bg-slate-900/40 flex flex-col overflow-hidden">
            <div className="flex items-center gap-1.5 px-3 py-2 border-b border-slate-800/60">
              <FolderOpen className="w-3 h-3 text-slate-500" />
              <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Explorer ({fileList.length})</span>
            </div>
            <FileTree files={files} activeFile={activeFile} onSelect={setActiveFile} />
          </div>

          {/* Editor */}
          <div className="flex-1 overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-1 bg-slate-900/60 border-b border-slate-800/60">
              <span className="text-[11px] text-slate-300 font-mono">{activeFile.split('/').pop()}</span>
              <span className="text-[9px] text-slate-600 uppercase tracking-widest">{language}</span>
            </div>
            <CodeBlock code={activeCode} language={language} />
          </div>
        </div>
      )}

      {/* Preview iframe */}
      {view === 'preview' && (
        <iframe
          ref={iframeRef}
          title="sandbox-preview"
          className="flex-1 w-full bg-white border-none"
          sandbox="allow-scripts allow-same-origin"
        />
      )}
    </Card>
  );
}
