/**
 * GET /api/prompts
 * List user's prompts
 * 
 * POST /api/prompts
 * Create new prompt
 */

import { NextRequest, NextResponse } from 'next/server';
import { protectRoute } from '@/lib/middleware';
import { successResponse, errorResponse, paginatedResponse, validationErrorResponse } from '@/lib/response';
import { createPrompt, listPrompts } from '@/lib/services/prompt-service';

/**
 * GET /api/prompts
 * List user's prompts with filtering
 */
export async function GET(request: NextRequest) {
  try {
    // Protect route
    const auth = await protectRoute(request);
    if (!auth.valid) return auth.response;

    const userId = auth.userId!;
    const searchParams = request.nextUrl.searchParams;

    // Get query parameters
    const category = searchParams.get('category') || undefined;
    const visibility = (searchParams.get('visibility') || 'PRIVATE') as any;
    const tags = searchParams.get('tags')?.split(',') || undefined;
    const search = searchParams.get('search') || undefined;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);
    const offset = (page - 1) * limit;

    // List prompts
    const { prompts, total } = await listPrompts(userId, {
      category,
      visibility,
      tags,
      search,
      limit,
      offset,
    });

    return NextResponse.json(
      paginatedResponse(prompts, total, page, limit),
      { status: 200 }
    );
  } catch (error) {
    console.error('[Prompts] List error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}

/**
 * POST /api/prompts
 * Create new prompt
 */
export async function POST(request: NextRequest) {
  try {
    // Protect route
    const auth = await protectRoute(request);
    if (!auth.valid) return auth.response;

    const userId = auth.userId!;
    const body = await request.json();

    // Validation
    const errors: Record<string, string> = {};

    if (!body.name || body.name.trim().length === 0) {
      errors.name = 'Prompt name is required';
    }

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

    // Create prompt
    const prompt = await createPrompt(userId, body);

    return NextResponse.json(successResponse(prompt), { status: 201 });
  } catch (error) {
    console.error('[Prompts] Create error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}
