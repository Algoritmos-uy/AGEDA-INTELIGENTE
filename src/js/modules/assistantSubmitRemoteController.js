export function createAssistantSubmitRemoteController(deps) {
    const {
        windowRef = window,
        tr,
        getAssistantConfig,
        buildAssistantPayload,
        callAssistantAndroid,
        isAndroidRuntime,
        canPromptAndroidManualApiKey,
        ensureAndroidAssistantApiKey,
        sanitizeAssistantErrorMessage,
        isInvalidApiKeyError,
        handleAssistantAction,
        speakAssistantText,
        appendAssistantMessage,
        renderAssistantMessages,
        setAssistantStatus,
        setAssistantBusy,
        scrollAssistantBottom,
        getAssistantUnsubscribe,
        setAssistantUnsubscribe
    } = deps;

    async function submit(text = '') {
        let cfg = getAssistantConfig();
        const canUseBridgeStream = typeof windowRef.appBridge?.chatStream === 'function'
            && typeof windowRef.appBridge?.onAssistantChunk === 'function';
        const canUseBridgeChat = typeof windowRef.appBridge?.chat === 'function';
        const isAndroid = isAndroidRuntime();
        const canUseAndroidNativeChat = !canUseBridgeStream && !canUseBridgeChat && isAndroid;
        const canUseWebDirectChat = !isAndroid && !canUseBridgeStream && !canUseBridgeChat;

        const shouldRequireAndroidManualKey = canUseAndroidNativeChat && canPromptAndroidManualApiKey();
        if (shouldRequireAndroidManualKey) {
            const key = ensureAndroidAssistantApiKey();
            if (!key) {
                const msg = tr('assistant.apiKeyMissing');
                appendAssistantMessage({ role: 'assistant', content: `⚠️ ${msg}` });
                setAssistantStatus(msg);
                setAssistantBusy(false);
                scrollAssistantBottom();
                return;
            }
            cfg = getAssistantConfig();
        }

        const messagesForApi = buildAssistantPayload();

        try {
            const requestId = windowRef.crypto?.randomUUID ? windowRef.crypto.randomUUID() : String(Date.now());
            const assistantMsg = { role: 'assistant', content: '', requestId };
            appendAssistantMessage(assistantMsg);

            let safetyTimer = null;
            let finalReply = null;

            if (canUseBridgeStream) {
                getAssistantUnsubscribe()?.();
                setAssistantUnsubscribe(
                    windowRef.appBridge.onAssistantChunk(async (data) => {
                        if (!data || data.requestId !== requestId) return;

                        if (data.delta) {
                            assistantMsg.content += data.delta;
                            renderAssistantMessages();
                        } else if (canUseAndroidNativeChat && canPromptAndroidManualApiKey()) {
                            const androidApiKey = String(cfg.androidApiKey || '').trim();
                            if (!androidApiKey) throw new Error('NO_API_KEY');
                            finalReply = await callAssistantAndroid(messagesForApi, { provider: cfg.provider });
                        } else {
                            throw new Error('ASSISTANT_BRIDGE_UNAVAILABLE');
                        }

                        if (data.done) {
                            setAssistantStatus('');
                            setAssistantBusy(false);
                            getAssistantUnsubscribe()?.();
                            setAssistantUnsubscribe(null);
                            if (safetyTimer) clearTimeout(safetyTimer);
                        }
                        scrollAssistantBottom();
                    })
                );

                safetyTimer = setTimeout(() => {
                    setAssistantStatus(tr('assistant.noResponse'));
                    setAssistantBusy(false);
                    getAssistantUnsubscribe()?.();
                    setAssistantUnsubscribe(null);
                    scrollAssistantBottom();
                }, 45000);

                try {
                    finalReply = await windowRef.appBridge.chatStream({
                        messages: messagesForApi,
                        requestId,
                        provider: cfg.provider
                    });
                } catch (streamErr) {
                    if (!canUseBridgeChat) throw streamErr;
                    setAssistantStatus(tr('assistant.streamFallback'));
                    finalReply = await windowRef.appBridge.chat({
                        messages: messagesForApi,
                        provider: cfg.provider,
                        retry: true
                    });
                }

                if (safetyTimer) clearTimeout(safetyTimer);
            } else if (canUseBridgeChat) {
                finalReply = await windowRef.appBridge.chat({
                    messages: messagesForApi,
                    provider: cfg.provider,
                    retry: false
                });
            } else if (canUseAndroidNativeChat) {
                const androidApiKey = String(cfg.androidApiKey || '').trim();
                if (!androidApiKey) throw new Error('NO_API_KEY');
                finalReply = await callAssistantAndroid(messagesForApi, { provider: cfg.provider });
            } else if (isAndroidRuntime()) {
                finalReply = await callAssistantAndroid(messagesForApi, { provider: cfg.provider });
            } else if (canUseWebDirectChat) {
                finalReply = await callAssistantAndroid(messagesForApi, { provider: cfg.provider });
            } else {
                throw new Error('ASSISTANT_BRIDGE_UNAVAILABLE');
            }

            if (!assistantMsg.content) {
                assistantMsg.content = finalReply || tr('assistant.noResponse');
                renderAssistantMessages();
            }

            const actionResult = handleAssistantAction(assistantMsg.content, { messageRef: assistantMsg, userText: text });
            if (actionResult?.handled) await speakAssistantText(actionResult.spokenText || '');
            else await speakAssistantText(assistantMsg.content);

            setAssistantStatus('');
        } catch (err) {
            const rawMsg = err?.message || tr('assistant.contactError');
            const sanitized = sanitizeAssistantErrorMessage(rawMsg);
            const msg = String(rawMsg) === 'ASSISTANT_BRIDGE_UNAVAILABLE'
                ? (isAndroidRuntime()
                    ? 'En Android este chat IA aún no está conectado al proveedor remoto. Puedes crear/editar eventos desde el formulario y consultar hoy/semana/mes desde el asistente.'
                    : 'El chat IA no está disponible por bridge en web/electron. Configura backend remoto o appBridge.chat.')
                : /NO_API_KEY|Falta API key/i.test(rawMsg)
                    ? (isAndroidRuntime() ? tr('assistant.apiKeyMissing') : tr('assistant.missingApiKey'))
                    : isInvalidApiKeyError(rawMsg)
                        ? tr('assistant.invalidApiKey')
                        : sanitized;

            appendAssistantMessage({ role: 'assistant', content: `⚠️ ${msg}` });
            setAssistantStatus(msg);
        } finally {
            setAssistantUnsubscribe(null);
            setAssistantBusy(false);
            scrollAssistantBottom();
        }
    }

    return { submit };
}