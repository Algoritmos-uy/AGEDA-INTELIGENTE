export function createAssistantSubmitQuickRangeController({
    isAssistantCreateIntent,
    detectAssistantRange,
    getEventsByRange,
    formatAssistantEvents,
    appendAssistantMessage,
    speakAssistantText,
    setAssistantStatus,
    setAssistantBusy,
    scrollAssistantBottom
}) {
    async function tryHandle(text = '') {
        const quickRange = isAssistantCreateIntent(text) ? null : detectAssistantRange(text);
        if (!quickRange) return false;

        const list = getEventsByRange(quickRange);
        const reply = formatAssistantEvents(list, quickRange);

        appendAssistantMessage({ role: 'assistant', content: reply });
        await speakAssistantText(reply);
        setAssistantStatus('');
        setAssistantBusy(false);
        scrollAssistantBottom();
        return true;
    }

    return { tryHandle };
}