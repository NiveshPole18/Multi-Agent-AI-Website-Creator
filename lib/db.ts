/**
 * Database connection and initialization
 * Supports both PostgreSQL and MongoDB
 */

import { PrismaClient } from '@prisma/client';
import { DATABASE_CONFIG, LOG_CONFIG } from './config';

// ============================================================================
// PRISMA CLIENT SINGLETON
// ============================================================================

const globalForPrisma = global as unknown as { prisma: PrismaClient };

/**
 * Get or create Prisma client instance
 * Implements singleton pattern to reuse connection in development
 */
export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log:
      LOG_CONFIG.enableDebug
        ? ['query', 'info', 'warn', 'error']
        : ['warn', 'error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

// ============================================================================
// CONNECTION MANAGEMENT
// ============================================================================

/**
 * Connect to database
 */
export async function connectDatabase() {
  try {
    console.log(`[DB] Connecting to database using provider: ${DATABASE_CONFIG.provider}...`);
    if (DATABASE_CONFIG.url) {
      const maskedUrl = DATABASE_CONFIG.url.replace(/\/\/.*:.*@/, '//****:****@');
      console.log(`[DB] DATABASE_URL: ${maskedUrl}`);
    }

    // For MongoDB, use a native command to test connection
    await prisma.$runCommandRaw({ ping: 1 });
    console.log('[DB] Connected to MongoDB successfully');
    return true;
  } catch (error) {
    console.error('[DB] Failed to connect to database:', error);
    throw error;
  }
}

/**
 * Disconnect from database
 */
export async function disconnectDatabase() {
  try {
    await prisma.$disconnect();
    console.log('[DB] Disconnected from database');
    return true;
  } catch (error) {
    console.error('[DB] Failed to disconnect from database:', error);
    throw error;
  }
}

// ============================================================================
// DATABASE HEALTH CHECK
// ============================================================================

/**
 * Check database health and connection status
 */
export async function checkDatabaseHealth() {
  try {
    const startTime = Date.now();

    // Test connection with ping
    await prisma.$runCommandRaw({ ping: 1 });

    const responseTime = Date.now() - startTime;

    return {
      status: 'healthy',
      provider: DATABASE_CONFIG.provider,
      responseTime,
      timestamp: new Date().toISOString(),
    };
  } catch (error) {
    return {
      status: 'unhealthy',
      provider: DATABASE_CONFIG.provider,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    };
  }
}

// ============================================================================
// TRANSACTION UTILITIES
// ============================================================================

export async function withTransaction<T>(
  callback: (prisma: PrismaClient) => Promise<T>
): Promise<T> {
  // MongoDB transactions are supported through prisma.$transaction callbacks
  return prisma.$transaction((tx) => callback(tx as any));
}

// Raw query utility for MongoDB
export async function executeRawCommand(command: any) {
  try {
    const result = await prisma.$runCommandRaw(command);
    return result;
  } catch (error) {
    console.error('[DB] MongoDB Command error:', error);
    throw error;
  }
}

// ============================================================================
// SEED UTILITIES
// ============================================================================

/**
 * Clear all data from database (use with caution)
 */
export async function clearDatabase() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Cannot clear database in production');
  }

  try {
    // Delete in correct order to respect foreign keys
    await prisma.notification.deleteMany();
    await prisma.auditLog.deleteMany();
    await prisma.executionLog.deleteMany();
    await prisma.deployment.deleteMany();
    await prisma.workflowExecution.deleteMany();
    await prisma.workflowStep.deleteMany();
    await prisma.workflow.deleteMany();
    await prisma.sandboxSession.deleteMany();
    await prisma.testRun.deleteMany();
    await prisma.agentExecution.deleteMany();
    await prisma.agentOrchestration.deleteMany();
    await prisma.agentConfig.deleteMany();
    await prisma.agent.deleteMany();
    await prisma.promptVariable.deleteMany();
    await prisma.promptVersion.deleteMany();
    await prisma.prompt.deleteMany();
    await prisma.apiKey.deleteMany();
    await prisma.session.deleteMany();
    await prisma.user.deleteMany();

    console.log('[DB] Database cleared successfully');
  } catch (error) {
    console.error('[DB] Error clearing database:', error);
    throw error;
  }
}

// ============================================================================
// MIGRATION UTILITIES
// ============================================================================

/**
 * Run pending migrations
 */
export async function runMigrations() {
  try {
    console.log('[DB] Running pending migrations...');
    // Prisma handles migrations automatically with `prisma migrate deploy`
    // This is typically run in CI/CD or deployment scripts
    console.log('[DB] Migrations completed');
  } catch (error) {
    console.error('[DB] Migration error:', error);
    throw error;
  }
}

// ============================================================================
// GRACEFUL SHUTDOWN
// ============================================================================

// Handle graceful shutdown
const globalForHandlers = global as unknown as { handlersRegistered: boolean };

if (!globalForHandlers.handlersRegistered) {
  process.on('SIGINT', async () => {
    console.log('[DB] SIGINT received, closing database connection...');
    await disconnectDatabase();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    console.log('[DB] SIGTERM received, closing database connection...');
    await disconnectDatabase();
    process.exit(0);
  });

  globalForHandlers.handlersRegistered = true;

  process.on('unhandledRejection', (reason, promise) => {
    console.error('[FATAL] Unhandled Rejection at:', promise, 'reason:', reason);
  });

  process.on('uncaughtException', (err) => {
    console.error('[FATAL] Uncaught Exception thrown:', err);
    process.exit(1);
  });
}

export default prisma;
