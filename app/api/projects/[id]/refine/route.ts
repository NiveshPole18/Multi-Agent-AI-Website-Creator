import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { protectRoute } from '@/lib/middleware';
import { successResponse, errorResponse } from '@/lib/response';
import { websiteAgentService } from '@/lib/services/website-agent-service';

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id: projectId } = await params;
        const auth = await protectRoute(request);
        const { message, agentType, targetFile } = await request.json();

        const output = await prisma.agentOutput.findUnique({
            where: { projectId_agentType: { projectId, agentType } }
        });

        if (!output) {
            const { response, statusCode } = errorResponse(new Error('No generated output found for this architecture'), 404);
            return NextResponse.json(response, { status: statusCode });
        }

        const existingFiles = output.files as Record<string, string>;

        // Get AI to refine the files based on chat message
        const updatedFiles = await websiteAgentService.refineWithChat(
            agentType,
            existingFiles,
            message,
            targetFile
        );

        // Merge updated files into existing files
        const mergedFiles = { ...existingFiles, ...updatedFiles };

        // Save back to DB
        await prisma.agentOutput.update({
            where: { projectId_agentType: { projectId, agentType } },
            data: { files: mergedFiles }
        });

        return NextResponse.json(
            successResponse({ files: mergedFiles, updatedFiles }),
            { status: 200 }
        );
    } catch (error: any) {
        console.error('[Chat Refine] Error:', error);
        const { response, statusCode } = errorResponse(error);
        return NextResponse.json(response, { status: statusCode });
    }
}
