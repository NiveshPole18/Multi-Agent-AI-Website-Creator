# Getting Started with Intuitive

A complete guide to setting up and running the Intuitive AI Agent Orchestration Platform.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v18.17+ recommended) - [Download](https://nodejs.org/)
- **pnpm** (v8+) - Package manager
  ```bash
  npm install -g pnpm
  ```
- **PostgreSQL** (v14+) OR **MongoDB** (v5.0+)
  - Choose one for your database (or both for different environments)
  - PostgreSQL: [Download](https://www.postgresql.org/download/)
  - MongoDB: [Download](https://www.mongodb.com/try/download/community)
- **Ollama** (for local AI models) - [Download](https://ollama.ai)
  - Or use a remote Ollama server

---

## Step 1: Installation

### Clone/Extract the Project
```bash
cd intuitive-platform
```

### Install Dependencies
```bash
pnpm install
```

This installs all required packages including Next.js, Prisma, authentication libraries, and AI integration tools.

---

## Step 2: Configure Environment Variables

### Copy the Example File
```bash
cp .env.example .env.local
```

### Edit `.env.local`

Choose your database setup and fill in the required variables:

#### **Option A: PostgreSQL Setup**
```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/intuitive_db
DATABASE_TYPE=postgresql

# AI Configuration
OLLAMA_API_URL=http://localhost:11434
DEFAULT_MODEL=deepseek-coder:6.7b
ENABLE_CODELLAMA=true

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
JWT_REFRESH_SECRET=your-super-secret-refresh-key-min-32-chars
JWT_EXPIRY=3600
JWT_REFRESH_EXPIRY=604800

# API Configuration
API_PORT=3000
NODE_ENV=development
LOG_LEVEL=info

# Redis (optional, for caching/sessions)
REDIS_URL=redis://localhost:6379

# Features
ENABLE_SANDBOX=true
ENABLE_MULTI_AGENT=true
SANDBOX_TIMEOUT=30000
```

#### **Option B: MongoDB Setup**
```env
# Database
DATABASE_URL=mongodb://localhost:27017/intuitive_db
DATABASE_TYPE=mongodb

# Rest of config same as PostgreSQL
```

#### **Option C: Remote Ollama**
```env
OLLAMA_API_URL=http://your-remote-server:11434
DEFAULT_MODEL=deepseek-coder:6.7b
```

---

## Step 3: Set Up Your Database

### For PostgreSQL:

#### Create the Database
```bash
createdb intuitive_db
```

#### Run Migrations
```bash
pnpm exec prisma migrate deploy
```

#### Seed Initial Data (optional)
```bash
pnpm exec prisma db seed
```

### For MongoDB:

#### Initialize Collections
```bash
node scripts/init-mongodb.js
```

#### Verify Connection
```bash
# MongoDB should be running on localhost:27017
# Or update MONGODB_URI in .env.local
```

---

## Step 4: Set Up Ollama Models

Ollama provides local, open-source AI models. This is optional but recommended for development.

### Install Ollama
1. Download from [ollama.ai](https://ollama.ai)
2. Run the installer

### Pull Models
Open a terminal and run:

```bash
# Primary Model (Recommended - ~14GB)
ollama pull deepseek-coder:6.7b

# Alternative Model (More capable - ~28GB)
ollama pull codellama:13b-instruct

# Lightweight Model (If low on resources - ~4GB)
ollama pull phi
```

### Verify Ollama is Running
```bash
# Ollama should listen on http://localhost:11434
curl http://localhost:11434/api/tags
```

---

## Step 5: Run the Development Server

### Start the Application
```bash
pnpm dev
```

### Expected Output
```
▲ Next.js 16.0.0
- Local:        http://localhost:3000
- Environments: .env.local

✓ Ready in 2.3s
```

### Access the Platform
Open your browser and navigate to:
```
http://localhost:3000
```

---

## Step 6: Create Your First Account

### Register
1. Click **"Get Started"** on the landing page
2. Fill in your email and password
3. Click **"Create Account"**

### Login
1. Enter your credentials
2. You'll be redirected to the dashboard

### Verify Setup
Check the dashboard for:
- ✓ Health status shows green
- ✓ Model availability shows available models
- ✓ Database connection status shows connected

---

## Step 7: Create Your First Prompt

### Navigate to Prompts
1. Click **"Prompts"** in the sidebar
2. Click **"New Prompt"**

### Create a Simple Test Prompt
```
Title: Hello World
Description: Test your first prompt

Prompt Content:
You are a helpful assistant.
User asks: {user_input}
Please respond helpfully.

Model: deepseek-coder:6.7b
Temperature: 0.7
Max Tokens: 1000
```

### Test the Prompt
1. Click **"Test"**
2. Enter a test query: "Say hello"
3. You should see the AI response

---

## Step 8: Create Your First Agent

### Navigate to Agents
1. Click **"Agents"** in the sidebar
2. Click **"Create Agent"**

### Configure an Agent
```
Name: My First Agent
Description: A test agent

Select Prompt:
- Choose the prompt you just created

Agent Settings:
- Retry attempts: 3
- Timeout: 30s
- Enable logging: Yes

Save and Deploy
```

### Run the Agent
1. Click the agent from the list
2. Click **"Execute"**
3. Enter test input
4. Monitor execution in real-time

---

## Troubleshooting

### Issue: "Cannot connect to database"
```bash
# Verify database is running
# PostgreSQL:
psql -h localhost -U postgres -d intuitive_db

# MongoDB:
mongo localhost:27017/intuitive_db

# Check DATABASE_URL in .env.local
```

### Issue: "Ollama connection failed"
```bash
# Verify Ollama is running
curl http://localhost:11434/api/tags

# If not running:
# macOS: brew services start ollama
# Linux: systemctl start ollama
# Windows: Run Ollama.exe
```

### Issue: "npm modules not installed"
```bash
# Clear cache and reinstall
pnpm install --force
```

### Issue: "Port 3000 already in use"
```bash
# Use a different port
PORT=3001 pnpm dev

# Or kill the process using port 3000
# macOS/Linux: lsof -ti:3000 | xargs kill -9
# Windows: netstat -ano | findstr :3000
```

### Issue: "JWT_SECRET not set"
```bash
# Generate a secure secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Copy output to JWT_SECRET in .env.local
```

---

## Common Tasks

### Add a New AI Model
Edit `.env.local`:
```env
DEFAULT_MODEL=your-model:size
# Then restart: pnpm dev
```

### Switch Databases
Change `DATABASE_TYPE` in `.env.local` and update `DATABASE_URL`

### Enable/Disable Sandbox
```env
ENABLE_SANDBOX=true  # or false
```

### View Logs
```bash
# Watch logs in real-time
tail -f logs/app.log

# Check error logs
tail -f logs/error.log
```

### Run Tests
```bash
pnpm test
```

### Build for Production
```bash
pnpm build
pnpm start
```

---

## Production Deployment

### Before Deploying

1. **Set NODE_ENV to production**
   ```env
   NODE_ENV=production
   ```

2. **Use secure JWT secrets**
   ```bash
   # Generate new secrets
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. **Set up database backups**
   ```bash
   # PostgreSQL
   pg_dump intuitive_db > backup.sql
   ```

4. **Configure Ollama for production**
   - Use a dedicated Ollama server
   - Set up load balancing
   - Monitor resource usage

### Deploy to Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy
vercel
```

### Deploy to Docker

```dockerfile
# Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm build
EXPOSE 3000
CMD ["pnpm", "start"]
```

```bash
# Build and run
docker build -t intuitive .
docker run -p 3000:3000 --env-file .env.local intuitive
```

---

## Development Tips

### Hot Reload
Changes to files automatically reload the dev server. Just save and refresh your browser.

### Debug Mode
```bash
# Enable verbose logging
LOG_LEVEL=debug pnpm dev
```

### Database Inspector
```bash
# Inspect your database schema
pnpm exec prisma studio
```

### Generate TypeScript Types
```bash
pnpm exec prisma generate
```

---

## Next Steps

After successful setup:

1. **Explore the Dashboard** - See real-time metrics and activity
2. **Create Workflows** - Chain multiple agents together
3. **Set Up Integrations** - Connect external services
4. **Deploy to Production** - Use Vercel or Docker
5. **Monitor Performance** - Check analytics and logs

---

## Getting Help

### Check Logs
```bash
# Application logs
tail -f logs/app.log

# Database connection logs
grep "database" logs/app.log
```

### Debug Endpoints
```bash
# Health check
curl http://localhost:3000/api/health

# List models
curl http://localhost:3000/api/models
```

### Documentation
- See `ARCHITECTURE.md` for system design
- See `IMPLEMENTATION_SUMMARY.md` for API details
- Check individual service files for code documentation

---

## System Requirements

### Minimum (Development)
- 4GB RAM
- 2 CPU cores
- 10GB disk space

### Recommended (Production)
- 16GB RAM
- 8 CPU cores
- 100GB+ disk space (for model storage)
- GPU (NVIDIA/AMD for faster AI inference)

### For AI Models
- **deepseek-coder:6.7b** - 14GB VRAM
- **codellama:13b** - 28GB VRAM
- **phi** - 4GB VRAM

---

Enjoy building with Intuitive! 🚀
