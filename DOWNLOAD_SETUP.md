# Download & Setup Instructions

## Understanding the Download Process

When you click **"Download ZIP"** in v0, you're downloading **ONE compressed file** that contains the entire project.

### What You'll Get

1. **Single ZIP file**: `my-project.zip` (or similar name)
2. **After extracting**, you'll have a folder with 100+ files:
   - Source code files (TypeScript, React components)
   - Configuration files
   - Database setup scripts
   - Documentation files
   - Package dependencies list (package.json)

---

## Step-by-Step Setup After Download

### 1. Download the Project

- Click the **three dots (⋮)** in the top right of v0
- Select **"Download ZIP"**
- Save the file to your computer

### 2. Extract the ZIP File

**On Windows:**
- Right-click the ZIP file
- Select "Extract All..."
- Choose where to extract

**On Mac/Linux:**
- Double-click the ZIP file (Mac), OR
- Run: `unzip my-project.zip` (Linux/Mac Terminal)

### 3. Open in Code Editor

```bash
# Navigate to the extracted folder
cd my-project

# Open in VS Code (if you have it installed)
code .
```

### 4. Install Dependencies

```bash
# Install all required packages
pnpm install

# If you don't have pnpm, install it first:
# npm install -g pnpm
```

### 5. Set Up Environment Variables

Create a `.env.local` file in the project root:

```bash
# Copy the example
cp .env.example .env.local
```

Then edit `.env.local` and fill in your settings:

```env
# Database (choose PostgreSQL or MongoDB)
DATABASE_URL="postgresql://user:password@localhost:5432/intuitive"
# OR for MongoDB:
# DATABASE_URL="mongodb://localhost:27017/intuitive"

# Ollama AI
OLLAMA_API_URL="http://localhost:11434"
OLLAMA_MODEL="deepseek-coder"

# JWT Secret (generate a random string)
JWT_SECRET="your-secret-key-here"

# Other settings
NODE_ENV="development"
NEXT_PUBLIC_API_URL="http://localhost:3000"
```

### 6. Set Up Your Database

**Option A: PostgreSQL**

```bash
# Install PostgreSQL locally, then:
psql -U postgres -f scripts/init-postgres.sql
```

**Option B: MongoDB**

```bash
# Make sure MongoDB is running, then:
node scripts/init-mongodb.js
```

### 7. Install and Run Ollama (for AI features)

```bash
# Download from: https://ollama.ai
# Then start Ollama:
ollama serve

# In another terminal, pull a model:
ollama pull deepseek-coder
```

### 8. Run the Development Server

```bash
pnpm dev
```

Visit **http://localhost:3000** in your browser

### 9. Create Your First Account

1. Click **"Get Started"** on the home page
2. Register with email and password
3. Start creating prompts and agents!

---

## Troubleshooting

### "Command not found: pnpm"

Install pnpm globally:
```bash
npm install -g pnpm
```

### "Database connection error"

- Check your `DATABASE_URL` in `.env.local`
- Make sure PostgreSQL/MongoDB is running
- Run the initialization script: `psql -U postgres -f scripts/init-postgres.sql`

### "Can't connect to Ollama"

- Make sure Ollama is running: `ollama serve`
- Check `OLLAMA_API_URL` is correct (usually `http://localhost:11434`)
- Verify model is installed: `ollama list`

### "Port 3000 already in use"

```bash
# Use a different port:
pnpm dev -- -p 3001
```

### "Missing dependencies"

```bash
# Reinstall all dependencies
rm -rf node_modules
pnpm install
```

---

## Project Structure

After extraction, your folder will look like:

```
my-project/
├── app/
│   ├── api/              # API routes
│   ├── dashboard/        # Dashboard pages
│   ├── auth/            # Auth pages
│   ├── layout.tsx       # Root layout
│   ├── page.tsx         # Home page
│   └── globals.css      # Global styles
├── lib/
│   ├── services/        # Business logic
│   ├── db.ts           # Database client
│   ├── types.ts        # TypeScript types
│   └── middleware.ts   # Auth middleware
├── components/          # React components
├── prisma/             # Database schema
├── scripts/            # Setup scripts
├── .env.example        # Environment template
├── package.json        # Dependencies
├── QUICKSTART.md       # Quick setup guide
├── GETTING_STARTED.md  # Detailed guide
└── README.md           # Project info
```

---

## Next Steps

1. **Read QUICKSTART.md** for a 5-minute setup overview
2. **Read GETTING_STARTED.md** for detailed information
3. **Check out ARCHITECTURE.md** to understand the system design
4. **Explore the dashboard** after login to see available features

---

## Getting Help

- Check the troubleshooting section above
- Review error messages carefully
- Refer to the documentation files included in the project
- The API endpoints are documented in `/api` route files

Enjoy building with Intuitive!
