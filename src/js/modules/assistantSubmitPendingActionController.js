export function createAssistantSubmitPendingActionController({
    getPendingAction,
    setPendingAction,
    isAssistantCancelText,
    isAssistantConfirmText,
    getEvents,
    saveEvents,
    renderAll,
    notifier,
    assistantShortText,
    formatEventLine
}) {
    function hasPending() {
        return !!getPendingAction();
    }

    function applyPendingAction() {
        const pending = getPendingAction();
        if (!pending) return null;

        const events = getEvents();
        const index = events.findIndex((ev) => ev.id === pending.eventId);
        if (index === -1) {
            setPendingAction(null);
            return assistantShortText('eventNotFound');
        }

        if (pending.type === 'delete') {
            const current = events[index];
            const filtered = events.filter((ev) => ev.id !== current.id);
            saveEvents(filtered);
            renderAll();
            try { notifier.cancelFor(current.id); } catch (_e) { /* no-op */ }
            setPendingAction(null);
            return assistantShortText('eventDeleted', { event: formatEventLine(current) });
        }

        if (pending.type === 'update') {
            events[index] = pending.nextEvent;
            saveEvents(events);
            renderAll();
            setPendingAction(null);
            return assistantShortText('eventUpdated', { event: formatEventLine(events[index]) });
        }

        setPendingAction(null);
        return null;
    }

    function handleDecision(text = '') {
        if (!hasPending()) return { handled: false };

        if (isAssistantCancelText(text)) {
            setPendingAction(null);
            return {
                handled: true,
                reply: assistantShortText('actionCancelled'),
                status: assistantShortText('actionCancelled'),
                speak: false
            };
        }

        if (isAssistantConfirmText(text)) {
            const reply = applyPendingAction() || assistantShortText('eventNotFound');
            return {
                handled: true,
                reply,
                status: '',
                speak: true
            };
        }

        return {
            handled: true,
            reply: assistantShortText('pendingNeedDecision'),
            status: assistantShortText('pendingNeedDecision'),
            speak: false
        };
    }

    return {
        hasPending,
        handleDecision
    };
}