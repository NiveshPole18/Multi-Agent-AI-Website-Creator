import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import { writeFile, mkdir, rm, readFile } from 'fs/promises';
import { SANDBOX_CONFIG } from '@/lib/config';

const execAsync = promisify(exec);

export class DownloadService {
    async generateProjectBundle(files: Record<string, string>, projectId: string, agentType: string): Promise<Buffer> {
        const tmpDir = path.join(SANDBOX_CONFIG.tempDirPath, `bundle_${projectId}_${agentType}`);
        const zipPath = path.join(SANDBOX_CONFIG.tempDirPath, `${projectId}_${agentType}.zip`);

        try {
            await mkdir(tmpDir, { recursive: true });

            // Write files
            for (const [filePath, content] of Object.entries(files)) {
                const fullPath = path.join(tmpDir, filePath);
                await mkdir(path.dirname(fullPath), { recursive: true });
                await writeFile(fullPath, content);
            }

            // Generate Dockerfile if not exists
            if (!files['Dockerfile']) {
                const dockerfile = this.generateDockerfile(agentType);
                await writeFile(path.join(tmpDir, 'Dockerfile'), dockerfile);
            }

            // Zip files using PowerShell (Windows)
            // Compress-Archive -Path "C:\path\to\tmp\*" -DestinationPath "C:\path\to\zip.zip"
            const command = `powershell -Command "Compress-Archive -Path '${tmpDir}\\*' -DestinationPath '${zipPath}' -Force"`;
            await execAsync(command);

            const zipBuffer = await readFile(zipPath);
            return zipBuffer;
        } finally {
            // Cleanup
            await rm(tmpDir, { recursive: true, force: true });
            try { await rm(zipPath, { force: true }); } catch (e) { }
        }
    }

    private generateDockerfile(agentType: string): string {
        switch (agentType) {
            case 'MONOLITHIC':
                return `FROM node:18-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm install\nCOPY . .\nRUN npm run build\nEXPOSE 3000\nCMD ["npm", "start"]`;
            case 'MICROSERVICES':
                return `FROM node:18-alpine\nWORKDIR /app\nCOPY . .\nRUN npm install\nCMD ["node", "server.js"]`;
            case 'SERVERLESS':
                return `FROM node:18-alpine\nWORKDIR /app\nCOPY . .\nRUN npm install\nCMD ["npm", "run", "dev"]`;
            default:
                return `FROM node:18-alpine\nWORKDIR /app\nCOPY . .\nRUN npm install\nCMD ["npm", "start"]`;
        }
    }
}

export const downloadService = new DownloadService();
