/**
 * GET /api/agents
 * List user's agents
 * 
 * POST /api/agents
 * Create new agent
 */

import { NextRequest, NextResponse } from 'next/server';
import { protectRoute } from '@/lib/middleware';
import { successResponse, errorResponse, paginatedResponse, validationErrorResponse } from '@/lib/response';
import { createAgent, listAgents } from '@/lib/services/agent-service';

/**
 * GET /api/agents
 */
export async function GET(request: NextRequest) {
  try {
    const auth = await protectRoute(request);
    if (!auth.valid) return auth.response;

    const userId = auth.userId!;
    const searchParams = request.nextUrl.searchParams;

    const type = searchParams.get('type') || undefined;
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100);
    const offset = (page - 1) * limit;

    const { agents, total } = await listAgents(userId, { type, limit, offset });

    return NextResponse.json(
      paginatedResponse(agents, total, page, limit),
      { status: 200 }
    );
  } catch (error) {
    console.error('[Agents] List error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}

/**
 * POST /api/agents
 */
export async function POST(request: NextRequest) {
  try {
    const auth = await protectRoute(request);
    if (!auth.valid) return auth.response;

    const userId = auth.userId!;
    const body = await request.json();

    const errors: Record<string, string> = {};

    if (!body.name) errors.name = 'Agent name is required';
    if (!body.promptId) errors.promptId = 'Prompt ID is required';

    if (Object.keys(errors).length > 0) {
      const { response, statusCode } = validationErrorResponse(errors);
      return NextResponse.json(response, { status: statusCode });
    }

    const agent = await createAgent(userId, body);

    return NextResponse.json(successResponse(agent), { status: 201 });
  } catch (error) {
    console.error('[Agents] Create error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}
