# Intuitive SaaS Platform - Architecture Documentation

## Overview

Intuitive is an 11-phase AI-powered prompt engineering and multi-agent orchestration platform that enables users to:
- Create and version prompts with full configuration control
- Build multi-agent systems with orchestration
- Test and validate prompts before deployment
- Execute code in isolated sandbox environments
- Build and automate AI workflows
- Deploy and monitor at scale

## Technology Stack

### Frontend
- **Framework**: Next.js 16 with React 19
- **Styling**: Tailwind CSS 4
- **Component Library**: shadcn/ui
- **Forms**: React Hook Form + Zod validation
- **UI Components**: Radix UI
- **Charts**: Recharts
- **Icons**: Lucide React

### Backend
- **Runtime**: Node.js
- **API Framework**: Next.js App Router with API Routes
- **ORM**: Prisma (supports PostgreSQL and MongoDB)
- **Authentication**: JWT + bcryptjs
- **Real-time**: Socket.io

### Databases
- **PostgreSQL**: Primary relational database with full-text search
- **MongoDB**: Alternative document-based database with validation schemas
- **Provider Selection**: Via `DATABASE_PROVIDER` environment variable

### AI Integration
- **Ollama**: Open-source model inference
- **Supported Models**: DeepSeek Coder 6.7B, CodeLlama 13B
- **Optional Providers**: OpenAI, Anthropic, Hugging Face

### Execution & Sandbox
- **Sandbox Runtime**: Isolated code execution environment
- **Supported Languages**: Python, JavaScript, TypeScript, Bash
- **Timeout Management**: Configurable execution timeouts
- **Memory Limits**: Per-execution memory constraints

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Intuitive Platform                         │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │            Frontend (Next.js App Router)             │   │
│  │  - User Dashboard                                    │   │
│  │  - Prompt Management UI                              │   │
│  │  - Agent Configuration                               │   │
│  │  - Workflow Builder                                  │   │
│  │  - Testing Interface                                 │   │
│  └──────────────────────────────────────────────────────┘   │
│                           │                                   │
│                           ▼                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │         API Layer (Next.js Route Handlers)           │   │
│  │  - REST API Endpoints                                │   │
│  │  - WebSocket Handlers                                │   │
│  │  - Authentication Middleware                         │   │
│  │  - Error Handling                                    │   │
│  └──────────────────────────────────────────────────────┘   │
│                           │                                   │
│                           ▼                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │          Core Services & Business Logic              │   │
│  │  - Authentication Service                            │   │
│  │  - Prompt Management Service                         │   │
│  │  - Agent Orchestration Service                       │   │
│  │  - Workflow Execution Engine                         │   │
│  │  - Testing Service                                   │   │
│  │  - Sandbox Execution Service                         │   │
│  │  - Deployment Service                                │   │
│  │  - Monitoring & Analytics                            │   │
│  └──────────────────────────────────────────────────────┘   │
│                           │                                   │
│              ┌────────────┼────────────┐                      │
│              ▼            ▼            ▼                      │
│  ┌──────────────┐ ┌────────────┐ ┌──────────────┐           │
│  │  Database    │ │  AI Models │ │   Sandbox    │           │
│  │ (PostgreSQL/ │ │  (Ollama)  │ │  Execution   │           │
│  │  MongoDB)    │ │            │ │              │           │
│  └──────────────┘ └────────────┘ └──────────────┘           │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

## Database Schema

### Core Models

#### Users & Authentication
- **User**: User profiles, roles, and status
- **Session**: Active user sessions with tokens
- **ApiKey**: API keys for programmatic access

#### Prompts
- **Prompt**: Prompt definitions with metadata
- **PromptVersion**: Version history with configurations
- **PromptVariable**: Dynamic variables in prompts

#### Agents
- **Agent**: AI agent definitions
- **AgentConfig**: Agent execution configuration
- **AgentOrchestration**: Multi-agent relationships
- **AgentExecution**: Execution history and results

#### Workflows
- **Workflow**: Workflow definitions
- **WorkflowStep**: Individual workflow steps
- **WorkflowExecution**: Execution history

#### Testing & Execution
- **TestRun**: Test execution records
- **SandboxSession**: Code execution sessions
- **ExecutionLog**: Detailed execution logs

#### Operations
- **Deployment**: Deployment records
- **AuditLog**: User action audit trail
- **Notification**: User notifications

## Key Features by Phase

### Phase 1: System Architecture ✓
- Database schema design
- Configuration management
- Core utilities and types
- Authentication infrastructure

### Phase 2: Authentication & User Management (Next)
- User registration and login
- JWT-based authentication
- Session management
- API key generation

