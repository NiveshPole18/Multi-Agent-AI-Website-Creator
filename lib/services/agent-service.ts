/**
 * Agent Management & Orchestration Service
 * Handles agent creation, configuration, orchestration, and execution
 */

import { prisma } from '@/lib/db';
import { AgentInput, AgentExecutionContext, AgentExecutionResult } from '@/lib/types';
import { getModelExecutor } from './ai-service';
import { getPrompt } from './prompt-service';

// ============================================================================
// AGENT MANAGEMENT
// ============================================================================

/**
 * Create a new agent
 */
export async function createAgent(
  userId: string,
  input: AgentInput
): Promise<any> {
  // Validate prompt exists
  const prompt = await getPrompt(input.promptId, userId);

  const agent = await prisma.agent.create({
    data: {
      userId,
      name: input.name,
      description: input.description,
      promptId: input.promptId,
      type: input.type || 'AUTONOMOUS',
      visibility: input.visibility || 'PRIVATE',
      tools: input.tools?.map((t) => t.name) || [],
      maxRetries: input.maxRetries || 3,
      timeout: input.timeout || 30000,
      modelProvider: input.modelProvider || 'ollama',
      modelName: input.modelName || 'deepseek-coder:6.7b',
    },
    include: { prompt: true },
  });

  return agent;
}

/**
 * Get agent by ID
 */
export async function getAgent(agentId: string, userId?: string): Promise<any> {
  const agent = await prisma.agent.findUnique({
    where: { id: agentId },
    include: {
      prompt: true,
      configs: true,
    },
  });

  if (!agent) {
    throw new Error('Agent not found');
  }

  if (agent.visibility === 'PRIVATE' && agent.userId !== userId) {
    throw new Error('Agent not found');
  }

  return agent;
}

/**
 * List user's agents
 */
export async function listAgents(
  userId: string,
  options: { type?: string; limit?: number; offset?: number } = {}
): Promise<{ agents: any[]; total: number }> {
  const { type, limit = 20, offset = 0 } = options;

  const where: any = { userId };
  if (type) where.type = type;

  const [agents, total] = await Promise.all([
    prisma.agent.findMany({
      where,
      include: { prompt: true },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    }),
    prisma.agent.count({ where }),
  ]);

  return { agents, total };
}

/**
 * Update agent
 */
export async function updateAgent(
  agentId: string,
  userId: string,
  updates: Partial<AgentInput>
): Promise<any> {
  const agent = await getAgent(agentId, userId);

  if (agent.userId !== userId) {
    throw new Error('Unauthorized');
  }

  return prisma.agent.update({
    where: { id: agentId },
    data: {
      ...(updates.name && { name: updates.name }),
      ...(updates.description && { description: updates.description }),
      ...(updates.type && { type: updates.type }),
      ...(updates.visibility && { visibility: updates.visibility }),
      ...(updates.modelName && { modelName: updates.modelName }),
    },
    include: { prompt: true },
  });
}

/**
 * Delete agent
 */
export async function deleteAgent(agentId: string, userId: string): Promise<void> {
  const agent = await getAgent(agentId, userId);

  if (agent.userId !== userId) {
    throw new Error('Unauthorized');
  }

  await prisma.agent.delete({
    where: { id: agentId },
  });
}

// ============================================================================
// AGENT EXECUTION
// ============================================================================

/**
 * Execute an agent
 */
export async function executeAgent(
  agentId: string,
  context: AgentExecutionContext
): Promise<AgentExecutionResult> {
  const startTime = Date.now();
  let retryCount = 0;
  const maxRetries = context.maxRetries || 3;

  let lastError: Error | null = null;

  while (retryCount <= maxRetries) {
    try {
      const agent = await getAgent(agentId);
      const prompt = await getPrompt(agent.promptId);
      const version = prompt.currentVersion;

      if (!version) {
        throw new Error('No published prompt version');
      }

      // Execute prompt through AI model
      const executor = getModelExecutor();
      const result = await executor.execute({
        prompt: context.input.prompt || version.userPrompt,
        systemPrompt: version.systemPrompt,
        model: agent.modelName,
        temperature: version.temperature,
        maxTokens: version.maxTokens,
        variables: context.variables,
      });

      const duration = Date.now() - startTime;

      // Log successful execution
      await prisma.agentExecution.create({
        data: {
          agentId,
          input: context.input,
          output: { content: result.content, usage: result.usage },
          status: 'COMPLETED',
          duration,
          retryCount,
        },
      });

      return {
        status: 'COMPLETED',
        output: result.content,
        duration,
        retryCount,
        metadata: {
          model: result.model,
          tokens: result.usage,
          finishReason: result.finishReason,
        },
      };
    } catch (error) {
      lastError = error as Error;

      if (retryCount < maxRetries) {
        // Exponential backoff
        const delay = Math.pow(2, retryCount) * 1000;
        await new Promise((resolve) => setTimeout(resolve, delay));
        retryCount++;
      } else {
        break;
      }
    }
  }

  const duration = Date.now() - startTime;

  // Log failed execution
  await prisma.agentExecution.create({
    data: {
      agentId,
      input: context.input,
      status: 'FAILED',
      error: lastError?.message || 'Unknown error',
      duration,
      retryCount,
    },
  });

  return {
    status: 'FAILED',
    error: lastError?.message || 'Agent execution failed',
    duration,
    retryCount,
  };
}

