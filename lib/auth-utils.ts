/**
 * Authentication utilities
 * Password hashing, token generation, validation
 */

import crypto from 'crypto';
// @ts-ignore
import bcryptjs from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { AUTH_CONFIG } from './config';
import { AuthToken } from './types';

// ============================================================================
// PASSWORD HASHING
// ============================================================================

/**
 * Hash a password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcryptjs.genSalt(AUTH_CONFIG.bcryptRounds);
  return bcryptjs.hash(password, salt);
}

/**
 * Compare plain text password with hash
 */
export async function comparePassword(
  plainPassword: string,
  hashedPassword: string
): Promise<boolean> {
  return bcryptjs.compare(plainPassword, hashedPassword);
}

/**
 * Validate password strength
 */
export function validatePasswordStrength(password: string): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (password.length < AUTH_CONFIG.passwordMinLength) {
    errors.push(
      `Password must be at least ${AUTH_CONFIG.passwordMinLength} characters long`
    );
  }

  if (AUTH_CONFIG.passwordRequireNumbers && !/\d/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  if (
    AUTH_CONFIG.passwordRequireSpecialChars &&
    !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)
  ) {
    errors.push('Password must contain at least one special character');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// ============================================================================
// JWT TOKEN MANAGEMENT
// ============================================================================

/**
 * Generate JWT tokens (access and refresh)
 */
export function generateTokens(userId: string, email: string): AuthToken {
  const accessTokenExpiry = AUTH_CONFIG.sessionExpiryHours * 60 * 60; // seconds
  const refreshTokenExpiry = AUTH_CONFIG.refreshTokenExpiryDays * 24 * 60 * 60; // seconds

  const accessToken = jwt.sign(
    {
      sub: userId,
      email,
      type: 'access',
    },
    AUTH_CONFIG.jwtSecret,
    {
      expiresIn: accessTokenExpiry,
      issuer: 'intuitive-app',
      audience: 'intuitive-users',
    }
  );

  const refreshToken = jwt.sign(
    {
      sub: userId,
      email,
      type: 'refresh',
    },
    AUTH_CONFIG.jwtSecret,
    {
      expiresIn: refreshTokenExpiry,
      issuer: 'intuitive-app',
      audience: 'intuitive-users',
    }
  );

  return {
    accessToken,
    refreshToken,
    expiresIn: accessTokenExpiry,
    tokenType: 'Bearer',
  };
}

/**
 * Verify and decode JWT token
 */
export function verifyToken(
  token: string
): { valid: boolean; payload?: any; error?: string } {
  try {
    const payload = jwt.verify(token, AUTH_CONFIG.jwtSecret, {
      issuer: 'intuitive-app',
      audience: 'intuitive-users',
    });
    return { valid: true, payload };
  } catch (error) {
    const errorMessage =
      error instanceof jwt.TokenExpiredError
        ? 'Token has expired'
        : error instanceof jwt.JsonWebTokenError
          ? 'Invalid token'
          : 'Token verification failed';

    return { valid: false, error: errorMessage };
  }
}

/**
 * Extract token from Authorization header
 */
export function extractTokenFromHeader(authHeader?: string): string | null {
  if (!authHeader) return null;
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') return null;
  return parts[1];
}

// ============================================================================
// SESSION TOKENS
// ============================================================================

/**
 * Generate a secure random session token
 */
export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Generate email verification token
 */
export function generateEmailVerificationToken(): string {
  return crypto.randomBytes(16).toString('hex');
}

/**
 * Generate password reset token
 */
export function generatePasswordResetToken(): { token: string; hash: string } {
  const token = crypto.randomBytes(32).toString('hex');
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  return { token, hash };
}

// ============================================================================
// API KEY MANAGEMENT
// ============================================================================

/**
 * Generate an API key
 */
export function generateApiKey(): string {
  const prefix = 'sk_live_'; // or 'sk_test_' for development
  const randomPart = crypto.randomBytes(24).toString('hex');
  return prefix + randomPart;
}

/**
 * Hash API key for storage
 */
export function hashApiKey(apiKey: string): string {
  return crypto.createHash('sha256').update(apiKey).digest('hex');
}

/**
 * Verify API key
 */
export async function verifyApiKey(
  plainApiKey: string,
  hashedApiKey: string
): Promise<boolean> {
  const hash = hashApiKey(plainApiKey);
  return crypto.timingSafeEqual(
    Buffer.from(hash),
    Buffer.from(hashedApiKey)
  );
}

// ============================================================================
// PASSWORD RESET
// ============================================================================

/**
 * Generate password reset email link
 */
export function generatePasswordResetLink(
  token: string,
  baseUrl: string
): string {
  return `${baseUrl}/auth/reset-password?token=${encodeURIComponent(token)}`;
}

/**
 * Check if password reset token has expired
 */
export function isPasswordResetTokenExpired(expiryDate: Date): boolean {
  return new Date() > expiryDate;
}

// ============================================================================
// VALIDATION
// ============================================================================

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate username format
 */
export function validateUsername(username: string): boolean {
  // 3-20 alphanumeric characters, hyphens, and underscores
  const usernameRegex = /^[a-zA-Z0-9_-]{3,20}$/;
  return usernameRegex.test(username);
}

export default {
  hashPassword,
  comparePassword,
  validatePasswordStrength,
  generateTokens,
  verifyToken,
  extractTokenFromHeader,
  generateSessionToken,
  generateEmailVerificationToken,
  generatePasswordResetToken,
  generateApiKey,
  hashApiKey,
  verifyApiKey,
  generatePasswordResetLink,
  isPasswordResetTokenExpired,
  validateEmail,
  validateUsername,
};
