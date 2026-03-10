/**
 * Global configuration for Intuitive SaaS platform
 * Centralized environment variables and constants
 */

// ============================================================================
// DATABASE
// ============================================================================

export const DATABASE_CONFIG = {
  provider: 'mongodb',
  url: process.env.DATABASE_URL,
  enableLogging: process.env.NODE_ENV === 'development',
};

// Validate database configuration
if (!DATABASE_CONFIG.url) {
  throw new Error('DATABASE_URL environment variable is required');
}

// ============================================================================
// AI MODELS (Cloud-Only)
// ============================================================================

export const AI_CONFIG = {
  /**
   * Primary model: defaults to Groq Llama (fast, reliable free tier)
   * Override via env:
   * AI_PRIMARY_MODEL=groq/ llama - 3.3 - 70b-versatile
  * AI_SECONDARY_MODEL=groq / llama - 3.1 - 8b - instant
    */
  primaryModel: process.env.AI_PRIMARY_MODEL || 'ollama/gemma3:1b',
  secondaryModel: process.env.AI_SECONDARY_MODEL || 'ollama/deepseek-coder:1.3b',
  groqApiKey: process.env.GROQ_API_KEY || '',
  ollamaBaseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
  defaultTemperature: 0.7,
  defaultMaxTokens: 4096,
  requestTimeout: 90000, // 90 seconds
};

export const SUPPORTED_MODELS = {
  OLLAMA_GPT_OSS: {
    id: 'ollama/gpt-oss:120b-cloud',
    name: 'GPT-OSS 120B (Local Ollama)',
    provider: 'ollama',
    isFree: true,
  },
  OLLAMA_DEEPSEEK: {
    id: 'ollama/deepseek-coder:1.3b',
    name: 'DeepSeek Coder 1.3B (Local Ollama)',
    provider: 'ollama',
    isFree: true,
  },
  OLLAMA_GEMMA3: {
    id: 'ollama/gemma3:1b',
    name: 'Gemma 3 1B (Local Ollama)',
    provider: 'ollama',
    isFree: true,
  },
};

// ============================================================================
// AUTHENTICATION & SECURITY
// ============================================================================

export const AUTH_CONFIG = {
  jwtSecret: process.env.JWT_SECRET || 'change-this-secret-in-production',
  sessionExpiryHours: parseInt(process.env.SESSION_EXPIRY_HOURS || '24', 10),
  refreshTokenExpiryDays: parseInt(process.env.REFRESH_TOKEN_EXPIRY_DAYS || '30', 10),
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '10', 10),
  passwordMinLength: 8,
  passwordRequireSpecialChars: true,
  passwordRequireNumbers: true,
  emailVerificationRequired: true,
};

// ============================================================================
// SANDBOX EXECUTION
// ============================================================================

export const SANDBOX_CONFIG = {
  enabled: process.env.ENABLE_SANDBOX !== 'false',
  timeout: parseInt(process.env.SANDBOX_TIMEOUT || '30000', 10),
  maxMemory: parseInt(process.env.SANDBOX_MAX_MEMORY || '512', 10),
  languages: (process.env.SANDBOX_LANGUAGES || 'python,javascript,typescript,bash').split(','),
  tempDirPath: '/tmp/sandbox',
  allowNetworkAccess: false,
  allowFileSystem: true,
  maxConcurrentExecutions: 10,
};

export const SANDBOX_LANGUAGES = {
  PYTHON: 'python',
  JAVASCRIPT: 'javascript',
  TYPESCRIPT: 'typescript',
  BASH: 'bash',
} as const;

// ============================================================================
// API & RATE LIMITING
// ============================================================================

export const API_CONFIG = {
  requestsPerMinute: parseInt(process.env.RATE_LIMIT_REQUESTS_PER_MINUTE || '60', 10),
  requestsPerHour: parseInt(process.env.RATE_LIMIT_REQUESTS_PER_HOUR || '1000', 10),
  requestTimeout: parseInt(process.env.API_REQUEST_TIMEOUT || '30000', 10),
  maxPayloadSize: '10mb',
  enableCompression: true,
};

// ============================================================================
// FEATURE FLAGS
// ============================================================================

export const FEATURES = {
  multiAgent: process.env.ENABLE_MULTI_AGENT !== 'false',
  workflows: process.env.ENABLE_WORKFLOWS !== 'false',
  sandbox: process.env.ENABLE_SANDBOX !== 'false',
  advancedTesting: process.env.ENABLE_ADVANCED_TESTING !== 'false',
};

// ============================================================================
// LOGGING & MONITORING
// ============================================================================

export const LOG_CONFIG = {
  level: (process.env.LOG_LEVEL || 'INFO') as 'DEBUG' | 'INFO' | 'WARN' | 'ERROR',
  enableDebug: process.env.ENABLE_DEBUG_LOGS === 'true',
  enableFileLogging: process.env.NODE_ENV === 'production',
  logDir: '/var/log/intuitive',
};

// ============================================================================
// APPLICATION
// ============================================================================

export const APP_CONFIG = {
  env: process.env.NODE_ENV || 'development',
  appUrl: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  apiUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api',
  appName: 'Multi-Agent AI Website Creator',
  version: '1.0.0',
  description: 'AI-powered prompt engineering and automation platform',
};

// ============================================================================
// UTILITIES
// ============================================================================

/**
 * Check if running in development environment
 */
export const isDevelopment = () => APP_CONFIG.env === 'development';

/**
 * Check if running in production environment
 */
export const isProduction = () => APP_CONFIG.env === 'production';

/**
 * Check if running in test environment
 */
export const isTest = () => APP_CONFIG.env === 'test';

/**
 * Validate all required environment variables
 */
export const validateConfig = (): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (!DATABASE_CONFIG.url) {
    errors.push('DATABASE_URL is required');
  }

  if (!AUTH_CONFIG.jwtSecret || AUTH_CONFIG.jwtSecret === 'change-this-secret-in-production') {
    errors.push('JWT_SECRET must be set and not be the default value');
  }

  if (isProduction()) {
    if (!process.env.SENTRY_DSN) {
      errors.push('SENTRY_DSN is recommended for production');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

/**
 * Export all configuration as a single object for easy access
 */
export const CONFIG = {
  database: DATABASE_CONFIG,
  ai: AI_CONFIG,
  auth: AUTH_CONFIG,
  sandbox: SANDBOX_CONFIG,
  api: API_CONFIG,
  features: FEATURES,
  logging: LOG_CONFIG,
  app: APP_CONFIG,
} as const;

export default CONFIG;
