import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { protectRoute } from '@/lib/middleware';
import { successResponse, errorResponse } from '@/lib/response';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: projectId } = await params;
        const auth = await protectRoute(request);
        const project = await prisma.project.findUnique({
            where: { id: projectId, userId: auth.userId },
        });

        if (!project) {
            const { response, statusCode } = errorResponse(new Error('Project not found'), 404);
            return NextResponse.json(response, { status: statusCode });
        }

        const outputs = await prisma.agentOutput.findMany({
            where: { projectId },
        });

        return NextResponse.json(
            successResponse({ outputs }),
            { status: 200 }
        );
    } catch (error: any) {
        console.error('[Agents] Fetch outputs error:', error);
        const { response, statusCode } = errorResponse(error);
        return NextResponse.json(response, { status: statusCode });
    }
}
