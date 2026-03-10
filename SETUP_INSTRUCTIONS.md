# Intuitive - Setup Instructions

## What You Downloaded

You downloaded **ONE ZIP FILE** containing the entire Intuitive AI platform source code. When you extract it, you'll get a complete project folder with all files inside.

## Step 1: Extract the ZIP File

1. **Locate** your downloaded file (usually named `intuitive-*.zip` or `my-project.zip`)
2. **Right-click** on the ZIP file
3. **Select "Extract All"** (Windows) or **double-click** (Mac)
4. A new folder will be created with all project files inside

You should now see a folder containing:
```
intuitive/
├── app/
├── components/
├── lib/
├── public/
├── prisma/
├── scripts/
├── .env.example
├── package.json
├── README.md
├── SETUP_INSTRUCTIONS.md
└── (many more files...)
```

## Step 2: Open Terminal/Command Prompt

1. **Windows**: Press `Win + R`, type `cmd`, hit Enter
2. **Mac**: Press `Cmd + Space`, type `terminal`, hit Enter
3. **Linux**: Open your terminal application

## Step 3: Navigate to Project Folder

In your terminal, go to the extracted folder:

```bash
cd /path/to/intuitive
```

**Examples:**
- **Windows**: `cd C:\Users\YourName\Downloads\intuitive`
- **Mac**: `cd ~/Downloads/intuitive`
- **Linux**: `cd ~/Downloads/intuitive`

## Step 4: Install Node.js (if you don't have it)

Check if you have Node.js installed:

```bash
node --version
npm --version
```

If you see version numbers, skip to Step 5. Otherwise:
- Download from https://nodejs.org (LTS version recommended)
- Install it following the on-screen instructions
- Restart your terminal

## Step 5: Install Dependencies

Run this command to install all required packages:

```bash
npm install
```

OR if you prefer yarn/pnpm:

```bash
yarn install
# or
pnpm install
```

**What's happening:** This downloads and installs all libraries the project needs (~200MB). It may take 2-5 minutes.

## Step 6: Set Up Environment Variables

1. Find the `.env.example` file in your project folder
2. Make a copy and rename it to `.env.local`
3. Open `.env.local` in a text editor
4. Fill in these essentials:

```
# Minimum required to get started:

DATABASE_URL=postgresql://localhost/intuitive
# OR use MongoDB: DATABASE_URL=mongodb://localhost:27017/intuitive

NEXT_PUBLIC_API_URL=http://localhost:3000

JWT_SECRET=your-super-secret-key-change-this

OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=deepseek-coder:6.7b
```

**Don't have a database yet?** Install one:
- **PostgreSQL**: https://www.postgresql.org/download/
- **MongoDB**: https://www.mongodb.com/try/download/community

## Step 7: Set Up Database (Optional but Recommended)

If you want the full platform with database:

**PostgreSQL:**
```bash
# Create database
createdb intuitive

# Run migrations
npm run prisma migrate dev
```

**MongoDB:**
```bash
# Start MongoDB locally or use MongoDB Atlas

# Sync schema
npm run prisma db push
```

## Step 8: Install Ollama (for AI Features - Optional)

If you want to use the AI features:

1. Download Ollama: https://ollama.ai
2. Install and run it
3. In a new terminal, pull a model:

```bash
ollama pull deepseek-coder:6.7b
```

## Step 9: Start the Development Server

In your terminal (in the project folder), run:

```bash
npm run dev
```

You should see:
```
> next dev

   ▲ Next.js 16.1.6
   - Local:        http://localhost:3000
   - Environments: .env.local

✓ Ready in XXXms
```

## Step 10: Open in Browser

1. Open your web browser (Chrome, Firefox, Safari, Edge, etc.)
2. Go to: **http://localhost:3000**
3. You should see the Intuitive landing page!

## Next Steps

### 1. Register an Account
- Click "Get Started" button
- Create a username and password
- You're in!

### 2. Create Your First Prompt
- Go to Dashboard
- Click "New Prompt"
- Write a prompt for the AI
- Test it with different models

### 3. Explore Features
- Create agents
- Chain multiple agents
- Test with sandbox execution
- View analytics

## Troubleshooting

### "npm: command not found"
**Solution:** Node.js isn't installed. Download from https://nodejs.org

### "Port 3000 already in use"
**Solution:** Another app is using port 3000. Run on different port:
```bash
npm run dev -- -p 3001
```

### "Cannot find module"
**Solution:** Dependencies weren't installed. Run:
```bash
npm install
```

### "DATABASE_URL not set"
**Solution:** Create `.env.local` file in project root with proper DATABASE_URL

### "Ollama not connecting"
**Solution:** Make sure Ollama is running. In another terminal:
```bash
ollama serve
```

### "localhost:3000 won't load"
**Solution:** Check that dev server is still running in terminal. If it crashed, restart with `npm run dev`

## File Structure Explained

```
├── app/                    # Next.js pages and API routes
│   ├── page.tsx           # Landing page
│   ├── layout.tsx         # Root layout
│   ├── globals.css        # Global styles
│   ├── api/               # API endpoints (to be added)
│   └── dashboard/         # Dashboard pages (to be added)
│
├── components/            # React components
│   └── ui/               # UI component library (shadcn/ui)
│
├── lib/                   # Utility functions and services
│   ├── utils.ts          # Helper functions
│   └── config.ts         # Configuration (to be added)
│
├── prisma/               # Database configuration
│   └── schema.prisma     # Database models (to be added)
│
├── scripts/              # Setup and utility scripts
│   ├── init-postgres.sql # PostgreSQL setup
│   └── verify-setup.js   # Verify installation
│
├── public/               # Static files (images, icons)
│
├── .env.example          # Environment variable template
├── package.json          # Dependencies
├── tsconfig.json         # TypeScript configuration
├── tailwind.config.ts    # Tailwind CSS configuration
├── next.config.mjs       # Next.js configuration
└── README.md             # Project documentation
```

## Common Commands

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Run production build
npm start

# Run linting
npm run lint

# Prisma commands
npm run prisma migrate dev    # Create migration
npm run prisma studio        # Open database GUI
npm run prisma db push       # Sync schema with database
```

## What to Do Next

1. **Customize branding**
   - Edit `app/page.tsx` to change landing page
   - Edit `app/layout.tsx` to change global metadata

2. **Add database models**
   - Edit `prisma/schema.prisma`
   - Run `npm run prisma migrate dev`

3. **Create API routes**
   - Add files to `app/api/`
   - Each file becomes an API endpoint

4. **Build pages**
   - Add files to `app/`
   - Each file becomes a page

5. **Deploy to production**
   - Use Vercel (easiest for Next.js)
   - Or Docker/self-hosted

## Getting Help

1. **Next.js docs**: https://nextjs.org/docs
2. **React docs**: https://react.dev
3. **Tailwind docs**: https://tailwindcss.com/docs
4. **Prisma docs**: https://prisma.io/docs
5. **Ollama docs**: https://ollama.ai

## You're Ready!

You now have a complete AI agent platform ready to develop. Start by:
1. Making sure `npm run dev` works
2. Visiting http://localhost:3000
3. Exploring the landing page
4. Reading the README.md for more details

Happy building! 🚀
