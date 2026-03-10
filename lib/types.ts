/**
 * Core TypeScript types and interfaces for Intuitive SaaS platform
 */

// ============================================================================
// API RESPONSES
// ============================================================================

export interface ApiResponse<T = any> {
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

export interface PaginationMeta {
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  meta: PaginationMeta & {
    timestamp: string;
  };
}

// ============================================================================
// AUTHENTICATION
// ============================================================================

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  displayName?: string;
  role: 'ADMIN' | 'USER' | 'VIEWER';
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'DELETED';
  emailVerified: boolean;
  createdAt: Date;
}

export interface AuthToken {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
}

export interface Session {
  id: string;
  userId: string;
  token: string;
  expiresAt: Date;
  ipAddress?: string;
  userAgent?: string;
  isActive: boolean;
}

// ============================================================================
// PROMPTS & VERSIONS
// ============================================================================

export interface PromptConfig {
  model: string;
  temperature: number;
  maxTokens: number;
  topP?: number;
  topK?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  stopSequences?: string[];
  tools?: string[];
}

export interface PromptMetadata {
  tokenCount?: number;
  estimatedCost?: number;
  executionCount?: number;
  averageLatency?: number;
  successRate?: number;
}

export interface PromptVariable {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  description?: string;
  required: boolean;
  defaultValue?: any;
}

export interface PromptInput {
  name: string;
  description?: string;
  category?: string;
  systemPrompt: string;
  userPrompt: string;
  variables?: PromptVariable[];
  config: PromptConfig;
  visibility: 'PRIVATE' | 'TEAM' | 'PUBLIC';
  tags?: string[];
}

export interface PromptVersionData {
  version: number;
  content: string;
  systemPrompt?: string;
  userPrompt: string;
  config: PromptConfig;
  variables?: PromptVariable[];
  isPublished: boolean;
  publishedAt?: Date;
  createdBy: string;
  metrics?: PromptMetadata;
}

// ============================================================================
// AGENTS & ORCHESTRATION
// ============================================================================

export interface AgentTool {
  name: string;
  description: string;
  parameters: Record<string, any>;
  required?: string[];
}

export interface AgentConfig {
  retryPolicy: 'exponential' | 'linear' | 'immediate';
  fallbackAgent?: string;
  enableLogging: boolean;
  enableMetrics: boolean;
  concurrencyLimit: number;
  batchSize: number;
}

export interface AgentInput {
  name: string;
  description?: string;
  promptId: string;
  type: 'AUTONOMOUS' | 'INTERACTIVE' | 'SUPERVISED';
  tools?: AgentTool[];
  maxRetries?: number;
  timeout?: number;
  modelProvider?: string;
  modelName?: string;
  visibility: 'PRIVATE' | 'TEAM' | 'PUBLIC';
}

export interface AgentExecutionContext {
  agentId: string;
  input: Record<string, any>;
  variables?: Record<string, any>;
  maxRetries?: number;
  timeout?: number;
  parentExecutionId?: string;
}

export interface AgentExecutionResult {
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  output?: any;
  error?: string;
  duration?: number;
  retryCount: number;
  metadata?: Record<string, any>;
}

// ============================================================================
// WORKFLOWS
// ============================================================================

export interface WorkflowStep {
  id: string;
  type: 'prompt' | 'agent' | 'conditional' | 'parallel';
  promptId?: string;
  agentId?: string;
  stepData: Record<string, any>;
  nextSteps: string[];
}

export interface WorkflowInput {
  name: string;
  description?: string;
  steps: WorkflowStep[];
  triggers?: string[];
  visibility: 'PRIVATE' | 'TEAM' | 'PUBLIC';
}

export interface WorkflowExecution {
  id: string;
  workflowId: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  inputs: Record<string, any>;
  outputs?: Record<string, any>;
  stepExecutions: Record<string, any>[];
  duration?: number;
  error?: string;
  startTime: Date;
  endTime?: Date;
}

// ============================================================================
// TESTING
// ============================================================================

export interface TestCase {
  name: string;
  input: Record<string, any>;
  expectedOutput?: any;
  description?: string;
  timeout?: number;
}

export interface TestRunInput {
  promptId: string;
  versionId: string;
  testName: string;
  testCases: TestCase[];
  description?: string;
}

export interface TestRunResult {
  status: 'PENDING' | 'RUNNING' | 'PASSED' | 'FAILED' | 'CANCELLED';
  passedTests: number;
  totalTests: number;
  metrics?: {
    averageLatency: number;
    minLatency: number;
    maxLatency: number;
    totalTokens: number;
  };
  failures?: Array<{
    testName: string;
    error: string;
    expectedOutput?: any;
    actualOutput?: any;
  }>;
  startTime: Date;
  endTime?: Date;
}

// ============================================================================
// SANDBOX EXECUTION
// ============================================================================

export interface SandboxCode {
  language: 'python' | 'javascript' | 'typescript' | 'bash';
  code: string;
  environment?: Record<string, string>;
  timeout?: number;
  files?: Record<string, string>; // filename -> content
}

export interface SandboxExecution {
  sessionId: string;
  output?: string;
  errors?: string;
  status: 'IDLE' | 'INITIALIZING' | 'RUNNING' | 'COMPLETED' | 'ERROR' | 'TERMINATED';
  exitCode?: number;
  duration?: number;
  timestamp: Date;
}

// ============================================================================
// ERROR HANDLING
// ============================================================================

export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 500,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, any>) {
    super('VALIDATION_ERROR', message, 400, details);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string, id?: string) {
    const message = id ? `${resource} with id "${id}" not found` : `${resource} not found`;
    super('NOT_FOUND', message, 404);
    this.name = 'NotFoundError';
  }
}

export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized') {
    super('UNAUTHORIZED', message, 401);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden') {
    super('FORBIDDEN', message, 403);
    this.name = 'ForbiddenError';
  }
}

// ============================================================================
// UTILITY TYPES
// ============================================================================

export type Visibility = 'PRIVATE' | 'TEAM' | 'PUBLIC';
export type ExecutionStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
export type ModelProvider = 'ollama' | 'openai' | 'anthropic' | 'huggingface';

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface FilterOptions {
  search?: string;
  tags?: string[];
  visibility?: Visibility;
  status?: string;
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}
