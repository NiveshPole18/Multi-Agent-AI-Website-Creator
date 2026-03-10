/**
 * POST /api/agents/[agentId]/execute
 * Execute an agent
 */

import { NextRequest, NextResponse } from 'next/server';
import { protectRoute } from '@/lib/middleware';
import { successResponse, errorResponse } from '@/lib/response';
import { executeAgent } from '@/lib/services/agent-service';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ agentId: string }> }
) {
  try {
    const { agentId } = await params;
    const auth = await protectRoute(request);

    const body = await request.json();

    const result = await executeAgent(agentId, {
      agentId: agentId,
      input: body.input || {},
      variables: body.variables,
      maxRetries: body.maxRetries,
    });

    return NextResponse.json(successResponse(result), { status: 200 });
  } catch (error) {
    console.error('[Agent Execute] Error:', error);
    const { response, statusCode } = errorResponse(error as Error);
    return NextResponse.json(response, { status: statusCode });
  }
}
