import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { protectRoute } from '@/lib/middleware';
import { successResponse, errorResponse } from '@/lib/response';

export async function GET(request: NextRequest) {
    try {
        const auth = await protectRoute(request);
        if (!auth.valid) return auth.response!;

        const projects = await prisma.project.findMany({
            where: { userId: auth.userId },
            orderBy: { createdAt: 'desc' },
            include: {
                _count: {
                    select: { agentOutputs: true }
                }
            }
        });

        return NextResponse.json(
            successResponse({ projects }),
            { status: 200 }
        );
    } catch (error) {
        console.error('[Projects] Fetch error:', error);
        const { response, statusCode } = errorResponse(error);
        return NextResponse.json(response, { status: statusCode });
    }
}
