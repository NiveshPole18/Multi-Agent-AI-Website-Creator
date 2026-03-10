import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { protectRoute } from '@/lib/middleware';
import { successResponse, errorResponse } from '@/lib/response';

export async function POST(request: NextRequest) {
    try {
        const auth = await protectRoute(request);
        if (!auth.valid) return auth.response!;

        const body = await request.json();
        const { name, prompt, detailedPrompt } = body;

        if (!prompt) {
            const { response, statusCode } = errorResponse(new Error('Prompt is required'), 400);
            return NextResponse.json(response, { status: statusCode });
        }

        const project = await prisma.project.create({
            data: {
                userId: auth.userId!,
                name: name || 'Untitled Project',
                prompt,
                detailedPrompt: detailedPrompt || null,
                status: 'ACTIVE',
            },
        });

        return NextResponse.json(
            successResponse({ project }),
            { status: 201 }
        );
    } catch (error: any) {
        console.error('[Projects] Create error:', error);
        const { response, statusCode } = errorResponse(error);
        return NextResponse.json(response, { status: statusCode });
    }
}
