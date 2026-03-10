/**
 * GET /api/dashboard/stats
 * Get dashboard statistics and recent activities
 */

import { NextRequest, NextResponse } from 'next/server';
import { protectRoute } from '@/lib/middleware';
import { successResponse, errorResponse } from '@/lib/response';
import { getDashboardStats, getRecentActivities } from '@/lib/services/analytics-service';

export async function GET(request: NextRequest) {
  try {
    const auth = await protectRoute(request);
    if (!auth.valid) return auth.response;

    const userId = auth.userId!;

    const [stats, activities] = await Promise.all([
      getDashboardStats(userId),
      getRecentActivities(userId, 10),
    ]);

    return NextResponse.json(
      successResponse({
        stats,
        activities,
      }),
      { status: 200 }
    );
  } catch (error) {
    console.error('[Dashboard] Stats error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}
