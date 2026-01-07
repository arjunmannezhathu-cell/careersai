import Groq from 'groq-sdk';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

export async function callGroq(messages: any[]) {
    const completion = await groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages,
        temperature: 0.3,
        max_tokens: 1024,
    });

    return completion.choices[0].message.content;
}

export async function transcribeAudio(file: File) {
    const transcription = await groq.audio.transcriptions.create({
        file,
        model: 'whisper-large-v3-turbo',
        temperature: 0,
        response_format: 'verbose_json',
    });
    return transcription.text;
}

export async function callPerplexity(query: string) {
    const apiKey = process.env.PERPLEXITY_API_KEY;
    if (!apiKey) throw new Error('PERPLEXITY_API_KEY is not set');

    const response = await fetch('https://api.perplexity.ai/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: 'sonar',
            messages: [
                {
                    role: 'system',
                    content: 'You are a job search assistant. Provide current job openings in JSON format. Each job should have: title, company, location, url, description, source.'
                },
                {
                    role: 'user',
                    content: query
                }
            ],
        }),
    });

    if (!response.ok) {
        const err = await response.text();
        throw new Error(`Perplexity API error: ${err}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
}
