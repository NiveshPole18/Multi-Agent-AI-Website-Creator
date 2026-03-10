/**
 * POST /api/prompts/[promptId]/execute
 * Execute a prompt against an AI model
 * Supports both standard and streaming responses
 */

import { NextRequest, NextResponse } from 'next/server';
import { protectRoute } from '@/lib/middleware';
import { successResponse, errorResponse, validationErrorResponse } from '@/lib/response';
import { getPrompt, getPromptVersion } from '@/lib/services/prompt-service';
import { getModelExecutor } from '@/lib/services/ai-service';
import { prisma } from '@/lib/db';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ promptId: string }> }
) {
  try {
    const { promptId } = await params;
    const auth = await protectRoute(request);
    if (!auth.valid) return auth.response;

    const userId = auth.userId!;
    const body = await request.json();

    // Get the prompt
    const prompt = await getPrompt(promptId, userId);

    if (!prompt.currentVersion) {
      const { response, statusCode } = errorResponse(
        new Error('No published version available'),
        400
      );
      return NextResponse.json(response, { status: statusCode });
    }

    const version = prompt.currentVersion;

    // Validation
    const errors: Record<string, string> = {};

    if (!body.input && (!version.variables || version.variables.length === 0)) {
      errors.input = 'Input is required';
    }

    if (Object.keys(errors).length > 0) {
      const { response, statusCode } = validationErrorResponse(errors);
      return NextResponse.json(response, { status: statusCode });
    }

    // Prepare execution parameters
    const executor = getModelExecutor();
    const model = body.model || version.model;

    // Check if streaming is requested
    const isStreaming = body.stream === true;

    if (isStreaming) {
      // Handle streaming response
      return handleStreamingExecution(
        userId,
        prompt,
        version,
        body,
        model,
        executor
      );
    } else {
      // Handle standard execution
      return await handleStandardExecution(
        userId,
        prompt,
        version,
        body,
        model,
        executor
      );
    }
  } catch (error: any) {
    console.error('[Prompt Execute] Error:', error);
    const { response, statusCode } = errorResponse(error);
    return NextResponse.json(response, { status: statusCode });
  }
}

/**
 * Handle standard (non-streaming) prompt execution
 */
async function handleStandardExecution(
  userId: string,
  prompt: any,
  version: any,
  body: any,
  model: string,
  executor: any
) {
  const startTime = Date.now();

  try {
    // Execute prompt
    const result = await executor.execute({
      prompt: body.input || version.userPrompt,
      systemPrompt: version.systemPrompt,
      model,
      temperature: body.temperature || version.temperature,
      maxTokens: body.maxTokens || version.maxTokens,
      topP: body.topP || version.topP,
      topK: body.topK || version.topK,
      frequencyPenalty: body.frequencyPenalty || version.frequencyPenalty,
      presencePenalty: body.presencePenalty || version.presencePenalty,
      stopSequences: body.stopSequences || version.stopSequences,
      variables: body.variables,
    });

    // Log execution
    await prisma.executionLog.create({
      data: {
        userId,
        executionId: `exec_${Date.now()}`,
        executionType: 'prompt',
        message: 'Prompt execution successful',
        level: 'INFO',
        metadata: {
          promptId: prompt.id,
          versionId: version.id,
          model,
          inputTokens: result.usage.inputTokens,
          outputTokens: result.usage.outputTokens,
          latency: result.latency,
        },
      },
    });

    // Update version execution count
    await prisma.promptVersion.update({
      where: { id: version.id },
      data: {
        executionCount: { increment: 1 },
        averageLatency:
          version.averageLatency && version.executionCount > 0
            ? (version.averageLatency * version.executionCount + result.latency) /
            (version.executionCount + 1)
            : result.latency,
      },
    });

    const totalTime = Date.now() - startTime;

    return NextResponse.json(
      successResponse({
        output: result.content,
        metadata: {
          model: result.model,
          tokens: result.usage,
          latency: result.latency,
          cost: result.cost,
          finishReason: result.finishReason,
        },
        totalTime,
      }),
      { status: 200 }
    );
  } catch (error) {
    console.error('[Prompt Execute] Execution error:', error);

    // Log error
    await prisma.executionLog.create({
      data: {
        userId,
        executionId: `exec_${Date.now()}`,
        executionType: 'prompt',
        message: error instanceof Error ? error.message : 'Execution failed',
        level: 'ERROR',
        metadata: {
          promptId: prompt.id,
          versionId: version.id,
          model,
        },
      },
    });

    const { response, statusCode } = errorResponse(error, 500);
    return NextResponse.json(response, { status: statusCode });
  }
}

/**
 * Handle streaming prompt execution
 */
function handleStreamingExecution(
  userId: string,
  prompt: any,
  version: any,
  body: any,
  model: string,
  executor: any
) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        let totalTokens = 0;
        const startTime = Date.now();

        // Execute with streaming
        const result = await executor.executeStream(
          {
            prompt: body.input || version.userPrompt,
            systemPrompt: version.systemPrompt,
            model,
            temperature: body.temperature || version.temperature,
            maxTokens: body.maxTokens || version.maxTokens,
            topP: body.topP || version.topP,
            topK: body.topK || version.topK,
            frequencyPenalty: body.frequencyPenalty || version.frequencyPenalty,
            presencePenalty: body.presencePenalty || version.presencePenalty,
            stopSequences: body.stopSequences || version.stopSequences,
            variables: body.variables,
          },
          (chunk: any) => {
            // Send chunk to client
            const data = {
              type: 'content',
              chunk,
            };
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
          }
        );

        const totalTime = Date.now() - startTime;

        // Send completion message
        const completion = {
          type: 'complete',
          metadata: {
            model: result.model,
            tokens: result.usage,
            latency: result.latency,
            totalTime,
          },
        };
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(completion)}\n\n`));
        controller.close();

        // Log execution
        await prisma.executionLog.create({
          data: {
            userId,
            executionId: `exec_${Date.now()}`,
            executionType: 'prompt',
            message: 'Prompt execution successful (streamed)',
            level: 'INFO',
            metadata: {
              promptId: prompt.id,
              versionId: version.id,
              model,
              latency: result.latency,
            },
          },
        });

        // Update version metrics
        await prisma.promptVersion.update({
          where: { id: version.id },
          data: {
            executionCount: { increment: 1 },
          },
        });
      } catch (error) {
        console.error('[Prompt Execute] Stream error:', error);
        const errorMessage = error instanceof Error ? error.message : 'Stream failed';
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              type: 'error',
              error: errorMessage,
            })}\n\n`
          )
        );
        controller.close();
      }
    },
  });

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
