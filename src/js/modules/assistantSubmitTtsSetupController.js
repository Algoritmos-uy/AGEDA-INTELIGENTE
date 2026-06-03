export function createAssistantSubmitTtsSetupController(deps) {
    const {
        assistantCommandRouter,
        isAssistantCancelText,
        extractProviderFromFreeText,
        extractTtsApiKeyInput,
        normalizeTtsProviderValue,
        getTtsProviderListLabel,
        ttsSetupText,
        saveAssistantTtsProvider,
        saveApiKeyByProvider,
        getAssistantTtsProvider,
        getPendingTtsSetup,
        setPendingTtsSetup,
        appendAssistantMessage,
        setAssistantStatus,
        speakAssistantText
    } = deps;

    async function tryHandlePending(text = '') {
        const pending = getPendingTtsSetup();
        if (!pending) return { handled: false };

        const cmd = assistantCommandRouter.tryHandleCommand(text);
        if (cmd.handled) {
            appendAssistantMessage({ role: 'assistant', content: cmd.reply || 'Comando aplicado.' });
            return { handled: true, shouldPersist: true };
        }

        if (isAssistantCancelText(text)) {
            setPendingTtsSetup(null);
            const msg = ttsSetupText('setupCancelled');
            appendAssistantMessage({ role: 'assistant', content: msg });
            setAssistantStatus(msg);
            await speakAssistantText(msg);
            return { handled: true };
        }

        if (pending.step === 'provider') {
            const provider = extractProviderFromFreeText(text);
            if (!provider) {
                const msg = ttsSetupText('invalidProvider', { providers: getTtsProviderListLabel() });
                appendAssistantMessage({ role: 'assistant', content: msg });
                setAssistantStatus(msg);
                await speakAssistantText(msg);
                return { handled: true };
            }

            saveAssistantTtsProvider(provider);
            setPendingTtsSetup({ step: 'apiKey', provider });
            const msg = ttsSetupText('askApiKey', { provider });
            appendAssistantMessage({ role: 'assistant', content: msg });
            setAssistantStatus(msg);
            await speakAssistantText(msg);
            return { handled: true };
        }

        if (pending.step === 'apiKey') {
            const fallbackProvider = normalizeTtsProviderValue(
                pending.provider || getAssistantTtsProvider() || 'elevenlabs'
            ) || 'elevenlabs';

            const parsed = extractTtsApiKeyInput(text, fallbackProvider);
            const provider = normalizeTtsProviderValue(parsed.provider || fallbackProvider) || fallbackProvider;
            const key = saveApiKeyByProvider(provider, parsed.key);

            if (!key) {
                const msg = ttsSetupText('apiKeyMissing', { provider });
                appendAssistantMessage({ role: 'assistant', content: msg });
                setAssistantStatus(msg);
                await speakAssistantText(msg);
                return { handled: true };
            }

            saveAssistantTtsProvider(provider);
            setPendingTtsSetup(null);
            const msg = ttsSetupText('apiKeySaved', { provider });
            appendAssistantMessage({ role: 'assistant', content: msg });
            setAssistantStatus(msg);
            await speakAssistantText(msg);
            return { handled: true };
        }

        return { handled: false };
    }

    async function tryStartFlow(text = '') {
        const provider = extractProviderFromFreeText(text);
        let msg = '';

        if (provider) {
            saveAssistantTtsProvider(provider);
            setPendingTtsSetup({ step: 'apiKey', provider });
            msg = ttsSetupText('askApiKey', { provider });
        } else {
            setPendingTtsSetup({ step: 'provider' });
            msg = ttsSetupText('askProvider', { providers: getTtsProviderListLabel() });
        }

        appendAssistantMessage({ role: 'assistant', content: msg });
        setAssistantStatus(msg);
        await speakAssistantText(msg);
        return { handled: true };
    }

    return {
        tryHandlePending,
        tryStartFlow
    };
}