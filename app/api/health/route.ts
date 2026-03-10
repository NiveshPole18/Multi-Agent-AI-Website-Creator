/**
 * GET /api/health
 * Health check endpoint
 */

import { NextResponse } from 'next/server';
import { checkDatabaseHealth } from '@/lib/db';
import { CONFIG } from '@/lib/config';

export async function GET() {
  try {
    const startTime = Date.now();

    // Check database health
    const dbHealth = await checkDatabaseHealth();

    const responseTime = Date.now() - startTime;

    return NextResponse.json(
      {
        success: true,
        status: dbHealth.status === 'healthy' ? 'healthy' : 'unhealthy',
        timestamp: new Date().toISOString(),
        version: CONFIG.app.version,
        uptime: process.uptime(),
        checks: {
          database: dbHealth,
          memory: {
            heapUsed: Math.round((process.memoryUsage().heapUsed / 1024 / 1024) * 100) / 100,
            heapTotal: Math.round((process.memoryUsage().heapTotal / 1024 / 1024) * 100) / 100,
          },
        },
        responseTime,
      },
      { status: dbHealth.status === 'healthy' ? 200 : 503 }
    );
  } catch (error) {
    console.error('[Health] Check failed:', error);
    return NextResponse.json(
      {
        success: false,
        status: 'unhealthy',
        error: error instanceof Error ? error.message : 'Health check failed',
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
