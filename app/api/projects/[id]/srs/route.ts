import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { protectRoute } from '@/lib/middleware';
import { successResponse, errorResponse } from '@/lib/response';
import { srsService } from '@/lib/services/srs-service';

export async function POST(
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

        const srs = await srsService.generate(project.prompt, project.detailedPrompt || '');

        // Update project with generated SRS
        await prisma.project.update({
            where: { id: projectId },
            data: {
                srsContent: JSON.stringify(srs),
            },
        });

        return NextResponse.json(
            successResponse({ srs }),
            { status: 200 }
        );
    } catch (error: any) {
        console.error('[Projects] SRS generation error:', error);
        const { response, statusCode } = errorResponse(error);
        return NextResponse.json(response, { status: statusCode });
    }
}
