import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { protectRoute } from '@/lib/middleware';
import { successResponse, errorResponse } from '@/lib/response';
import { websiteAgentService } from '@/lib/services/website-agent-service';

export const maxDuration = 300; // 5 minutes for long AI generations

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

        if (!project || !project.srsContent) {
            const { response, statusCode } = errorResponse(new Error('Project or SRS not found'), 404);
            return NextResponse.json(response, { status: statusCode });
        }

        const srs = JSON.parse(project.srsContent);

        // Run agents SEQUENTIALLY to avoid hammering the Groq rate limit queue
        // (parallel fills the queue simultaneously, making all 3 fail or only 1 succeed)
        const agentTypes: ('MONOLITHIC' | 'MICROSERVICES' | 'SERVERLESS')[] = [
            'MONOLITHIC',
            'MICROSERVICES',
            'SERVERLESS'
        ];

        const results = [];
        for (const type of agentTypes) {
            console.log(`[API] Starting generation for ${type}...`);
            try {
                const result = await websiteAgentService.generate(type, srs);
                console.log(`[API] Generation finished for ${type}. Now saving to DB...`);

                const saved = await prisma.agentOutput.upsert({
                    where: {
                        projectId_agentType: {
                            projectId,
                            agentType: type
                        }
                    },
                    update: {
                        architecture: result.architecture,
                        fileTree: result.fileTree,
                        files: result.files,
                        envTemplate: result.envTemplate,
                        dockerfile: result.dockerfile,
                        readme: result.readme,
                    },
                    create: {
                        projectId,
                        agentType: type,
                        architecture: result.architecture,
                        fileTree: result.fileTree,
                        files: result.files,
                        envTemplate: result.envTemplate,
                        dockerfile: result.dockerfile,
                        readme: result.readme,
                    }
                });

                results.push(saved);
                console.log(`[API] ${type} successfully saved to DB. Files: ${Object.keys(result.files).length}`);
            } catch (genError: any) {
                console.error(`[API] Error during ${type} generation:`, genError.message);
                throw genError;
            }
        }

        return NextResponse.json(
            successResponse({ outputs: results }),
            { status: 200 }
        );
    } catch (error: any) {
        console.error('[Agents] Generation error:', error);
        const { response, statusCode } = errorResponse(error);
        return NextResponse.json(response, { status: statusCode });
    }
}
