export function createAssistantRemoteClient({
    getAssistantConfig,
    defaultApiUrl,
    defaultModel,
    fetchImpl = fetch
}) {
    async function callAssistantAndroid(messages = [], options = {}) {
        const cfg = getAssistantConfig();
        const apiKey = String(cfg.androidApiKey || '').trim();
        if (!apiKey) {
            const err = new Error('Falta API key para Android');
            err.code = 'NO_API_KEY';
            throw err;
        }

        const apiUrl = String(options.apiUrl || cfg.androidApiUrl || defaultApiUrl).trim();
        const model = String(options.model || cfg.androidModel || defaultModel).trim();
        const safeMessages = Array.isArray(messages)
            ? messages
                .filter((m) => m && typeof m.content === 'string')
                .map((m) => ({ role: m.role || 'user', content: m.content }))
            : [];

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 30000);

        try {
            const res = await fetchImpl(apiUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${apiKey}`,
                },
                body: JSON.stringify({
                    model,
                    messages: safeMessages,
                    temperature: 0.3,
                    stream: false,
                }),
                signal: controller.signal,
            });

            if (!res.ok) {
                const text = await res.text().catch(() => '');
                const err = new Error(`DeepSeek error ${res.status}: ${text}`);
                err.code = 'API_ERROR';
                throw err;
            }

            const data = await res.json();
            const content = String(data?.choices?.[0]?.message?.content || '').trim();
            if (!content) {
                const err = new Error('Respuesta vacía del asistente');
                err.code = 'EMPTY_RESPONSE';
                throw err;
            }

            return content;
        } finally {
            clearTimeout(timeout);
        }
    }

    return {
        callAssistantAndroid
    };
}