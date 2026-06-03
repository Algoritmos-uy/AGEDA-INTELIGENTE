export function createAssistantThreadController({
    messages,
    assistantHistoryStore,
    assistantStatusUi,
    assistantInput,
    tr,
    setAssistantStatus
}) {
    function renderAssistantMessages() {
        assistantStatusUi.renderAssistantMessages(messages);
    }

    function saveAssistantHistory() {
        assistantHistoryStore.saveAssistantHistory(messages);
    }

    function loadAssistantHistory() {
        const loaded = assistantHistoryStore.loadAssistantHistory();
        if (!loaded.length) return;
        messages.push(...loaded);
        renderAssistantMessages();
    }

    function appendAssistantMessage(message) {
        messages.push(message);
        renderAssistantMessages();
        saveAssistantHistory();
    }

    function clearAssistantThread() {
        messages.length = 0;
        saveAssistantHistory();
        renderAssistantMessages();
        setAssistantStatus(tr('assistant.scopeHint'));
        if (assistantInput) assistantInput.value = '';
    }

    return {
        renderAssistantMessages,
        saveAssistantHistory,
        loadAssistantHistory,
        appendAssistantMessage,
        clearAssistantThread
    };
}