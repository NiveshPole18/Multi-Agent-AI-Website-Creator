import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { protectRoute } from '@/lib/middleware';
import { successResponse, errorResponse } from '@/lib/response';
import { testingService } from '@/lib/services/testing-service';

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: projectId } = await params;
        const auth = await protectRoute(request);
        const body = await request.json();
        const { agentType } = body;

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

        const report = await testingService.runAllTests(output.files as any, projectId);

        // Store test report (Assume a field exists or store in meta)
        await prisma.agentOutput.update({
            where: { id: output.id },
            data: {
                // metadata: { ...(output.metadata as any), testReport: report }
            }
        });

        return NextResponse.json(
            successResponse({ report }),
            { status: 200 }
        );
    } catch (error: any) {
        console.error('[Testing] Run tests error:', error);
        const { response, statusCode } = errorResponse(error);
        return NextResponse.json(response, { status: statusCode });
    }
}
