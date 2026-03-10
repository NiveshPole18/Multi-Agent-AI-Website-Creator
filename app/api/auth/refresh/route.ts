/**
 * POST /api/auth/refresh
 * Refresh JWT token using refresh token
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyToken, generateTokens, extractTokenFromHeader } from '@/lib/auth-utils';
import { successResponse, errorResponse } from '@/lib/response';
import { UnauthorizedError } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { refreshToken } = body;

    if (!refreshToken) {
      const { response, statusCode } = errorResponse(
        new UnauthorizedError('Refresh token is required'),
        401
      );
      return NextResponse.json(response, { status: statusCode });
    }

    // Verify refresh token
    const verification = verifyToken(refreshToken);
    if (!verification.valid) {
      const { response, statusCode } = errorResponse(
        new UnauthorizedError('Invalid or expired refresh token'),
        401
      );
      return NextResponse.json(response, { status: statusCode });
    }

    const userId = verification.payload.sub;
    const email = verification.payload.email;

    // Verify user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, status: true },
    });

    if (!user || user.status !== 'ACTIVE') {
      const { response, statusCode } = errorResponse(
        new UnauthorizedError('User account is not active'),
        403
      );
      return NextResponse.json(response, { status: statusCode });
    }

    // Generate new tokens
    const newTokens = generateTokens(userId, email);

    // Update session with new token
    await prisma.session.create({
      data: {
        userId,
        token: newTokens.accessToken,
        expiresAt: new Date(Date.now() + newTokens.expiresIn * 1000),
        ipAddress: request.headers.get('x-forwarded-for') || undefined,
        userAgent: request.headers.get('user-agent') || undefined,
      },
    });

    return NextResponse.json(
      successResponse({
        tokens: newTokens,
      }),
      { status: 200 }
    );
  } catch (error) {
    console.error('[Auth] Token refresh error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}
