/**
 * POST /api/auth/login
 * Authenticate user and create session
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  comparePassword,
  generateTokens,
  validateEmail,
} from '@/lib/auth-utils';
import { successResponse, errorResponse, validationErrorResponse } from '@/lib/response';
import { UnauthorizedError } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    // Validation
    const errors: Record<string, string> = {};

    if (!email) {
      errors.email = 'Email is required';
    } else if (!validateEmail(email)) {
      errors.email = 'Invalid email format';
    }

    if (!password) {
      errors.password = 'Password is required';
    }

    if (Object.keys(errors).length > 0) {
      const { response, statusCode } = validationErrorResponse(errors);
      return NextResponse.json(response, { status: statusCode });
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        passwordHash: true,
        role: true,
        status: true,
        emailVerified: true,
      },
    });

    if (!user) {
      const { response, statusCode } = errorResponse(
        new UnauthorizedError('Invalid email or password'),
        401
      );
      return NextResponse.json(response, { status: statusCode });
    }

    // Check user status
    if (user.status !== 'ACTIVE') {
      const { response, statusCode } = errorResponse(
        new UnauthorizedError(`Account is ${user.status.toLowerCase()}`),
        403
      );
      return NextResponse.json(response, { status: statusCode });
    }

    // Verify password
    const passwordValid = await comparePassword(password, user.passwordHash);

    if (!passwordValid) {
      const { response, statusCode } = errorResponse(
        new UnauthorizedError('Invalid email or password'),
        401
      );
      return NextResponse.json(response, { status: statusCode });
    }

    // Generate tokens
    const tokens = generateTokens(user.id, user.email);

    // Create session
    const session = await prisma.session.create({
      data: {
        userId: user.id,
        token: tokens.accessToken,
        expiresAt: new Date(Date.now() + tokens.expiresIn * 1000),
        ipAddress: request.headers.get('x-forwarded-for') || undefined,
        userAgent: request.headers.get('user-agent') || undefined,
      },
    });

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: 'LOGIN',
        resource: 'AUTH',
        resourceId: user.id,
        ipAddress: request.headers.get('x-forwarded-for') || undefined,
        userAgent: request.headers.get('user-agent') || undefined,
      },
    });

    const response = successResponse({
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
        emailVerified: user.emailVerified,
      },
      tokens,
    });

    return NextResponse.json(response, { status: 200 });
  } catch (error: any) {
    console.error('[Auth] Login error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}
