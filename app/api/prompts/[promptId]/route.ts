/**
 * GET /api/prompts/[promptId]
 * Get single prompt
 * 
 * PUT /api/prompts/[promptId]
 * Update prompt
 * 
 * DELETE /api/prompts/[promptId]
 * Delete prompt
 */

import { NextRequest, NextResponse } from 'next/server';
import { protectRoute } from '@/lib/middleware';
import { successResponse, errorResponse, validationErrorResponse } from '@/lib/response';
import { getPrompt, updatePrompt, deletePrompt } from '@/lib/services/prompt-service';

/**
 * GET /api/prompts/[promptId]
 * Retrieve single prompt
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ promptId: string }> }
) {
  try {
    const { promptId } = await params;
    const auth = await protectRoute(request);
    if (!auth.valid) return auth.response;

    const prompt = await getPrompt(promptId, auth.userId);

    return NextResponse.json(successResponse(prompt), { status: 200 });
  } catch (error) {
    console.error('[Prompts] Get error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}

/**
 * PUT /api/prompts/[promptId]
 * Update prompt metadata
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ promptId: string }> }
) {
  try {
    const { promptId } = await params;
    const auth = await protectRoute(request);
    if (!auth.valid) return auth.response;

    const userId = auth.userId!;
    const body = await request.json();

    // Validate updates
    const errors: Record<string, string> = {};

    if (body.name && body.name.trim().length === 0) {
      errors.name = 'Prompt name cannot be empty';
    }

    if (body.visibility && !['PRIVATE', 'TEAM', 'PUBLIC'].includes(body.visibility)) {
      errors.visibility = 'Invalid visibility value';
    }

    if (Object.keys(errors).length > 0) {
      const { response, statusCode } = validationErrorResponse(errors);
      return NextResponse.json(response, { status: statusCode });
    }

    // Update prompt
    const prompt = await updatePrompt(promptId, userId, body);

    return NextResponse.json(successResponse(prompt), { status: 200 });
  } catch (error) {
    console.error('[Prompts] Update error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}

/**
 * DELETE /api/prompts/[promptId]
 * Delete prompt and all versions
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ promptId: string }> }
) {
  try {
    const { promptId } = await params;
    const auth = await protectRoute(request);
    if (!auth.valid) return auth.response;

    const userId = auth.userId!;

    // Delete prompt
    await deletePrompt(promptId, userId);

    return NextResponse.json(
      successResponse({ message: 'Prompt deleted successfully' }),
      { status: 200 }
    );
  } catch (error: any) {
    console.error('[Prompts] Get error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}
