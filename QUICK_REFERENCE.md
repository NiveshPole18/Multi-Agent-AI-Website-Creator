# Quick Reference Card

## Download to Running in 10 Minutes

```
1. Download ZIP from v0
   └─ Save file to desktop

2. Extract ZIP
   └─ Double-click to extract (creates "my-project" folder)

3. Open Terminal/CMD
   └─ cd my-project

4. Install Dependencies
   └─ pnpm install

5. Copy Environment
   └─ cp .env.example .env.local

6. Start Server
   └─ pnpm dev

7. Open Browser
   └─ http://localhost:3000

8. Register Account
   └─ Click "Get Started"
```

---

## What Each File Does

| File | Purpose |
|------|---------|
| `README.md` | Project overview and features |
| `DOWNLOAD_SETUP.md` | Step-by-step download & setup |
| `QUICKSTART.md` | 5-minute quick start |
| `GETTING_STARTED.md` | Detailed setup guide |
| `ARCHITECTURE.md` | System design & tech stack |
| `package.json` | Dependencies list |
| `.env.example` | Environment template |
| `.gitignore` | Files to ignore in git |

---

## Common Commands

```bash
# Start development server
pnpm dev

# Build for production
pnpm build

# Run production build
pnpm start

# Install new dependencies
pnpm add package-name

# Setup database
psql -U postgres -f scripts/init-postgres.sql

# Run MongoDB setup
node scripts/init-mongodb.js

# Start Ollama AI
ollama serve

# Pull AI model
ollama pull deepseek-coder
```

---

## File Structure Overview

```
my-project/
├── app/
│   ├── api/          ← API endpoints
│   ├── auth/         ← Login/register pages
│   ├── dashboard/    ← Dashboard page
│   └── page.tsx      ← Home page
├── lib/
│   ├── services/     ← Business logic
│   ├── db.ts         ← Database setup
│   └── types.ts      ← TypeScript types
├── components/       ← React components
├── prisma/          ← Database schema
├── scripts/         ← Setup scripts
├── package.json     ← Dependencies
└── .env.local       ← Your settings (create this)
```

---

## Environment Variables to Set

Create `.env.local` with these values:

```env
# Pick one database
DATABASE_URL=postgresql://...  # OR mongodb://...

# AI Model API
OLLAMA_API_URL=http://localhost:11434

# Security
JWT_SECRET=your-random-string-here

# Development
NODE_ENV=development
NEXT_PUBLIC_API_URL=http://localhost:3000
```

---

## Key Features

| Feature | Access | Purpose |
|---------|--------|---------|
| Prompts | `/prompts` | Create AI prompts |
| Agents | `/agents` | Build multi-agent workflows |
| Dashboard | `/dashboard` | View analytics |
| Profile | `/profile` | User settings |
| API Keys | `/api-keys` | Programmatic access |

---

## Troubleshooting Quick Fixes

| Problem | Solution |
|---------|----------|
| `pnpm: command not found` | `npm install -g pnpm` |
| Port 3000 in use | `pnpm dev -- -p 3001` |
| DB connection error | Check `.env.local` URL |
| Ollama not responding | Make sure `ollama serve` is running |
| Missing node_modules | `pnpm install` |

---

## First Time Setup Checklist

- [ ] Extracted ZIP file
- [ ] Ran `pnpm install`
- [ ] Created `.env.local`
- [ ] Set DATABASE_URL
- [ ] Set OLLAMA_API_URL
- [ ] Set JWT_SECRET
- [ ] Database initialized
- [ ] Ollama running (`ollama serve`)
- [ ] Started dev server (`pnpm dev`)
- [ ] Visited http://localhost:3000
- [ ] Created account
- [ ] Ready to build!

---

## Need More Help?

1. **Quick answers** → QUICKSTART.md
2. **Detailed setup** → GETTING_STARTED.md
3. **System design** → ARCHITECTURE.md
4. **API details** → Check `/app/api/` files
5. **Configuration** → DOWNLOAD_SETUP.md

---

## Once You're Running

**Home Page:**
- See platform features
- Click "Get Started" to register

**Dashboard:**
- View statistics
- Navigate to features
- Check recent activity

**Prompts Section:**
- Create new prompts
- Version and test
- Execute and monitor

**Agents Section:**
- Build agents from prompts
- Chain multiple agents
- Execute workflows

Happy building! 🚀
