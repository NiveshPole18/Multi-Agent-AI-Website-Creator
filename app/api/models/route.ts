/**
 * GET /api/models
 * List available AI models
 * 
 * GET /api/models/status
 * Check model provider status
 */

import { NextRequest, NextResponse } from 'next/server';
import { successResponse, errorResponse } from '@/lib/response';
import { getModelExecutor } from '@/lib/services/ai-service';
import { SUPPORTED_MODELS, AI_CONFIG } from '@/lib/config';

/**
 * GET /api/models
 * Get list of available models
 */
export async function GET(request: NextRequest) {
  try {
    // Check if getting status
    const endpoint = request.nextUrl.searchParams.get('endpoint');
    if (endpoint === 'status') {
      return handleStatusCheck();
    }

    const executor = getModelExecutor();

    // Get available models dynamically from Ollama
    const availableModels = await executor.getAvailableModels();

    return NextResponse.json(
      successResponse({
        models: availableModels,
        supported: SUPPORTED_MODELS,
      }),
      { status: 200 }
    );
  } catch (error) {
    console.error('[Models] List error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}

/**
 * Check provider status
 */
async function handleStatusCheck() {
  try {
    const executor = getModelExecutor();
    const startTime = Date.now();

    // Check Ollama availability using a default model or any available one
    const models = await executor.getAvailableModels();
    const isAvailable = models.length > 0;
    const responseTime = Date.now() - startTime;

    return NextResponse.json(
      successResponse({
        providers: {
          ollama: {
            available: isAvailable,
            url: AI_CONFIG.ollamaBaseUrl,
            status: isAvailable ? 'healthy' : 'unavailable',
            responseTime,
            modelCount: models.length,
          },
        },
      }),
      { status: 200 }
    );
  } catch (error) {
    console.error('[Models] Status check error:', error);
    return NextResponse.json(
      successResponse({
        providers: {
          ollama: {
            available: false,
            status: 'error',
            error: error instanceof Error ? error.message : 'Status check failed',
          },
        },
      }),
      { status: 200 }
    );
  }
}
