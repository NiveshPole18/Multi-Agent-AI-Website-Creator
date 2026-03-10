/**
 * GET /api/users/api-keys
 * List user's API keys
 * 
 * POST /api/users/api-keys
 * Create new API key
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { verifyToken, extractTokenFromHeader, generateApiKey, hashApiKey } from '@/lib/auth-utils';
import { successResponse, errorResponse, validationErrorResponse } from '@/lib/response';
import { UnauthorizedError } from '@/lib/types';

/**
 * GET /api/users/api-keys
 * List all API keys for current user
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

    // Fetch API keys
    const apiKeys = await prisma.apiKey.findMany({
      where: { userId },
      select: {
        id: true,
        name: true,
        key: true,
        lastUsed: true,
        isActive: true,
        expiresAt: true,
        createdAt: true,
      },
    });

    return NextResponse.json(successResponse({ apiKeys }), { status: 200 });
  } catch (error) {
    console.error('[API Keys] Get list error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}

/**
 * POST /api/users/api-keys
 * Create a new API key
 */
export async function POST(request: NextRequest) {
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
    const { name, expiresAt, scopes, rateLimit } = body;

    // Validation
    const errors: Record<string, string> = {};

    if (!name || name.trim().length === 0) {
      errors.name = 'API key name is required';
    } else if (name.length > 100) {
      errors.name = 'API key name must be less than 100 characters';
    }

    if (Object.keys(errors).length > 0) {
      const { response, statusCode } = validationErrorResponse(errors);
      return NextResponse.json(response, { status: statusCode });
    }

    // Generate new API key
    const apiKeyString = generateApiKey();
    const keyHash = hashApiKey(apiKeyString);

    // Create API key record
    const apiKey = await prisma.apiKey.create({
      data: {
        userId,
        name,
        key: apiKeyString,
        keyHash,
        expiresAt: expiresAt ? new Date(expiresAt) : undefined,
        scopes: scopes || [],
        rateLimit: rateLimit || 1000,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        key: true,
        rateLimit: true,
        scopes: true,
        isActive: true,
        expiresAt: true,
        createdAt: true,
      },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId,
        action: 'CREATE_API_KEY',
        resource: 'API_KEY',
        resourceId: apiKey.id,
        ipAddress: request.headers.get('x-forwarded-for') || undefined,
        userAgent: request.headers.get('user-agent') || undefined,
      },
    });

    // Return the plaintext key only once
    return NextResponse.json(
      successResponse({
        apiKey: {
          ...apiKey,
          key: apiKeyString,
        },
        message: 'API key created successfully. Store it safely - it will not be shown again.',
      }),
      { status: 201 }
    );
  } catch (error) {
    console.error('[API Keys] Create error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}
