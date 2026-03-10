/**
 * POST /api/users/change-password
 * Change user password
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  comparePassword,
  hashPassword,
  validatePasswordStrength,
} from '@/lib/auth-utils';
import { successResponse, errorResponse, validationErrorResponse } from '@/lib/response';
import { protectRoute } from '@/lib/middleware';

export async function POST(request: NextRequest) {
  try {
    // Protect route
    const auth = await protectRoute(request);
    if (!auth.valid) return auth.response;

    const userId = auth.userId!;
    const body = await request.json();
    const { currentPassword, newPassword, confirmPassword } = body;

    // Validation
    const errors: Record<string, string> = {};

    if (!currentPassword) {
      errors.currentPassword = 'Current password is required';
    }

    if (!newPassword) {
      errors.newPassword = 'New password is required';
    } else {
      const passwordValidation = validatePasswordStrength(newPassword);
      if (!passwordValidation.valid) {
        errors.newPassword = passwordValidation.errors.join('; ');
      }
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Password confirmation is required';
    } else if (newPassword !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    if (currentPassword === newPassword) {
      errors.newPassword = 'New password must be different from current password';
    }

    if (Object.keys(errors).length > 0) {
      const { response, statusCode } = validationErrorResponse(errors);
      return NextResponse.json(response, { status: statusCode });
    }

    // Get user
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, passwordHash: true, email: true },
    });

    if (!user) {
      const { response, statusCode } = errorResponse(
        'User not found',
        404
      );
      return NextResponse.json(response, { status: statusCode });
    }

    // Verify current password
    const currentPasswordValid = await comparePassword(
      currentPassword,
      user.passwordHash
    );

    if (!currentPasswordValid) {
      const { response, statusCode } = validationErrorResponse({
        currentPassword: 'Current password is incorrect',
      });
      return NextResponse.json(response, { status: statusCode });
    }

    // Hash new password
    const newPasswordHash = await hashPassword(newPassword);

    // Update password
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newPasswordHash },
    });

    // Invalidate all existing sessions for security
    await prisma.session.updateMany({
      where: { userId },
      data: { isActive: false },
    });

    // Log audit event
    await prisma.auditLog.create({
      data: {
        userId,
        action: 'CHANGE_PASSWORD',
        resource: 'USER',
        resourceId: userId,
        ipAddress: request.headers.get('x-forwarded-for') || undefined,
        userAgent: request.headers.get('user-agent') || undefined,
      },
    });

    return NextResponse.json(
      successResponse({
        message: 'Password changed successfully. Please log in again with your new password.',
      }),
      { status: 200 }
    );
  } catch (error) {
    console.error('[Users] Change password error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}
