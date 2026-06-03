export function createAssistantSubmitLocalIntentController({
    parseAssistantRescheduleFromText,
    parseAssistantCreateFromText,
    parseAssistantDeleteFromText,
    parseAssistantAttendanceFromText,
    handleAssistantAction,
    speakAssistantText,
    setAssistantStatus,
    setAssistantBusy,
    scrollAssistantBottom
}) {
    async function tryHandle(text = '') {
        const parsers = [
            parseAssistantRescheduleFromText,
            parseAssistantCreateFromText,
            parseAssistantDeleteFromText,
            parseAssistantAttendanceFromText
        ];

        for (const parse of parsers) {
            const action = parse(text);
            if (!action) continue;

            const actionResult = handleAssistantAction(JSON.stringify(action), { userText: text });
            if (actionResult?.handled) {
                await speakAssistantText(actionResult.spokenText || '');
                setAssistantStatus('');
                setAssistantBusy(false);
                scrollAssistantBottom();
                return true;
            }
        }

        return false;
    }

    return { tryHandle };
}