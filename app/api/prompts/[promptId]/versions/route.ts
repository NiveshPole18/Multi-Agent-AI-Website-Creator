/**
 * GET /api/prompts/[promptId]/versions
 * Get version history
 * 
 * POST /api/prompts/[promptId]/versions
 * Create new version
 */

import { NextRequest, NextResponse } from 'next/server';
import { protectRoute } from '@/lib/middleware';
import { successResponse, errorResponse, validationErrorResponse } from '@/lib/response';
import {
  getPrompt,
  createPromptVersion,
  getVersionHistory,
} from '@/lib/services/prompt-service';

/**
 * GET /api/prompts/[promptId]/versions
 * Get version history
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ promptId: string }> }
) {
  try {
    const { promptId } = await params;
    const auth = await protectRoute(request);
    if (!auth.valid) return auth.response;

    const limit = Math.min(parseInt(request.nextUrl.searchParams.get('limit') || '10', 10), 50);

    // Verify prompt exists and user has access
    await getPrompt(promptId, auth.userId);

    // Get version history
    const versions = await getVersionHistory(promptId, limit);

    return NextResponse.json(successResponse({ versions }), { status: 200 });
  } catch (error: any) {
    console.error('[Prompt Versions] Get history error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}

/**
 * POST /api/prompts/[promptId]/versions
 * Create new version
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ promptId: string }> }
) {
  try {
    const { promptId } = await params;
    const auth = await protectRoute(request);
    if (!auth.valid) return auth.response;

    const userId = auth.userId!;
    const body = await request.json();

    // Verify prompt exists and user has access
    const prompt = await getPrompt(promptId, userId);

    if (prompt.userId !== userId) {
      const { response, statusCode } = errorResponse(new Error('Unauthorized'), 403);
      return NextResponse.json(response, { status: statusCode });
    }

    // Validation
    const errors: Record<string, string> = {};

    if (!body.userPrompt || body.userPrompt.trim().length === 0) {
      errors.userPrompt = 'Prompt content is required';
    }

    if (!body.config) {
      errors.config = 'Configuration is required';
    } else {
      if (!body.config.model) errors['config.model'] = 'Model is required';
      if (body.config.temperature === undefined) errors['config.temperature'] = 'Temperature is required';
      if (!body.config.maxTokens) errors['config.maxTokens'] = 'Max tokens is required';
    }

    if (Object.keys(errors).length > 0) {
      const { response, statusCode } = validationErrorResponse(errors);
      return NextResponse.json(response, { status: statusCode });
    }

    // Create new version
    const version = await createPromptVersion(userId, promptId, {
      content: body.userPrompt,
      systemPrompt: body.systemPrompt,
      userPrompt: body.userPrompt,
      config: body.config,
      variables: body.variables,
    });

    return NextResponse.json(successResponse(version), { status: 201 });
  } catch (error: any) {
    console.error('[Prompt Versions] Create error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}
