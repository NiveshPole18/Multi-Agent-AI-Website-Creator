/**
 * GET /api/users/profile
 * Get current user profile
 * 
 * PUT /api/users/profile
 * Update current user profile
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth-utils';
import { successResponse, errorResponse } from '@/lib/response';
import { UnauthorizedError, NotFoundError } from '@/lib/types';

/**
 * GET /api/users/profile
 * Retrieve current user's profile
 */
export async function GET(request: NextRequest) {
  try {
    // Extract and verify token
    const authHeader = request.headers.get('authorization') || undefined;
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      const { response, statusCode } = errorResponse(
        new UnauthorizedError('No authentication token provided'),
        401
      );
      return NextResponse.json(response, { status: statusCode });
    }

    const verification = verifyToken(token);
    if (!verification.valid) {
      const { response, statusCode } = errorResponse(
        new UnauthorizedError(verification.error),
        401
      );
      return NextResponse.json(response, { status: statusCode });
    }

    const userId = verification.payload.sub;

    // Fetch user profile
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
        organization: true,
        role: true,
        status: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      const { response, statusCode } = errorResponse(
        new NotFoundError('User', userId),
        404
      );
      return NextResponse.json(response, { status: statusCode });
    }

    return NextResponse.json(successResponse({ user }), { status: 200 });
  } catch (error) {
    console.error('[Users] Get profile error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}

/**
 * PUT /api/users/profile
 * Update current user's profile
 */
export async function PUT(request: NextRequest) {
  try {
    // Extract and verify token
    const authHeader = request.headers.get('authorization') || undefined;
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      const { response, statusCode } = errorResponse(
        new UnauthorizedError('No authentication token provided'),
        401
      );
      return NextResponse.json(response, { status: statusCode });
    }

    const verification = verifyToken(token);
    if (!verification.valid) {
      const { response, statusCode } = errorResponse(
        new UnauthorizedError(verification.error),
        401
      );
      return NextResponse.json(response, { status: statusCode });
    }

    const userId = verification.payload.sub;
    const body = await request.json();

    // Allowed fields to update
    const { displayName, avatarUrl, bio, organization } = body;

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(displayName !== undefined && { displayName }),
        ...(avatarUrl !== undefined && { avatarUrl }),
        ...(bio !== undefined && { bio }),
        ...(organization !== undefined && { organization }),
      },
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        bio: true,
        organization: true,
        role: true,
        status: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId,
        action: 'UPDATE_PROFILE',
        resource: 'USER',
        resourceId: userId,
        changes: {
          displayName,
          avatarUrl,
          bio,
          organization,
        },
        ipAddress: request.headers.get('x-forwarded-for') || undefined,
        userAgent: request.headers.get('user-agent') || undefined,
      },
    });

    return NextResponse.json(successResponse({ user: updatedUser }), { status: 200 });
  } catch (error) {
    console.error('[Users] Update profile error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}
