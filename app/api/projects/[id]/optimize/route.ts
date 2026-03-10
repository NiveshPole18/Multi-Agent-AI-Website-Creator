import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { protectRoute } from '@/lib/middleware';
import { successResponse, errorResponse } from '@/lib/response';
import { optimizationService } from '@/lib/services/optimization-service';

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: projectId } = await params;
        const auth = await protectRoute(request);
        const body = await request.json();
        const { agentType, issues } = body;

        const output = await prisma.agentOutput.findUnique({
            where: {
                projectId_agentType: {
                    projectId,
                    agentType: agentType || 'MONOLITHIC'
                }
            }
        });

        if (!output) {
            const { response, statusCode } = errorResponse(new Error('Agent output not found'), 404);
            return NextResponse.json(response, { status: statusCode });
        }

        const optimizedFiles = await optimizationService.optimize(
            output.files as any,
            issues || ['General code cleanup', 'Performance optimization', 'Accessibility fixes']
        );

        // Update agent output with optimized code
        await prisma.agentOutput.update({
            where: { id: output.id },
            data: {
                files: optimizedFiles,
            },
        });

        return NextResponse.json(
            successResponse({ files: optimizedFiles }),
            { status: 200 }
        );
    } catch (error: any) {
        console.error('[Optimization] Run error:', error);
        const { response, statusCode } = errorResponse(error);
        return NextResponse.json(response, { status: statusCode });
    }
}
