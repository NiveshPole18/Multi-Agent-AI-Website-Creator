import { getModelExecutor } from './ai-service';
import { AI_CONFIG } from '@/lib/config';
import { AIJsonParser } from '../utils/json-parser';

export interface GeneratedSRS {
    title: string;
    description: string;
    functionalRequirements: string[];
    nonFunctionalRequirements: string[];
    userRoles: string[];
    apiList: string[];
    databaseSchema: string;
    uiWireframePlan: string;
    securityPlan: string;
    seoPlan: string;
}



export class SRSService {
    private ai = getModelExecutor();

    async generate(prompt: string, detailedPrompt?: string): Promise<GeneratedSRS> {
        const systemPrompt = `
      You are a senior SaaS architect and SRS Generator.
      Based on the user's prompt, generate a professional Software Requirement Specification (SRS) for a web application.
      
      You MUST return ONLY valid JSON in the following format:
      {
        "title": "Project Name",
        "description": "High-level overview",
        "functionalRequirements": ["Requirement 1", "Requirement 2"],
        "nonFunctionalRequirements": ["Req 1", "Req 2"],
        "userRoles": ["Admin", "User"],
        "apiList": ["POST /api/auth/login", "GET /api/projects"],
        "databaseSchema": "Prisma-style schema definition here",
        "uiWireframePlan": "Description of the layout and sections",
        "securityPlan": "Security measures (JWT, CSRF, etc.)",
        "seoPlan": "Keywords, meta tags, and sitemap plan"
      }
    `;

        const userPrompt = `
      Simple Prompt: ${prompt}
      ${detailedPrompt ? `Detailed Prompt: ${detailedPrompt}` : ''}
    `;

        console.log('[SRSService] Requesting AI generation...');
        console.log('[SRSService] Model:', AI_CONFIG.primaryModel);

        try {
            const result = await this.ai.execute({
                prompt: userPrompt,
                systemPrompt,
                model: AI_CONFIG.primaryModel,
                temperature: 0.3, // Lower temperature for structured output
                responseMimeType: 'application/json',
            });

            console.log('[SRSService] AI response received. Content length:', result.content.length);
            console.log('[SRSService] Parsing content...');

            try {
                const parsed = AIJsonParser.parse<GeneratedSRS>(result.content);
                console.log('[SRSService] Successfully parsed SRS.');
                return parsed;
            } catch (error) {
                console.error('[SRSService] Failed to parse AI response:', result.content);
                throw new Error('AI failed to generate a valid SRS. Please try again.');
            }
        } catch (error: any) {
            console.error('[SRSService] AI execution failed:', error.message);
            throw error;
        }
    }
}

export const srsService = new SRSService();
