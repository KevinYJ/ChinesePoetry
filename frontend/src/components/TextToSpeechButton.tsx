import React, { useState, useEffect } from 'react';
import { Volume2, Square } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface TextToSpeechButtonProps {
    text: string;
}

const TextToSpeechButton: React.FC<TextToSpeechButtonProps> = ({ text }) => {
    const { preferences } = useApp();
    const [isSpeaking, setIsSpeaking] = useState(false);
    const synth = window.speechSynthesis;
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

    // Hold reference to utterance to prevent Garbage Collection
    const utteranceRef = React.useRef<SpeechSynthesisUtterance | null>(null);

    useEffect(() => {
        const loadVoices = () => {
            const vs = synth.getVoices();
            if (vs.length > 0) setVoices(vs);
        };
        loadVoices();

        // Safer event listener
        if (synth.onvoiceschanged !== undefined) {
            const existing = synth.onvoiceschanged;
            synth.onvoiceschanged = (e) => {
                if (typeof existing === 'function') existing.call(synth, e);
                loadVoices();
            };
        }
        // Do NOT remove global handler
    }, []);

    useEffect(() => {
        // Cleanup speaking on unmount or stop
        return () => {
            // Only cancel if this component was speaking
            if (isSpeaking) {
                synth.cancel();
            }
        };
    }, []); // Run only on mount/unmount logic for general cleanup? Actually isSpeaking dep was correct for toggling.
    // The previous code had: }, [isSpeaking]); which is fine.

    const handleSpeak = () => {
        if (isSpeaking) {
            synth.cancel();
            setIsSpeaking(false);
            return;
        }

        // Stop any other current speech
        synth.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        utteranceRef.current = utterance; // Store ref
        utterance.lang = 'zh-CN';

        // Apply Voice Settings
        let availableVoices = voices.length > 0 ? voices : synth.getVoices();
        const type = preferences.audioSettings?.voiceType || 'female';

        // Filter for Chinese voices
        const cnVoices = availableVoices.filter(v => v.lang.includes('zh') || v.lang.includes('CN') || v.name.includes('Chinese') || v.name.includes('普通话') || v.lang === 'zh');

        // Priority Keywords
        const highQualityKeywords = ['Natural', 'Online', 'Xiaoxiao', 'Yunxi'];
        const maleKeywords = ['Male', 'Man', 'Kangkang', 'Yunxi', '男'];
        const femaleKeywords = ['Female', 'Woman', 'Xiaoxiao', '女'];

        const findBestMatch = (keywords: string[]) => {
            // 1. Try High Quality + Keywords
            let match = cnVoices.find(v => highQualityKeywords.some(hq => v.name.includes(hq)) && keywords.some(k => v.name.includes(k)));
            if (match) return match;
            // 2. Try Keywords only
            return cnVoices.find(v => keywords.some(k => v.name.includes(k)));
        };

        let selectedVoice = null;
        let isNativeMatch = false;

        if (type === 'male') {
            selectedVoice = findBestMatch(maleKeywords);
            if (selectedVoice) isNativeMatch = true;
        } else if (type === 'child') {
            selectedVoice = findBestMatch(['Child', 'Xiaoxiao']);
            if (!selectedVoice) selectedVoice = findBestMatch(femaleKeywords);
            isNativeMatch = false;
        } else {
            selectedVoice = findBestMatch(femaleKeywords);
            isNativeMatch = true;
        }

        if (!selectedVoice) {
            selectedVoice = cnVoices.find(v => v.name.includes('Google')) || cnVoices[0] || voices[0];
            isNativeMatch = false;
        }

        if (selectedVoice) utterance.voice = selectedVoice;

        if (type === 'child') {
            utterance.pitch = 1.6;
            utterance.rate = 0.9;
        } else if (type === 'male') {
            if (isNativeMatch) {
                utterance.pitch = 1.0;
                utterance.rate = 1.0;
            } else {
                utterance.pitch = 0.75;
                utterance.rate = 0.95;
            }
        } else {
            utterance.pitch = 1.0;
            utterance.rate = 1.0;
        }
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        setIsSpeaking(true);
        synth.speak(utterance);
    };

    return (
        <button
            onClick={handleSpeak}
            style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: isSpeaking ? '#e17055' : '#1976d2',
                padding: '2px 6px',
                display: 'flex',
                alignItems: 'center',
                gap: '3px',
                transition: 'all 0.2s',
                fontSize: '0.8rem',
                fontWeight: 500
            }}
            title={isSpeaking ? "停止朗读" : "朗读"}
        >
            {isSpeaking ? <Square size={14} fill="currentColor" /> : <Volume2 size={14} />}
            <span>{isSpeaking ? "停止" : "朗读"}</span>
        </button>
    );
};

export default TextToSpeechButton;
