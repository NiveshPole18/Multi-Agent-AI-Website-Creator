import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import { writeFile, mkdir, rm } from 'fs/promises';
import { SANDBOX_CONFIG } from '@/lib/config';

const execAsync = promisify(exec);

export interface TestReport {
    success: boolean;
    score: number;
    results: {
        eslint: { success: boolean; output: string };
        lighthouse?: { success: boolean; score: number; issues: string[] };
        accessibility?: { success: boolean; score: number; issues: string[] };
        functional?: { success: boolean; results: any[] };
    };
}

export class TestingService {
    async runAllTests(files: Record<string, string>, projectId: string): Promise<TestReport> {
        const tmpDir = path.join(SANDBOX_CONFIG.tempDirPath, `test_${projectId}`);

        try {
            await mkdir(tmpDir, { recursive: true });

            // Write files to temporary testing directory
            for (const [filePath, content] of Object.entries(files)) {
                const fullPath = path.join(tmpDir, filePath);
                await mkdir(path.dirname(fullPath), { recursive: true });
                await writeFile(fullPath, content);
            }

            // 1. Run ESLint
            const eslintResult = await this.runESLint(tmpDir);

            // 2. Future: Run Playwright/Lighthouse (Requires running server)

            return {
                success: eslintResult.success,
                score: eslintResult.success ? 100 : 70,
                results: {
                    eslint: eslintResult,
                }
            };
        } finally {
            await rm(tmpDir, { recursive: true, force: true });
        }
    }

    private async runESLint(dir: string): Promise<{ success: boolean; output: string }> {
        try {
            // Basic check if any file has obvious syntax errors via node -c or similar if eslint isn't available
            const { stdout, stderr } = await execAsync(`npx eslint . --format json`, { cwd: dir });
            return { success: true, output: stdout };
        } catch (error: any) {
            return { success: false, output: error.stdout || error.message };
        }
    }
}

export const testingService = new TestingService();
