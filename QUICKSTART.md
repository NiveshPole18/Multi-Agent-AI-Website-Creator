# ⚡ Quick Start (5 Minutes)

The fastest way to get Intuitive running locally.

## TL;DR

```bash
# 1. Install dependencies
pnpm install

# 2. Setup environment
cp .env.example .env.local
# Edit .env.local with your database URL

# 3. Setup database (PostgreSQL)
createdb intuitive_db
pnpm exec prisma migrate deploy

# 4. Pull AI models (optional but recommended)
ollama pull deepseek-coder:6.7b

# 5. Start the app
pnpm dev

# 6. Open in browser
# http://localhost:3000
```

---

## Detailed Steps

### 1️⃣ Prerequisites
```bash
# Check Node.js (v18+)
node --version

# Install pnpm if needed
npm install -g pnpm
```

### 2️⃣ Install & Setup
```bash
# Install packages
pnpm install

# Copy environment template
cp .env.example .env.local
```

### 3️⃣ Configure `.env.local`

**Option A: PostgreSQL (Recommended)**
```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/intuitive_db
DATABASE_TYPE=postgresql
JWT_SECRET=$(openssl rand -hex 32)
OLLAMA_API_URL=http://localhost:11434
DEFAULT_MODEL=deepseek-coder:6.7b
```

**Option B: MongoDB**
```env
DATABASE_URL=mongodb://localhost:27017/intuitive_db
DATABASE_TYPE=mongodb
```

### 4️⃣ Database Setup

**PostgreSQL:**
```bash
# Create database
createdb intuitive_db

# Run migrations
pnpm exec prisma migrate deploy
```

**MongoDB:**
```bash
# Initialize
node scripts/init-mongodb.js
```

### 5️⃣ AI Models (Optional)

```bash
# Install Ollama first: https://ollama.ai

# Pull models
ollama pull deepseek-coder:6.7b      # Primary (14GB)
# OR
ollama pull codellama:13b-instruct   # Alternative (28GB)
```

### 6️⃣ Run

```bash
pnpm dev
```

Open: **http://localhost:3000**

---

## First Use

1. **Register** - Create an account
2. **Create Prompt** - Click "Prompts" → "New"
3. **Test It** - Click "Test" to run the prompt
4. **Create Agent** - Select your prompt and create an agent
5. **Execute** - Run the agent with test input

---

## Common Issues

| Issue | Solution |
|-------|----------|
| "Database connection failed" | Check `DATABASE_URL` in `.env.local` |
| "Ollama not found" | Ensure Ollama is running (`ollama serve`) |
| "Port 3000 in use" | `PORT=3001 pnpm dev` |
| "Modules not found" | `pnpm install --force` |

---

## What's Next?

- 📖 Read `GETTING_STARTED.md` for detailed setup
- 🏗️ Check `ARCHITECTURE.md` for system design
- 📚 See `IMPLEMENTATION_SUMMARY.md` for API endpoints
- 🚀 Deploy to Vercel with `vercel` command

---

## File Structure

```
intuitive/
├── app/                    # Next.js application
│   ├── api/               # API routes
│   ├── dashboard/         # Dashboard pages
│   └── page.tsx           # Landing page
├── lib/
│   ├── services/          # Business logic
│   ├── config.ts          # Configuration
│   ├── db.ts              # Database connection
│   └── types.ts           # TypeScript types
├── prisma/
│   └── schema.prisma      # Database schema
├── scripts/               # Setup scripts
├── .env.example           # Environment template
├── GETTING_STARTED.md     # Detailed guide
└── QUICKSTART.md          # This file
```

---

**Need help?** See `GETTING_STARTED.md` for troubleshooting.

Happy building! 🎉
