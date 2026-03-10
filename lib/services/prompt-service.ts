/**
 * Prompt management service
 * Handles prompt CRUD operations, versioning, and variable management
 */

import { prisma } from '@/lib/db';
import { PromptInput, PromptConfig, PromptVariable, Visibility } from '@/lib/types';
import { NotFoundError, ValidationError } from '@/lib/types';

// ============================================================================
// PROMPT CREATION & MANAGEMENT
// ============================================================================

/**
 * Create a new prompt
 */
export async function createPrompt(
  userId: string,
  input: PromptInput
): Promise<any> {
  // Validate input
  if (!input.name || input.name.trim().length === 0) {
    throw new ValidationError('Prompt name is required');
  }

  if (!input.userPrompt || input.userPrompt.trim().length === 0) {
    throw new ValidationError('User prompt content is required');
  }

  // Create prompt
  const prompt = await prisma.prompt.create({
    data: {
      userId,
      name: input.name,
      description: input.description,
      category: input.category || 'general',
      visibility: input.visibility || 'PRIVATE',
      tags: input.tags || [],
    },
    select: {
      id: true,
      name: true,
      description: true,
      category: true,
      visibility: true,
      tags: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  // Create initial version
  const version = await createPromptVersion(userId, prompt.id, {
    content: input.userPrompt,
    systemPrompt: input.systemPrompt,
    userPrompt: input.userPrompt,
    config: input.config,
    variables: input.variables,
  });

  // Update prompt with current version
  await prisma.prompt.update({
    where: { id: prompt.id },
    data: { currentVersionId: version.id },
  });

  return {
    ...prompt,
    currentVersion: version,
  };
}

/**
 * Get prompt by ID
 */
export async function getPrompt(promptId: string, userId?: string): Promise<any> {
  const prompt = await prisma.prompt.findUnique({
    where: { id: promptId },
    include: {
      currentVersion: true,
      versions: {
        orderBy: { version: 'desc' },
        take: 5, // Last 5 versions
      },
    },
  });

  if (!prompt) {
    throw new NotFoundError('Prompt', promptId);
  }

  // Check visibility
  if (prompt.visibility === 'PRIVATE' && prompt.userId !== userId) {
    throw new NotFoundError('Prompt', promptId);
  }

  return prompt;
}

/**
 * List user's prompts with filtering
 */
export async function listPrompts(
  userId: string,
  options: {
    category?: string;
    visibility?: Visibility;
    tags?: string[];
    search?: string;
    limit?: number;
    offset?: number;
  } = {}
): Promise<{ prompts: any[]; total: number }> {
  const {
    category,
    visibility = 'PRIVATE',
    tags,
    search,
    limit = 20,
    offset = 0,
  } = options;

  const where: any = {
    userId,
    ...(category && { category }),
    ...(visibility && { visibility }),
  };

  // Search in name and description
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
    ] as any;
  }

  // Filter by tags
  if (tags && tags.length > 0) {
    where.tags = { hasSome: tags };
  }

  const [prompts, total] = await Promise.all([
    prisma.prompt.findMany({
      where,
      include: { currentVersion: true },
      orderBy: { updatedAt: 'desc' },
      take: limit,
      skip: offset,
    }),
    prisma.prompt.count({ where }),
  ]);

  return { prompts, total };
}

/**
 * Update prompt metadata
 */
export async function updatePrompt(
  promptId: string,
  userId: string,
  updates: Partial<PromptInput>
): Promise<any> {
  const prompt = await getPrompt(promptId, userId);

  if (prompt.userId !== userId) {
    throw new Error('Unauthorized');
  }

  const updated = await prisma.prompt.update({
    where: { id: promptId },
    data: {
      ...(updates.name && { name: updates.name }),
      ...(updates.description && { description: updates.description }),
      ...(updates.category && { category: updates.category }),
      ...(updates.visibility && { visibility: updates.visibility }),
      ...(updates.tags && { tags: updates.tags }),
    },
    include: { currentVersion: true },
  });

  return updated;
}

/**
 * Delete prompt and all versions
 */
export async function deletePrompt(promptId: string, userId: string): Promise<void> {
  const prompt = await getPrompt(promptId, userId);

  if (prompt.userId !== userId) {
    throw new Error('Unauthorized');
  }

  await prisma.prompt.delete({
    where: { id: promptId },
  });
}

// ============================================================================
// VERSION MANAGEMENT
// ============================================================================

/**
 * Create new prompt version
 */
export async function createPromptVersion(
  userId: string,
  promptId: string,
  versionData: {
    content: string;
    systemPrompt?: string;
    userPrompt: string;
    config: PromptConfig;
    variables?: PromptVariable[];
  }
): Promise<any> {
  const prompt = await getPrompt(promptId, userId);

  if (prompt.userId !== userId) {
    throw new Error('Unauthorized');
  }

  // Get next version number
  const latestVersion = await prisma.promptVersion.findFirst({
    where: { promptId },
    orderBy: { version: 'desc' },
  });

  const nextVersion = (latestVersion?.version || 0) + 1;

  // Create version
  const version = await prisma.promptVersion.create({
    data: {
      promptId,
      version: nextVersion,
      content: versionData.content,
      systemPrompt: versionData.systemPrompt,
      userPrompt: versionData.userPrompt,
      model: versionData.config.model,
      temperature: versionData.config.temperature,
      maxTokens: versionData.config.maxTokens,
      topP: versionData.config.topP,
      topK: versionData.config.topK,
      frequencyPenalty: versionData.config.frequencyPenalty,
      presencePenalty: versionData.config.presencePenalty,
      stopSequences: versionData.config.stopSequences || [],
      tools: versionData.config.tools || [],
      createdBy: userId,
    },
    select: {
      id: true,
      version: true,
      content: true,
      systemPrompt: true,
      userPrompt: true,
      model: true,
      temperature: true,
      maxTokens: true,
      createdAt: true,
      createdByUser: { select: { username: true } },
    },
  });

  // Create variables if provided
  if (versionData.variables && versionData.variables.length > 0) {
    await prisma.promptVariable.createMany({
      data: versionData.variables.map(v => ({
        promptId,
        versionId: version.id,
        name: v.name,
        type: v.type,
        description: v.description,
        required: v.required,
        defaultValue: v.defaultValue ? JSON.stringify(v.defaultValue) : null,
      })),
    });
  }

  return version;
}

/**
 * Get specific version
 */
export async function getPromptVersion(versionId: string): Promise<any> {
  const version = await prisma.promptVersion.findUnique({
    where: { id: versionId },
    include: {
      variables: true,
      prompt: { select: { id: true, name: true, userId: true } },
    },
  });

  if (!version) {
    throw new NotFoundError('Prompt version', versionId);
  }

  return version;
}

/**
 * Get version history
 */
export async function getVersionHistory(
  promptId: string,
  limit: number = 10
): Promise<any[]> {
  return prisma.promptVersion.findMany({
    where: { promptId },
    orderBy: { version: 'desc' },
    take: limit,
    select: {
      id: true,
      version: true,
      model: true,
      temperature: true,
      maxTokens: true,
      createdAt: true,
      isPublished: true,
      createdByUser: { select: { username: true } },
    },
  });
}

/**
 * Publish a version
 */
export async function publishVersion(
  versionId: string,
  userId: string
): Promise<any> {
  const version = await getPromptVersion(versionId);

  // Check authorization
  const prompt = await getPrompt(version.prompt.id, userId);
  if (prompt.userId !== userId) {
    throw new Error('Unauthorized');
  }

  // Publish version
  const published = await prisma.promptVersion.update({
    where: { id: versionId },
    data: {
      isPublished: true,
      publishedAt: new Date(),
    },
  });

  // Update prompt's current version
  await prisma.prompt.update({
    where: { id: version.prompt.id },
    data: { currentVersionId: versionId, isPublished: true },
  });

  return published;
}

/**
 * Compare two versions
 */
export async function compareVersions(
  versionId1: string,
  versionId2: string
): Promise<{ version1: any; version2: any; differences: any }> {
  const v1 = await getPromptVersion(versionId1);
  const v2 = await getPromptVersion(versionId2);

  if (v1.prompt.id !== v2.prompt.id) {
    throw new ValidationError('Cannot compare versions from different prompts');
  }

  const differences = {
    model: v1.model !== v2.model,
    temperature: v1.temperature !== v2.temperature,
    maxTokens: v1.maxTokens !== v2.maxTokens,
    content: v1.content !== v2.content,
    systemPrompt: v1.systemPrompt !== v2.systemPrompt,
    userPrompt: v1.userPrompt !== v2.userPrompt,
  };

  return {
    version1: v1,
    version2: v2,
    differences,
  };
}

// ============================================================================
// VARIABLES MANAGEMENT
// ============================================================================

/**
 * Add variable to prompt version
 */
export async function addVariable(
  versionId: string,
  variable: PromptVariable
): Promise<any> {
  return prisma.promptVariable.create({
    data: {
      versionId,
      name: variable.name,
      type: variable.type,
      description: variable.description,
      required: variable.required,
      defaultValue: variable.defaultValue ? JSON.stringify(variable.defaultValue) : null,
      promptId: '', // Will be set by the foreign key relationship
    },
  });
}

/**
 * Get prompt variables
 */
export async function getPromptVariables(versionId: string): Promise<any[]> {
  return prisma.promptVariable.findMany({
    where: { versionId },
  });
}

// ============================================================================
// SEARCH & DISCOVERY
// ============================================================================

/**
 * Search prompts by query
 */
export async function searchPrompts(
  query: string,
  options: { limit?: number; offset?: number } = {}
): Promise<{ results: any[]; total: number }> {
  const { limit = 20, offset = 0 } = options;

  // Search in public prompts
  const where: any = {
    visibility: 'PUBLIC',
    OR: [
      { name: { contains: query, mode: 'insensitive' } },
      { description: { contains: query, mode: 'insensitive' } },
    ],
  };

  const [results, total] = await Promise.all([
    prisma.prompt.findMany({
      where,
      include: { currentVersion: true },
      orderBy: { updatedAt: 'desc' },
      take: limit,
      skip: offset,
    }),
    prisma.prompt.count({ where }),
  ]);

  return { results, total };
}

/**
 * Get trending prompts
 */
export async function getTrendingPrompts(limit: number = 10): Promise<any[]> {
  return prisma.prompt.findMany({
    where: { visibility: 'PUBLIC', isPublished: true },
    include: { currentVersion: true },
    orderBy: { createdAt: 'desc' },
    take: limit,
  });
}

export default {
  createPrompt,
  getPrompt,
  listPrompts,
  updatePrompt,
  deletePrompt,
  createPromptVersion,
  getPromptVersion,
  getVersionHistory,
  publishVersion,
  compareVersions,
  addVariable,
  getPromptVariables,
  searchPrompts,
  getTrendingPrompts,
};
