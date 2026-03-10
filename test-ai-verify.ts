import 'dotenv/config';

async function listGroqModels() {
    console.log('--- Listing Groq Models ---');
    const apiKey = process.env.GROQ_API_KEY;
    try {
        const res = await fetch('https://api.groq.com/openai/v1/models', {
            headers: { 'Authorization': `Bearer ${apiKey}` }
        });
        if (res.ok) {
            const data = await res.json();
            console.log('Available Models:', data.data.map((m: any) => m.id).join(', '));
        } else {
            console.error('List Failed:', res.status, await res.text());
        }
    } catch (err: any) {
        console.error('List Error:', err.message);
    }
}

async function testOpenRouter() {
    console.log('\n--- Testing OpenRouter ---');
    const model = 'mistralai/mistral-7b-instruct:free';
    const apiKey = process.env.OPENROUTER_API_KEY;

    try {
        const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model,
                messages: [{ role: 'user', content: 'Say hello' }],
                max_tokens: 5
            })
        });

        if (res.ok) {
            const data = await res.json();
            console.log('OpenRouter Success:', data.choices[0].message.content);
        } else {
            console.error('OpenRouter Failed:', res.status, await res.text());
        }
    } catch (err: any) {
        console.error('OpenRouter Error:', err.message);
    }
}

listGroqModels().then(() => testOpenRouter());
