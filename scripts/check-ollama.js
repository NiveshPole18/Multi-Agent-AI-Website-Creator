
const baseUrl = 'http://localhost:11434';

async function testTags() {
    console.log('--- Testing Ollama Local Tags API ---');
    try {
        const response = await fetch(`${baseUrl}/api/tags`);
        if (!response.ok) throw new Error(`Status: ${response.status}`);
        const data = await response.json();
        const models = data.models || [];
        console.log('Available local models:');
        models.forEach(m => console.log(` - ${m.name}`));

        const requiredModels = ['gpt-oss:120b-cloud', 'deepseek-coder:1.3b', 'gemma3:1b'];
        console.log('\nChecking for required models:');
        requiredModels.forEach(rm => {
            const found = models.some(m => m.name === rm || m.name.split(':')[0] === rm);
            console.log(`${found ? '✅' : '❌'} ${rm}`);
        });
    } catch (err) {
        console.error('Failed to connect to Ollama:', err.message);
    }
}

testTags();