// ============================================================================
// AGENT ORCHESTRATION
// ============================================================================

/**
 * Create agent orchestration (chaining)
 */
export async function createOrchestration(
  parentAgentId: string,
  childAgentId: string,
  userId: string,
  chainOrder: number,
  options: { routingCondition?: string; passOutput?: boolean } = {}
): Promise<any> {
  // Verify both agents exist and belong to user
  const parent = await getAgent(parentAgentId, userId);
  const child = await getAgent(childAgentId, userId);

  if (parent.userId !== userId || child.userId !== userId) {
    throw new Error('Unauthorized');
  }

  return prisma.agentOrchestration.create({
    data: {
      agentId: parentAgentId,
      childAgentId,
      chainOrder,
      routingCondition: options.routingCondition,
      passOutput: options.passOutput !== false,
    },
  });
}

/**
 * Get agent orchestrations
 */
export async function getOrchestrations(agentId: string): Promise<any[]> {
  return prisma.agentOrchestration.findMany({
    where: { agentId },
    orderBy: { chainOrder: 'asc' },
  });
}

/**
 * Execute orchestrated agents (chain)
 */
export async function executeOrchestration(
  parentAgentId: string,
  context: AgentExecutionContext
): Promise<any> {
  const results: any[] = [];
  let currentInput = context.input;

  // Get orchestration chain
  const chain = await getOrchestrations(parentAgentId);

  if (chain.length === 0) {
    // Single agent execution
    return executeAgent(parentAgentId, context);
  }

  // Execute parent agent first
  const parentResult = await executeAgent(parentAgentId, {
    ...context,
    input: currentInput,
  });

  results.push({
    agentId: parentAgentId,
    result: parentResult,
  });

  if (parentResult.status === 'FAILED') {
    return {
      status: 'FAILED',
      results,
      error: parentResult.error,
    };
  }

  // Execute child agents in sequence
  for (const orchestration of chain) {
    // Update input if passOutput is true
    if (orchestration.passOutput && parentResult.output) {
      currentInput = {
        ...currentInput,
        prompt: parentResult.output,
      };
    }

    const childResult = await executeAgent(orchestration.childAgentId, {
      ...context,
      input: currentInput,
    });

    results.push({
      agentId: orchestration.childAgentId,
      result: childResult,
    });

    if (childResult.status === 'FAILED') {
      return {
        status: 'FAILED',
        results,
        error: childResult.error,
      };
    }
  }

  return {
    status: 'COMPLETED',
    results,
    finalOutput: results[results.length - 1].result.output,
  };
}

/**
 * Execute agents in parallel
 */
export async function executeParallel(
  agentIds: string[],
  context: AgentExecutionContext
): Promise<any> {
  const results = await Promise.all(
    agentIds.map((agentId) =>
      executeAgent(agentId, context).catch((error) => ({
        agentId,
        status: 'FAILED',
        error: error.message,
      }))
    )
  );

  const failed = results.filter((r) => r.status === 'FAILED');

  return {
    status: failed.length > 0 ? 'PARTIAL_FAILURE' : 'COMPLETED',
    results,
    summary: {
      total: results.length,
      succeeded: results.length - failed.length,
      failed: failed.length,
    },
  };
}

// ============================================================================
// AGENT CONFIGURATION
// ============================================================================

/**
 * Create agent configuration
 */
export async function createAgentConfig(
  userId: string,
  agentId: string,
  configName: string,
  options: any = {}
): Promise<any> {
  const agent = await getAgent(agentId, userId);

  if (agent.userId !== userId) {
    throw new Error('Unauthorized');
  }

  return prisma.agentConfig.create({
    data: {
      userId,
      agentId,
      configName,
      description: options.description,
      retryPolicy: options.retryPolicy || 'exponential',
      fallbackAgent: options.fallbackAgent,
      enableLogging: options.enableLogging !== false,
      enableMetrics: options.enableMetrics !== false,
      concurrencyLimit: options.concurrencyLimit || 5,
      batchSize: options.batchSize || 1,
    },
  });
}

/**
 * Get agent configurations
 */
export async function getAgentConfigs(agentId: string): Promise<any[]> {
  return prisma.agentConfig.findMany({
    where: { agentId },
  });
}

export default {
  createAgent,
  getAgent,
  listAgents,
  updateAgent,
  deleteAgent,
  executeAgent,
  createOrchestration,
  getOrchestrations,
  executeOrchestration,
  executeParallel,
  createAgentConfig,
  getAgentConfigs,
};