### Phase 3: Prompt Management Engine
- Prompt creation and editing
- Version control system
- Variable management
- Model configuration

### Phase 4: AI Integration & Model Configuration
- Ollama integration
- Multi-model support
- Model switching and configuration
- Token estimation

### Phase 5: Multi-Agent Orchestration
- Agent creation and management
- Agent chaining and routing
- Parallel execution
- Fallback mechanisms

### Phase 6: Sandbox Execution Environment
- Code execution in isolation
- Language support (Python, JS, TS, Bash)
- Output capture and error handling
- Resource limits

### Phase 7: Dashboard & Analytics
- User dashboard
- Execution analytics
- Performance metrics
- Usage statistics

### Phase 8: Prompt Versioning & Testing
- Comprehensive testing framework
- A/B testing capabilities
- Version comparison
- Test result analytics

### Phase 9: Advanced Settings & Optimization
- Performance tuning
- Caching strategies
- Rate limiting
- Advanced logging

### Phase 10: Deployment & Monitoring
- Production deployment
- Environment management
- Health monitoring
- Error tracking

### Phase 11: Security & Production Hardening
- Role-based access control
- Data encryption
- Rate limiting
- Security auditing

## Environment Variables

See `.env.example` for complete environment configuration.

Key categories:
- `DATABASE_*`: Database connection and provider
- `OLLAMA_*`: Ollama model configuration
- `JWT_*`: JWT secret and session settings
- `SANDBOX_*`: Sandbox execution settings
- `ENABLE_*`: Feature flags

## Development Setup

### Prerequisites
- Node.js 18+
- PostgreSQL 14+ or MongoDB 6+
- Ollama (for local AI model inference)

### Installation
```bash
# Install dependencies
npm install

# Setup environment variables
cp .env.example .env.local

# Initialize database
npx prisma migrate dev

# Start development server
npm run dev
```

### Database Initialization

**PostgreSQL:**
```bash
psql -U postgres < scripts/init-postgres.sql
```

**MongoDB:**
```bash
mongosh < scripts/init-mongodb.js
```

## Project Structure

```
├── app/                      # Next.js app directory
│   ├── api/                 # API routes and handlers
│   ├── layout.tsx           # Root layout
│   └── page.tsx             # Landing page
├── components/              # React components
│   └── ui/                 # shadcn/ui components
├── lib/                     # Core utilities
│   ├── config.ts           # Configuration
│   ├── db.ts               # Database utilities
│   ├── types.ts            # TypeScript types
│   ├── auth-utils.ts       # Authentication utilities
│   └── response.ts         # Response formatting
├── prisma/
│   └── schema.prisma       # Database schema
├── scripts/                # Database scripts
│   ├── init-postgres.sql  # PostgreSQL setup
│   └── init-mongodb.js    # MongoDB setup
├── public/                 # Static assets
└── package.json           # Dependencies
```

## API Design Patterns

### Response Format
```typescript
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, any>;
  };
  meta?: {
    timestamp: string;
    requestId?: string;
    duration?: number;
  };
}
```

### Error Handling
- Standardized error codes
- Structured error responses
- Request tracking with IDs
- Comprehensive error details

### Authentication
- JWT tokens for API access
- Session tokens for web access
- API key support for integrations
- Token refresh mechanism

## Security Considerations

1. **Password Security**
   - Bcrypt hashing with configurable rounds
   - Password strength validation
   - Secure reset token generation

2. **Token Security**
   - JWT with expiration
   - Refresh token rotation
   - Token verification on each request

3. **Data Protection**
   - Input validation with Zod
   - SQL injection prevention via Prisma
   - CORS configuration
   - Rate limiting

4. **API Security**
   - API key authentication
   - Request validation
   - Rate limiting per user/IP
   - Audit logging

## Deployment Considerations

### Environment Management
- Separate configurations for dev/staging/production
- Feature flags for gradual rollout
- Blue-green deployment support

### Monitoring
- Execution logging
- Error tracking with Sentry (optional)
- Performance metrics
- Audit trails

### Scalability
- Horizontal scaling support
- Database connection pooling
- Caching strategies
- Async job processing

## Next Steps

1. **Phase 2**: Implement authentication and user management
2. **Phase 3**: Build prompt management engine
3. **Phase 4**: Integrate AI models and Ollama
4. Continue through remaining phases...

## Contributing

- Follow the established code patterns
- Use TypeScript for type safety
- Write comprehensive error handling
- Document complex logic
- Follow the PR review process

## License

Proprietary - Intuitive Platform
