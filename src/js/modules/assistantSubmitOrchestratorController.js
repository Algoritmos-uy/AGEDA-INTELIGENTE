export function createAssistantSubmitOrchestratorController(deps) {
    const {
        getAssistantInput,
        getPendingTtsSetup,
        appendAssistantMessage,
        renderAssistantMessages,
        saveAssistantHistory,
        scrollAssistantBottom,
        assistantSubmitTtsSetupController,
        assistantSubmitCommandController,
        assistantSubmitPendingActionController,
        assistantSubmitLocalIntentController,
        assistantSubmitQuickRangeController,
        assistantSubmitRemoteController,
        assistantShortText,
        shouldStartTtsSetupFlow,
        getAssistantManualHelp,
        speakAssistantText,
        setAssistantStatus,
        setAssistantBusy
    } = deps;

    async function submit() {
        const assistantInput = getAssistantInput();
        if (!assistantInput) return;
        const text = assistantInput.value.trim();
        if (!text) return;

        if (getPendingTtsSetup()) {
            appendAssistantMessage({ role: 'user', content: text });
            assistantInput.value = '';

            const pendingResult = await assistantSubmitTtsSetupController.tryHandlePending(text);
            if (pendingResult.handled) {
                if (pendingResult.shouldPersist) {
                    renderAssistantMessages();
                    saveAssistantHistory();
                    scrollAssistantBottom();
                }
                return;
            }
        }

        if (await assistantSubmitCommandController.tryHandle(text)) return;

        if (assistantSubmitPendingActionController.hasPending()) {
            appendAssistantMessage({ role: 'user', content: text });
            assistantInput.value = '';

            const decision = assistantSubmitPendingActionController.handleDecision(text);
            if (decision.handled) {
                appendAssistantMessage({ role: 'assistant', content: decision.reply });
                setAssistantStatus(decision.status);
                if (decision.speak) await speakAssistantText(decision.reply);
                return;
            }

            const msg = assistantShortText('pendingNeedDecision');
            appendAssistantMessage({ role: 'assistant', content: msg });
            setAssistantStatus(msg);
            return;
        }

        appendAssistantMessage({ role: 'user', content: text });
        assistantInput.value = '';

        if (shouldStartTtsSetupFlow(text)) {
            await assistantSubmitTtsSetupController.tryStartFlow(text);
            setAssistantBusy(false);
            scrollAssistantBottom();
            return;
        }

        const localManualHelp = getAssistantManualHelp(text);
        if (localManualHelp) {
            appendAssistantMessage({ role: 'assistant', content: localManualHelp });
            await speakAssistantText(localManualHelp);
            setAssistantStatus('');
            setAssistantBusy(false);
            scrollAssistantBottom();
            return;
        }

        setAssistantStatus('Enviando...');
        setAssistantBusy(true);

        if (await assistantSubmitLocalIntentController.tryHandle(text)) return;
        if (await assistantSubmitQuickRangeController.tryHandle(text)) return;

        await assistantSubmitRemoteController.submit(text);
    }

    return { submit };
}