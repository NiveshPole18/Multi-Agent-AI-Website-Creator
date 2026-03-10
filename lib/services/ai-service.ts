/**
 * AI Model Integration Service
 * Handles integration with local Ollama instance
 */

import { AI_CONFIG } from '@/lib/config';
import { ValidationError } from '@/lib/types';

// ============================================================================
// REQUEST QUEUE — Prevents overwhelming the local Ollama instance
// ============================================================================

class RequestQueue {
  private queue: Array<{ fn: () => Promise<any>, tokens: number }> = [];
  private activeCount = 0;
  private concurrency: number;
  private delayMs: number;
  private taskTimeoutMs: number;
  private tpmLimit: number;
  private tokensLastMinute: Array<{ timestamp: number, count: number }> = [];

  constructor(concurrency = 3, delayMs = 50, taskTimeoutMs = 120000, tpmLimit = 1000000) {
    this.concurrency = concurrency;
    this.delayMs = delayMs;
    this.taskTimeoutMs = taskTimeoutMs;
    this.tpmLimit = tpmLimit;
  }

  async add<T>(fn: () => Promise<T>, estimatedTokens: number = 2000): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      this.queue.push({
        fn: async () => {
          try {
            this.tokensLastMinute.push({ timestamp: Date.now(), count: estimatedTokens });
            const result = await Promise.race([
              fn(),
              new Promise((_, reject) =>
                setTimeout(() => reject(new Error('RequestQueue: Task timed out')), this.taskTimeoutMs)
              )
            ]);
            resolve(result as T);
          } catch (err) {
            reject(err);
          }
        },
        tokens: estimatedTokens
      });
      this.process();
    });
  }

  private async process() {
    if (this.activeCount >= this.concurrency || this.queue.length === 0) return;

    while (this.queue.length > 0 && this.activeCount < this.concurrency) {
      const now = Date.now();
      this.tokensLastMinute = this.tokensLastMinute.filter(t => now - t.timestamp < 60_000);

      const currentTPM = this.tokensLastMinute.reduce((sum, t) => sum + t.count, 0);
      const nextTask = this.queue[0];

      if (currentTPM + nextTask.tokens > this.tpmLimit) {
        const oldest = this.tokensLastMinute[0];
        const waitMs = oldest
          ? Math.max(1000, 60_000 - (now - oldest.timestamp) + 500)
          : 5000;
        setTimeout(() => this.process(), waitMs);
        break;
      }

      const task = this.queue.shift()!;
      this.activeCount++;

      // Execute the task independently to allow other tasks to start
      (async () => {
        try {
          await task.fn();
        } finally {
          this.activeCount--;
          if (this.delayMs > 0) {
            setTimeout(() => this.process(), this.delayMs);
          } else {
            this.process();
          }
        }
      })();
    }
  }
}

const ollamaQueue = new RequestQueue(3, 50); // Higher concurrency for faster throughput

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

export interface ModelExecutionRequest {
  prompt: string;
  systemPrompt?: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  topK?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  stopSequences?: string[];
  variables?: Record<string, any>;
  responseMimeType?: 'application/json' | 'text/plain';
}

export interface ModelExecutionResult {
  content: string;
  usage: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
  model: string;
  finishReason: string;
  latency: number;
  cost?: number;
}

// ============================================================================
// OLLAMA INTEGRATION (Local)
// ============================================================================

class OllamaClient {
  private baseUrl: string;

  constructor(baseUrl: string = AI_CONFIG.ollamaBaseUrl) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
  }

  async listModels(): Promise<any[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`Ollama tags API returned ${response.status}`);
      }

      const data = await response.json();
      return (data.models || []).map((m: any) => ({
        id: `ollama/${m.name}`,
        name: m.name,
        provider: 'ollama',
        details: m.details,
      }));
    } catch (err: any) {
      console.error('[Ollama] Error listing models:', err.message);
      return [];
    }
  }

  async generate(request: ModelExecutionRequest): Promise<ModelExecutionResult> {
    const modelId = request.model.replace('ollama/', '');

    console.log(`[Ollama] Attempting ${modelId}...`);

    return ollamaQueue.add(
      () => this._callOllama(request, modelId),
      request.maxTokens ?? 4096
    );
  }

  private async _callOllama(request: ModelExecutionRequest, modelId: string): Promise<ModelExecutionResult> {
    const startTime = Date.now();

    const messages: any[] = [];
    if (request.systemPrompt) {
      messages.push({ role: 'system', content: request.systemPrompt });
    }
    messages.push({ role: 'user', content: request.prompt });

    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: modelId,
          messages,
          stream: false,
          options: {
            temperature: request.temperature ?? 0.7,
            num_predict: request.maxTokens ?? 4096,
            top_p: request.topP,
            top_k: request.topK,
            presence_penalty: request.presencePenalty,
            frequency_penalty: request.frequencyPenalty,
            stop: request.stopSequences,
          },
          ...(request.responseMimeType === 'application/json' ? { format: 'json' } : {}),
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Ollama API returned ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      const content = data.message.content;

      const inputTokens = data.prompt_eval_count ?? 0;
      const outputTokens = data.eval_count ?? 0;

      console.log(`[Ollama] Success with ${modelId}.`);
      return {
        content,
        usage: {
          inputTokens,
          outputTokens,
          totalTokens: inputTokens + outputTokens,
        },
        model: `ollama/${modelId}`,
        finishReason: 'stop',
        latency: Date.now() - startTime,
      };
    } catch (err: any) {
      console.error(`[Ollama] Error for ${modelId}:`, err.message);
      throw err;
    }
  }
}

// ============================================================================
// MODEL EXECUTOR — Simplified for Ollama only
// ============================================================================

class ModelExecutor {
  private ollama: OllamaClient;

  constructor() {
    this.ollama = new OllamaClient();
  }

  async execute(request: ModelExecutionRequest): Promise<ModelExecutionResult> {
    if (!request.model) throw new ValidationError('Model is required');
    return this.ollama.generate(request);
  }

  async executeStream(
    request: ModelExecutionRequest,
    onChunk: (chunk: string) => void
  ): Promise<ModelExecutionResult> {
    if (!request.model) throw new ValidationError('Model is required');
    // Basic implementation as the previous one didn't really stream either
    const result = await this.execute(request);
    onChunk(result.content);
    return result;
  }

  async getAvailableModels() {
    return this.ollama.listModels();
  }

  async isModelAvailable(model: string) {
    const models = await this.ollama.listModels();
    return models.some(m => m.id === model || m.name === model);
  }

  estimateTokens(text: string) { return Math.ceil(text.length / 4); }
  estimateCost(_i: number, _o: number, _m: string) { return 0; }
}

// ============================================================================
// SINGLETON
// ============================================================================

let executorInstance: ModelExecutor | null = null;
export function getModelExecutor(): ModelExecutor {
  if (!executorInstance) executorInstance = new ModelExecutor();
  return executorInstance;
}

export default { getModelExecutor, ModelExecutor };