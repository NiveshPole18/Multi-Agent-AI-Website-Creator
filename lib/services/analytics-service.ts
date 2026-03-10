/**
 * Analytics & Metrics Service
 * Tracks and aggregates metrics for agents, prompts, and executions
 */

import { prisma } from '@/lib/db';

// ============================================================================
// DASHBOARD STATISTICS
// ============================================================================

export async function getDashboardStats(userId: string): Promise<any> {
  const [agents, prompts, executions, lastActivities] = await Promise.all([
    prisma.agent.count({ where: { userId } }),
    prisma.prompt.count({ where: { userId } }),
    prisma.agentExecution.count({ where: { agent: { userId } } }),
    prisma.agentExecution.findMany({
      where: { agent: { userId } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
  ]);

  // Calculate success rate
  const successful = lastActivities.filter((e) => e.status === 'COMPLETED').length;
  const successRate = lastActivities.length > 0 ? (successful / lastActivities.length) * 100 : 0;

  // Calculate average execution time
  const totalTime = lastActivities.reduce((sum, e) => sum + (e.duration || 0), 0);
  const averageExecutionTime = lastActivities.length > 0 ? totalTime / lastActivities.length / 1000 : 0;

  return {
    totalAgents: agents,
    totalPrompts: prompts,
    totalExecutions: executions,
    averageExecutionTime: averageExecutionTime,
    successRate: successRate,
  };
}

/**
 * Get recent activities
 */
export async function getRecentActivities(userId: string, limit: number = 10): Promise<any[]> {
  const executions = await prisma.agentExecution.findMany({
    where: { agent: { userId } },
    orderBy: { createdAt: 'desc' },
    take: limit,
    include: { agent: true },
  });

  return executions.map((exec) => ({
    id: exec.id,
    type: 'execution' as const,
    title: `${exec.agent.name} executed`,
    timestamp: formatTime(exec.createdAt),
    status: exec.status === 'COMPLETED' ? 'success' : exec.status === 'FAILED' ? 'error' : 'pending',
  }));
}

// ============================================================================
// AGENT METRICS
// ============================================================================

export async function getAgentMetrics(agentId: string): Promise<any> {
  const executions = await prisma.agentExecution.findMany({
    where: { agentId },
    orderBy: { createdAt: 'desc' },
    take: 1000,
  });

  const successful = executions.filter((e) => e.status === 'COMPLETED').length;
  const failed = executions.filter((e) => e.status === 'FAILED').length;
  const totalDuration = executions.reduce((sum, e) => sum + (e.duration || 0), 0);

  return {
    totalExecutions: executions.length,
    successCount: successful,
    failureCount: failed,
    successRate: executions.length > 0 ? (successful / executions.length) * 100 : 0,
    averageExecutionTime: executions.length > 0 ? (totalDuration / executions.length) / 1000 : 0,
    fastestExecution: executions.length > 0 ? Math.min(...executions.map((e) => e.duration || 0)) / 1000 : 0,
    slowestExecution: executions.length > 0 ? Math.max(...executions.map((e) => e.duration || 0)) / 1000 : 0,
    lastExecution: executions[0]?.createdAt,
  };
}

/**
 * Get execution timeline
 */
export async function getExecutionTimeline(
  agentId: string,
  days: number = 7
): Promise<Array<{ date: string; count: number; successful: number }>> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const executions = await prisma.agentExecution.findMany({
    where: {
      agentId,
      createdAt: { gte: startDate },
    },
    orderBy: { createdAt: 'asc' },
  });

  // Group by date
  const grouped = new Map<string, { count: number; successful: number }>();

  executions.forEach((exec) => {
    const date = formatDate(exec.createdAt);
    const existing = grouped.get(date) || { count: 0, successful: 0 };
    grouped.set(date, {
      count: existing.count + 1,
      successful: existing.successful + (exec.status === 'COMPLETED' ? 1 : 0),
    });
  });

  // Fill in missing dates
  const timeline: Array<{ date: string; count: number; successful: number }> = [];
  const current = new Date(startDate);

  while (current <= new Date()) {
    const date = formatDate(current);
    const dayData = grouped.get(date) || { count: 0, successful: 0 };
    timeline.push({ date, ...dayData });
    current.setDate(current.getDate() + 1);
  }

  return timeline;
}

// ============================================================================
// PROMPT METRICS
// ============================================================================

export async function getPromptMetrics(promptId: string): Promise<any> {
  const versions = await prisma.promptVersion.findMany({
    where: { promptId },
  });

  const usageCount = await prisma.agentExecution.count({
    where: {
      agent: {
        promptId,
      },
    },
  });

  return {
    totalVersions: versions.length,
    usageCount,
    currentVersion: versions.find((v) => v.isPublished),
    lastUpdated: versions[0]?.createdAt,
  };
}

// ============================================================================
// COST & USAGE ANALYTICS
// ============================================================================

export async function getUsageAnalytics(userId: string, period: 'day' | 'week' | 'month' = 'month'): Promise<any> {
  const startDate = new Date();

  switch (period) {
    case 'day':
      startDate.setDate(startDate.getDate() - 1);
      break;
    case 'week':
      startDate.setDate(startDate.getDate() - 7);
      break;
    case 'month':
      startDate.setDate(startDate.getDate() - 30);
      break;
  }

  const executions = await prisma.agentExecution.findMany({
    where: {
      agent: { userId },
      createdAt: { gte: startDate },
    },
  });

  const totalTokens = executions.reduce((sum, e) => {
    const usage = e.output as any;
    return sum + (usage?.usage?.totalTokens || 0);
  }, 0);

  return {
    period,
    executions: executions.length,
    totalTokens,
    averageTokensPerExecution: executions.length > 0 ? totalTokens / executions.length : 0,
    estimatedCost: calculateEstimatedCost(totalTokens),
  };
}

/**
 * Calculate estimated cost (mock calculation)
 */
function calculateEstimatedCost(tokens: number): number {
  // Assuming $0.001 per 1000 tokens
  return (tokens / 1000) * 0.001;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function formatTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString();
}

function formatDate(date: Date): string {
  return date.toISOString().split('T')[0];
}

export default {
  getDashboardStats,
  getRecentActivities,
  getAgentMetrics,
  getExecutionTimeline,
  getPromptMetrics,
  getUsageAnalytics,
};
