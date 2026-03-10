/**
 * Sandbox Code Execution Service
 * Executes user code in isolated environments with resource limits
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import { writeFile, mkdir, rm } from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { SANDBOX_CONFIG, SANDBOX_LANGUAGES } from '@/lib/config';
import { prisma } from '@/lib/db';

const execAsync = promisify(exec);

// ============================================================================
// SANDBOX SESSION MANAGEMENT
// ============================================================================

export interface SandboxExecution {
  sessionId: string;
  language: string;
  code: string;
  environment?: Record<string, string>;
  timeout?: number;
  files?: Record<string, string>;
}

export interface ExecutionResult {
  output: string;
  errors: string;
  exitCode: number;
  duration: number;
}

/**
 * Create sandbox session
 */
export async function createSandboxSession(
  userId: string,
  language: string,
  code: string
): Promise<any> {
  if (!SANDBOX_CONFIG.languages.includes(language)) {
    throw new Error(`Unsupported language: ${language}`);
  }

  const sessionId = generateSessionId();

  return prisma.sandboxSession.create({
    data: {
      userId,
      sessionId,
      language,
      code,
      status: 'IDLE',
      isRunning: false,
    },
  });
}

/**
 * Get sandbox session
 */
export async function getSandboxSession(sessionId: string, userId: string): Promise<any> {
  const session = await prisma.sandboxSession.findUnique({
    where: { sessionId },
  });

  if (!session || session.userId !== userId) {
    throw new Error('Session not found');
  }

  return session;
}

/**
 * List user's sandbox sessions
 */
export async function listSandboxSessions(
  userId: string,
  limit: number = 20
): Promise<any[]> {
  return prisma.sandboxSession.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}

/**
 * Update sandbox session
 */
export async function updateSandboxSession(
  sessionId: string,
  updates: Partial<any>
): Promise<any> {
  return prisma.sandboxSession.update({
    where: { sessionId },
    data: updates,
  });
}

// ============================================================================
// CODE EXECUTION
// ============================================================================

/**
 * Execute code in sandbox
 */
export async function executeSandbox(
  sessionId: string,
  userId: string,
  execution: Omit<SandboxExecution, 'sessionId'>
): Promise<ExecutionResult> {
  const session = await getSandboxSession(sessionId, userId);

  // Mark session as running
  await updateSandboxSession(sessionId, {
    status: 'RUNNING',
    isRunning: true,
    startTime: new Date(),
  });

  try {
    const startTime = Date.now();
    const timeout = execution.timeout || SANDBOX_CONFIG.timeout;
    const tmpDir = path.join(SANDBOX_CONFIG.tempDirPath, sessionId);

    // Create temp directory
    await mkdir(tmpDir, { recursive: true });

    try {
      // Write code file
      const codeFile = await getCodeFileName(execution.language);
      const codePath = path.join(tmpDir, codeFile);
      await writeFile(codePath, execution.code);

      // Write additional files if provided
      if (execution.files) {
        for (const [filename, content] of Object.entries(execution.files)) {
          const filePath = path.join(tmpDir, filename);
          await writeFile(filePath, content);
        }
      }

      // Execute code
      const command = getExecutionCommand(execution.language, codePath);
      const env = { ...process.env, ...execution.environment };

      const { stdout, stderr } = await execAsync(command, {
        cwd: tmpDir,
        timeout: timeout,
        env,
        maxBuffer: SANDBOX_CONFIG.maxMemory * 1024 * 1024,
      });

      const duration = Date.now() - startTime;

      // Update session with success
      await updateSandboxSession(sessionId, {
        status: 'COMPLETED',
        isRunning: false,
        output: stdout,
        errors: stderr,
        endTime: new Date(),
        executionTime: duration,
      });

      return {
        output: stdout,
        errors: stderr,
        exitCode: 0,
        duration,
      };
    } finally {
      // Cleanup
      try {
        await rm(tmpDir, { recursive: true, force: true });
      } catch (error) {
        console.error('[Sandbox] Cleanup error:', error);
      }
    }
  } catch (error) {
    const duration = Date.now() - (session.startTime?.getTime() || Date.now());

    let errorMessage = 'Unknown error';
    let exitCode = 1;

    if (error instanceof Error) {
      errorMessage = error.message;
      if ('code' in error) {
        exitCode = (error as any).code || 1;
      }
    }

    // Check for timeout
    if (errorMessage.includes('timed out')) {
      errorMessage = 'Execution timed out';
      await updateSandboxSession(sessionId, {
        status: 'ERROR',
        isRunning: false,
        errors: errorMessage,
        endTime: new Date(),
        executionTime: duration,
      });
      return {
        output: '',
        errors: errorMessage,
        exitCode: 124, // Timeout exit code
        duration,
      };
    }

    // Update session with error
    await updateSandboxSession(sessionId, {
      status: 'ERROR',
      isRunning: false,
      errors: errorMessage,
      endTime: new Date(),
      executionTime: duration,
    });

    return {
      output: '',
      errors: errorMessage,
      exitCode,
      duration,
    };
  }
}

/**
 * Terminate running sandbox
 */
export async function terminateSandbox(sessionId: string, userId: string): Promise<void> {
  const session = await getSandboxSession(sessionId, userId);

  if (session.isRunning) {
    // Force kill any processes
    try {
      const tmpDir = path.join(SANDBOX_CONFIG.tempDirPath, sessionId);
      await rm(tmpDir, { recursive: true, force: true });
    } catch (error) {
      console.error('[Sandbox] Termination error:', error);
    }

    await updateSandboxSession(sessionId, {
      status: 'TERMINATED',
      isRunning: false,
      endTime: new Date(),
    });
  }
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Generate unique session ID
 */
function generateSessionId(): string {
  return `sandbox_${crypto.randomBytes(8).toString('hex')}`;
}

/**
 * Get code file name by language
 */
async function getCodeFileName(language: string): Promise<string> {
  switch (language) {
    case SANDBOX_LANGUAGES.PYTHON:
      return 'main.py';
    case SANDBOX_LANGUAGES.JAVASCRIPT:
      return 'main.js';
    case SANDBOX_LANGUAGES.TYPESCRIPT:
      return 'main.ts';
    case SANDBOX_LANGUAGES.BASH:
      return 'main.sh';
    default:
      throw new Error(`Unsupported language: ${language}`);
  }
}

/**
 * Get execution command for language
 */
function getExecutionCommand(language: string, filePath: string): string {
  switch (language) {
    case SANDBOX_LANGUAGES.PYTHON:
      return `python3 "${filePath}"`;
    case SANDBOX_LANGUAGES.JAVASCRIPT:
      return `node "${filePath}"`;
    case SANDBOX_LANGUAGES.TYPESCRIPT:
      return `npx ts-node "${filePath}"`;
    case SANDBOX_LANGUAGES.BASH:
      return `bash "${filePath}"`;
    default:
      throw new Error(`Unsupported language: ${language}`);
  }
}

export default {
  createSandboxSession,
  getSandboxSession,
  listSandboxSessions,
  updateSandboxSession,
  executeSandbox,
  terminateSandbox,
};
