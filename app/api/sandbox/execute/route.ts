/**
 * POST /api/sandbox/execute
 * Execute code in sandbox environment
 */

import { NextRequest, NextResponse } from 'next/server';
import { protectRoute } from '@/lib/middleware';
import { successResponse, errorResponse, validationErrorResponse } from '@/lib/response';
import { createSandboxSession, executeSandbox } from '@/lib/services/sandbox-service';

export async function POST(request: NextRequest) {
  try {
    const auth = await protectRoute(request);
    if (!auth.valid) return auth.response;

    const userId = auth.userId!;
    const body = await request.json();

    const errors: Record<string, string> = {};

    if (!body.language) errors.language = 'Language is required';
    if (!body.code) errors.code = 'Code is required';

    if (Object.keys(errors).length > 0) {
      const { response, statusCode } = validationErrorResponse(errors);
      return NextResponse.json(response, { status: statusCode });
    }

    // Create sandbox session
    const session = await createSandboxSession(userId, body.language, body.code);

    // Execute code
    const result = await executeSandbox(session.sessionId, userId, {
      language: body.language,
      code: body.code,
      environment: body.environment,
      timeout: body.timeout,
      files: body.files,
    });

    return NextResponse.json(
      successResponse({
        sessionId: session.sessionId,
        ...result,
      }),
      { status: 200 }
    );
  } catch (error) {
    console.error('[Sandbox] Execute error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}
