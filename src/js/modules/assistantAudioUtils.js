export function createAssistantAudioUtils({
    windowRef = window,
    audioRef = { current: null }
} = {}) {
    function base64ToUint8Array(base64 = '') {
        const clean = String(base64 || '').trim();
        if (!clean) return new Uint8Array();
        const normalized = clean.includes(',') ? clean.split(',').pop() : clean;
        const binary = windowRef.atob(normalized);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
        return bytes;
    }

    function bytesToBase64(bytes = new Uint8Array()) {
        const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
        let bin = '';
        const chunkSize = 0x8000;
        for (let i = 0; i < arr.length; i += chunkSize) {
            const sub = arr.subarray(i, i + chunkSize);
            bin += String.fromCharCode(...sub);
        }
        return windowRef.btoa(bin);
    }

    function stopAssistantAudio() {
        if (!audioRef.current) return;
        try { audioRef.current.pause(); } catch (_e) { /* no-op */ }
        audioRef.current = null;
    }

    async function playAssistantAudioBytes(bytes, mimeType = 'audio/mpeg') {
        const payload = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || []);
        if (!payload.length) throw new Error('EMPTY_TTS_AUDIO');

        stopAssistantAudio();

        const blob = new Blob([payload], { type: mimeType || 'audio/mpeg' });
        const url = windowRef.URL.createObjectURL(blob);
        const audio = new windowRef.Audio(url);
        audioRef.current = audio;

        audio.onended = () => windowRef.URL.revokeObjectURL(url);
        audio.onerror = () => windowRef.URL.revokeObjectURL(url);

        await audio.play();
        return true;
    }

    return {
        base64ToUint8Array,
        bytesToBase64,
        stopAssistantAudio,
        playAssistantAudioBytes
    };
}