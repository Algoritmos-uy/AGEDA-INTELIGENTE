export function createAssistantStatusUi({
    assistantStatusEl,
    assistantSendBtn,
    assistantInput,
    assistantVoiceBtn,
    assistantThread,
    requestAnimationFrameFn = (cb) => requestAnimationFrame(cb),
    toPlainAssistantText
}) {
    function setAssistantStatus(text) {
        if (assistantStatusEl) assistantStatusEl.textContent = text || '';
    }

    function setAssistantBusy(isBusy) {
        const disabled = !!isBusy;
        if (assistantSendBtn) assistantSendBtn.disabled = disabled;
        if (assistantInput) assistantInput.disabled = disabled;
        if (assistantVoiceBtn) assistantVoiceBtn.disabled = disabled;
    }

    function scrollAssistantBottom() {
        if (!assistantThread) return;
        requestAnimationFrameFn(() => {
            assistantThread.scrollTop = assistantThread.scrollHeight;
        });
    }

    function renderAssistantMessages(messages = [], { limit = 20 } = {}) {
        if (!assistantThread) return;
        assistantThread.innerHTML = '';
        const doc = assistantThread.ownerDocument || document;
        messages.slice(-limit).forEach((msg) => {
            const div = doc.createElement('div');
            div.className = `assistant-msg assistant-msg--${msg.role}`;
            div.textContent = msg.role === 'assistant'
                ? toPlainAssistantText(msg.content)
                : String(msg.content || '');
            assistantThread.appendChild(div);
        });
    }

    return {
        setAssistantStatus,
        setAssistantBusy,
        scrollAssistantBottom,
        renderAssistantMessages
    };
}