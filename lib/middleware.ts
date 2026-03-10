/**
 * Authentication and authorization middleware
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, extractTokenFromHeader, verifyApiKey, hashApiKey } from './auth-utils';
import { errorResponse } from './response';
import { UnauthorizedError, ForbiddenError } from './types';
import { prisma } from './db';

// ============================================================================
// AUTHENTICATION MIDDLEWARE
// ============================================================================

export interface AuthenticatedRequest extends NextRequest {
  userId?: string;
  user?: {
    id: string;
    email: string;
    role: string;
    status: string;
  };
}

/**
 * Verify JWT token and extract user information
 */
export async function verifyAuth(request: NextRequest): Promise<{
  valid: boolean;
  userId?: string;
  user?: any;
  error?: string;
}> {
  try {
    // Check for Authorization header
    const authHeader = request.headers.get('authorization') || undefined;
    const token = extractTokenFromHeader(authHeader);

    if (!token) {
      return { valid: false, error: 'No authentication token provided' };
    }

    // Verify JWT token
    const verification = verifyToken(token);
    if (!verification.valid) {
      return { valid: false, error: verification.error };
    }

    const userId = verification.payload.sub;

    // Fetch user from database
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
      },
    });

    if (!user) {
      return { valid: false, error: 'User not found' };
    }

    if (user.status !== 'ACTIVE') {
      return { valid: false, error: 'User account is not active' };
    }

    return {
      valid: true,
      userId: user.id,
      user,
    };
  } catch (error) {
    return {
      valid: false,
      error: error instanceof Error ? error.message : 'Authentication failed',
    };
  }
}

/**
 * Verify API key authentication
 */
export async function verifyApiKeyAuth(request: NextRequest): Promise<{
  valid: boolean;
  userId?: string;
  apiKey?: any;
  error?: string;
}> {
  try {
    // Check for API key in header or query parameter
    const apiKeyString =
      request.headers.get('x-api-key') ||
      request.nextUrl.searchParams.get('api_key');

    if (!apiKeyString) {
      return { valid: false, error: 'No API key provided' };
    }

    // Hash the API key
    const apiKeyHash = hashApiKey(apiKeyString);

    // Find API key in database
    const apiKey = await prisma.apiKey.findUnique({
      where: { key: apiKeyString },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true,
            status: true,
          },
        },
      },
    });

    if (!apiKey || !apiKey.isActive) {
      return { valid: false, error: 'Invalid or inactive API key' };
    }

    // Check expiration
    if (apiKey.expiresAt && new Date() > apiKey.expiresAt) {
      return { valid: false, error: 'API key has expired' };
    }

    // Check user status
    if (apiKey.user.status !== 'ACTIVE') {
      return { valid: false, error: 'User account is not active' };
    }

    // Update last used timestamp
    await prisma.apiKey.update({
      where: { id: apiKey.id },
      data: { lastUsed: new Date() },
    });

    return {
      valid: true,
      userId: apiKey.user.id,
      apiKey: {
        id: apiKey.id,
        name: apiKey.name,
        scopes: apiKey.scopes,
        rateLimit: apiKey.rateLimit,
      },
    };
  } catch (error) {
    return {
      valid: false,
      error: error instanceof Error ? error.message : 'API key verification failed',
    };
  }
}

/**
 * Combined authentication (JWT or API key)
 */
export async function authenticate(request: NextRequest): Promise<{
  valid: boolean;
  userId?: string;
  user?: any;
  authType?: 'jwt' | 'api-key';
  error?: string;
}> {
  // Try JWT first
  const jwtAuth = await verifyAuth(request);
  if (jwtAuth.valid) {
    return { ...jwtAuth, authType: 'jwt' };
  }

  // Try API key
  const apiKeyAuth = await verifyApiKeyAuth(request);
  if (apiKeyAuth.valid) {
    return { ...apiKeyAuth, authType: 'api-key' };
  }

  // Both failed
  return {
    valid: false,
    error: 'Authentication failed',
  };
}

// ============================================================================
// AUTHORIZATION MIDDLEWARE
// ============================================================================

/**
 * Check if user has required role(s)
 */
export function requireRole(allowedRoles: string[]) {
  return (user: any) => allowedRoles.includes(user.role);
}

/**
 * Check if user has required permission
 */
export function requirePermission(requiredPermissions: string[]) {
  return (apiKey: any) => {
    if (!apiKey.scopes) return false;
    return requiredPermissions.some(perm => apiKey.scopes.includes(perm));
  };
}

// ============================================================================
// RESPONSE UTILITIES
// ============================================================================

/**
 * Send unauthorized response
 */
export function sendUnauthorized(message: string = 'Unauthorized') {
  const { response, statusCode } = errorResponse(
    new UnauthorizedError(message),
    401
  );
  return NextResponse.json(response, { status: statusCode });
}

/**
 * Send forbidden response
 */
export function sendForbidden(message: string = 'Forbidden') {
  const { response, statusCode } = errorResponse(
    new ForbiddenError(message),
    403
  );
  return NextResponse.json(response, { status: statusCode });
}

// ============================================================================
// ROUTE PROTECTION HELPERS
// ============================================================================

/**
 * Protect a route with authentication
 * Usage:
 * const auth = await protectRoute(request);
 * if (!auth.valid) return auth.response;
 */
export async function protectRoute(request: NextRequest): Promise<{
  valid: boolean;
  userId?: string;
  user?: any;
  response?: NextResponse;
}> {
  const auth = await authenticate(request);

  if (!auth.valid) {
    return {
      valid: false,
      response: sendUnauthorized(auth.error),
    };
  }

  return {
    valid: true,
    userId: auth.userId,
    user: auth.user,
  };
}

/**
 * Protect a route with role-based access control
 */
export async function protectRouteWithRole(
  request: NextRequest,
  allowedRoles: string[]
): Promise<{
  valid: boolean;
  userId?: string;
  user?: any;
  response?: NextResponse;
}> {
  const auth = await protectRoute(request);

  if (!auth.valid) {
    return auth;
  }

  if (!auth.user || !allowedRoles.includes(auth.user.role)) {
    return {
      valid: false,
      response: sendForbidden('You do not have permission to access this resource'),
    };
  }

  return auth;
}

export default {
  authenticate,
  verifyAuth,
  verifyApiKeyAuth,
  protectRoute,
  protectRouteWithRole,
  sendUnauthorized,
  sendForbidden,
};
