/**
 * POST /api/auth/logout
 * Logout user and invalidate session
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { extractTokenFromHeader, verifyToken } from '@/lib/auth-utils';
import { successResponse, errorResponse } from '@/lib/response';
import { UnauthorizedError } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    // Extract token from Authorization header
    const authHeader = request.headers.get('authorization') || undefined;
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      const { response, statusCode } = errorResponse(
        new UnauthorizedError('No token provided'),
        401
      );
      return NextResponse.json(response, { status: statusCode });
    }

    // Verify token
    const verification = verifyToken(token);
    if (!verification.valid) {
      const { response, statusCode } = errorResponse(
        new UnauthorizedError(verification.error),
        401
      );
      return NextResponse.json(response, { status: statusCode });
    }

    const userId = verification.payload.sub;

    // Find and invalidate session
    const session = await prisma.session.findUnique({
      where: { token },
    });

    if (session) {
      await prisma.session.update({
        where: { token },
        data: { isActive: false },
      });

      // Log audit event
      await prisma.auditLog.create({
        data: {
          userId,
          action: 'LOGOUT',
          resource: 'AUTH',
          resourceId: userId,
          ipAddress: request.headers.get('x-forwarded-for') || undefined,
          userAgent: request.headers.get('user-agent') || undefined,
        },
      });
    }

    return NextResponse.json(successResponse({ message: 'Logged out successfully' }), {
      status: 200,
    });
  } catch (error) {
    console.error('[Auth] Logout error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}
