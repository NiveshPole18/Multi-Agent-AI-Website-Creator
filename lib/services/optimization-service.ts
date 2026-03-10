import { getModelExecutor } from './ai-service';
import { AIJsonParser } from '../utils/json-parser';

export class OptimizationService {
  private ai = getModelExecutor();

  async optimize(files: Record<string, string>, issues: string[]): Promise<Record<string, string>> {
    const prompt = `
      You are an AI Code Optimizer.
      The following project has some issues or areas for improvement.
      
      ISSUES:
      ${issues.join('\n')}

      CURRENT FILES:
      ${Object.entries(files).map(([path, code]) => `FILE: ${path}\n${code}`).join('\n\n')}

      TASK:
      1. Refactor the code to fix the issues.
      2. Improve accessibility and performance.
      3. Return ALL files in the project, including the ones you modified.

      YOU MUST RETURN ONLY VALID JSON.
      Format:
      {
        "files": {
          "path/to/file.ts": "improved code content"
        }
      }
    `;

    const result = await this.ai.execute({
      prompt,
      model: 'deepseek-coder:6.7b',
      temperature: 0.1, // Very low for refactoring
    });

    try {
      return AIJsonParser.parse(result.content);
    } catch (error) {
      console.error('[Optimization] Failed to parse AI response:', result.content);
      throw new Error('AI failed to optimize code.');
    }
  }
}

export const optimizationService = new OptimizationService();
