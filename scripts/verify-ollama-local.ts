
import { getModelExecutor } from '../lib/services/ai-service';
import * as dotenv from 'dotenv';
import path from 'path';

// Load .env
dotenv.config({ path: path.resolve(__dirname, '../.env') });

async function verify() {
    console.log('--- Verification: Local Ollama Models ---');
    const executor = getModelExecutor();

    const localModels = [
        'ollama/gpt-oss:120b-cloud',
        'ollama/deepseek-coder:1.3b',
        'ollama/gemma3:1b'
    ];

    for (const model of localModels) {
        try {
            console.log(`\nTesting valid local model: ${model}`);
            // Using a very simple prompt to minimize execution time
            const result = await executor.execute({
                prompt: 'Hi',
                model: model,
                maxTokens: 5
            });
            console.log(`✅ Success: ${model}`);
            console.log(`Content: ${result.content}`);
        } catch (err: any) {
            console.error(`❌ Unexpected failure for ${model}: ${err.message}`);
        }
    }

    const invalidModel = 'ollama/non-existent-model:latest';
    try {
        console.log(`\nTesting invalid model (should fail fast): ${invalidModel}`);
        await executor.execute({
            prompt: 'Hi',
            model: invalidModel,
            maxTokens: 5
        });
        console.error(`❌ Error: ${invalidModel} should have failed but didn't.`);
    } catch (err: any) {
        if (err.message.includes('not found in local Ollama')) {
            console.log(`✅ Correctly caught missing model: ${err.message}`);
        } else {
            console.error(`❌ Error: Caught unexpected error for ${invalidModel}: ${err.message}`);
        }
    }

    console.log('\n--- Verification Complete ---');
}

verify().catch(err => {
    console.error('Fatal verification error:', err);
    process.exit(1);
});
