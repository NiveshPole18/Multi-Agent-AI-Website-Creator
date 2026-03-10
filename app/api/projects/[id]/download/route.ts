import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { protectRoute } from '@/lib/middleware';
import { errorResponse } from '@/lib/response';
import { downloadService } from '@/lib/services/download-service';

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: projectId } = await params;
        const auth = await protectRoute(request);
        const url = new URL(request.url);
        const agentType = url.searchParams.get('agentType') || 'MONOLITHIC';

        const output = await prisma.agentOutput.findUnique({
            where: {
                projectId_agentType: {
                    projectId,
                    agentType: agentType as any
                }
            }
        });

        if (!output) {
            const { response, statusCode } = errorResponse(new Error('Agent output not found'), 404);
            return NextResponse.json(response, { status: statusCode });
        }

        const zipBuffer = await downloadService.generateProjectBundle(
            output.files as any,
            projectId,
            agentType
        );

        return new NextResponse(zipBuffer as any, {
            status: 200,
            headers: {
                'Content-Type': 'application/zip',
                'Content-Disposition': `attachment; filename="${projectId}_${agentType}.zip"`,
            },
        });
    } catch (error: any) {
        console.error('[Download] Error:', error);
        const { response, statusCode } = errorResponse(error);
        return NextResponse.json(response, { status: statusCode });
    }
}
