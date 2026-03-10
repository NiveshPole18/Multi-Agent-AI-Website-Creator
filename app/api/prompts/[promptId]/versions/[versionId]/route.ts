/**
 * GET /api/prompts/[promptId]/versions/[versionId]
 * Get specific version
 * 
 * POST /api/prompts/[promptId]/versions/[versionId]/publish
 * Publish version
 */

import { NextRequest, NextResponse } from 'next/server';
import { protectRoute } from '@/lib/middleware';
import { successResponse, errorResponse } from '@/lib/response';
import { getPromptVersion, publishVersion, compareVersions } from '@/lib/services/prompt-service';

/**
 * GET /api/prompts/[promptId]/versions/[versionId]
 * Get specific version details
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ promptId: string; versionId: string }> }
) {
  try {
    const { versionId } = await params;
    const auth = await protectRoute(request);
    if (!auth.valid) return auth.response;

    // Check if comparing with another version
    const compareWithId = request.nextUrl.searchParams.get('compareWith');

    if (compareWithId) {
      // Compare two versions
      const comparison = await compareVersions(versionId, compareWithId);
      return NextResponse.json(successResponse(comparison), { status: 200 });
    }

    // Get single version
    const version = await getPromptVersion(versionId);

    // Verify access
    if (version.prompt.userId !== auth.userId) {
      const { response, statusCode } = errorResponse(new Error('Unauthorized'), 403);
      return NextResponse.json(response, { status: statusCode });
    }

    return NextResponse.json(successResponse(version), { status: 200 });
  } catch (error: any) {
    console.error('[Version Detail] Get error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}

/**
 * POST /api/prompts/[promptId]/versions/[versionId]/publish
 * Publish specific version
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ promptId: string; versionId: string }> }
) {
  try {
    const { versionId } = await params;
    const auth = await protectRoute(request);
    if (!auth.valid) return auth.response;

    const userId = auth.userId!;

    // Publish version
    const published = await publishVersion(versionId, userId);

    return NextResponse.json(
      successResponse({
        version: published,
        message: 'Version published successfully',
      }),
      { status: 200 }
    );
  } catch (error: any) {
    console.error('[Version Publish] Error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}
