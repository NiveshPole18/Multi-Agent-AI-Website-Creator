/**
 * POST /api/auth/register
 * Register a new user account
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  hashPassword,
  validatePasswordStrength,
  generateSessionToken,
  validateEmail,
  validateUsername,
  generateTokens,
} from '@/lib/auth-utils';
import { successResponse, errorResponse, validationErrorResponse } from '@/lib/response';
import { ValidationError } from '@/lib/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, username, password, displayName } = body;

    // Validation
    const errors: Record<string, string> = {};

    if (!email) {
      errors.email = 'Email is required';
    } else if (!validateEmail(email)) {
      errors.email = 'Invalid email format';
    }

    if (!username) {
      errors.username = 'Username is required';
    } else if (!validateUsername(username)) {
      errors.username = 'Username must be 3-20 alphanumeric characters';
    }

    if (!password) {
      errors.password = 'Password is required';
    } else {
      const passwordValidation = validatePasswordStrength(password);
      if (!passwordValidation.valid) {
        errors.password = passwordValidation.errors.join('; ');
      }
    }

    if (Object.keys(errors).length > 0) {
      console.log('[Auth] Registration validation failed:', errors);
      const { response, statusCode } = validationErrorResponse(errors);
      return NextResponse.json(response, { status: statusCode });
    }

    // Check if user exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
    });

    if (existingUser) {
      const { response, statusCode } = errorResponse(
        new ValidationError('User already exists with this email or username'),
        409
      );
      return NextResponse.json(response, { status: statusCode });
    }

    // Hash password
    const passwordHash = await hashPassword(password);

    // Create user
    const user = await prisma.user.create({
      data: {
        email,
        username,
        passwordHash,
        displayName,
        emailVerificationToken: generateSessionToken(),
      },
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        role: true,
        createdAt: true,
      },
    });

    // Generate tokens
    const tokens = generateTokens(user.id, user.email);

    // Create session
    await prisma.session.create({
      data: {
        userId: user.id,
        token: tokens.accessToken,
        expiresAt: new Date(Date.now() + tokens.expiresIn * 1000),
        ipAddress: request.headers.get('x-forwarded-for') || undefined,
        userAgent: request.headers.get('user-agent') || undefined,
      },
    });

    const response = successResponse({
      user,
      tokens,
    });

    return NextResponse.json(response, { status: 201 });
  } catch (error: any) {
    console.error('[Auth] Registration error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}
