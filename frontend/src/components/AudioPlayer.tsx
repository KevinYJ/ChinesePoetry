import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Square, Repeat, Rewind, Volume2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';

interface AudioPlayerProps {
    text?: string;
    lines?: string[];
    audioUrl?: string;
    title?: string;
    onEnded?: () => void;
    onLineChange?: (index: number) => void;
    onLineChange?: (index: number) => void;
    variant?: 'default' | 'compact';
    autoPlay?: boolean;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ text, lines, audioUrl, title, onEnded, onLineChange, variant = 'default', autoPlay = false }) => {
    const { preferences } = useApp();
    const audioSettings = preferences.audioSettings || { repeatCount: 1, autoNext: false, playbackMode: 'sequential', voiceType: 'female' }; // Fallback
    const [isPlaying, setIsPlaying] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    // const [repeatCount, setRepeatCount] = useState(1); // Removed local state
    const [currentRepeat, setCurrentRepeat] = useState(0);
    const [showSettings, setShowSettings] = useState(false);

    // For TTS
    const synth = window.speechSynthesis;
    const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
    const currentLineRef = useRef<number>(-1);
    const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

    useEffect(() => {
        const loadVoices = () => {
            const vs = synth.getVoices();
            if (vs.length > 0) {
                setVoices(vs);
            }
        };

        loadVoices();

        // Handle async voice loading
        if (synth.onvoiceschanged !== undefined) {
            // We use a safe wrapper to avoid overwriting if we wanted to be polite, 
            // but effectively we just want to ensure WE get notified.
            // Since we are top level for this feature, assignment is okay-ish, 
            // but to be safer against multiple components:
            const existing = synth.onvoiceschanged;
            synth.onvoiceschanged = (e) => {
                if (typeof existing === 'function') existing.call(synth, e);
                loadVoices();
            };
        }

        // Do NOT set synth.onvoiceschanged = null on cleanup, 
        // as it removes the handler for the entire window/other components.
    }, []);

    // Helper to apply voice settings
    const applyVoiceSettings = (utterance: SpeechSynthesisUtterance) => {
        // Ensure we have voices
        let availableVoices = voices.length > 0 ? voices : synth.getVoices();

        // Proceed even if no voices found (to allow pitch shifting default voice)

        const type = audioSettings.voiceType || 'female';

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
            // Try to find a specifically child-like voice if possible, otherwise use high-pitched female
            selectedVoice = findBestMatch(['Child', 'Xiaoxiao']);
            if (!selectedVoice) selectedVoice = findBestMatch(femaleKeywords);
            // We don't mark native match for child usually unless we want standard pitch, 
            // but here we usually WANT pitch shift for child unless it's a specific child voice engine (rare).
            // treating Xiaoxiao as 'base' for child.
            isNativeMatch = false;
        } else {
            selectedVoice = findBestMatch(femaleKeywords);
            isNativeMatch = true;
        }

        // Fallback
        if (!selectedVoice) {
            selectedVoice = cnVoices.find(v => v.name.includes('Google')) || cnVoices[0] || voices[0];
            isNativeMatch = false;
        }

        if (selectedVoice) utterance.voice = selectedVoice;

        // Apply Pitch/Rate Correction
        if (type === 'child') {
            utterance.pitch = 1.6; // Higher pitch
            utterance.rate = 0.9;  // Slower
        } else if (type === 'male') {
            if (isNativeMatch) {
                // If it is a real male voice, keep natural
                utterance.pitch = 1.0;
                utterance.rate = 1.0;
            } else {
                // If simulating male using female/unknown voice, drop pitch significantly
                utterance.pitch = 0.75;
                utterance.rate = 0.95;
            }
        } else {
            utterance.pitch = 1.0;
            utterance.rate = 1.0;
        }
    };

    // For Audio File
    const audioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        // Cleanup on unmount
        return () => {
            stopAudio();
        };
    }, []);

    useEffect(() => {
        // Re-initialize if title or audioUrl changes (poem changed)
        stopAudio();

        if (autoPlay) {
            // Small timeout to ensure DOM/Audio is ready
            setTimeout(() => {
                startAudio();
            }, 300);
        }
    }, [title, audioUrl, autoPlay]);

    const handlePlay = () => {
        if (isPlaying && isPaused) {
            resumeAudio();
            return;
        }

        startAudio();
    };

    const speakLine = (index: number) => {
        if (!lines || index >= lines.length) {
            handleEnded();
            return;
        }

        currentLineRef.current = index;
        if (onLineChange) onLineChange(index);

        if (synth.speaking) {
            synth.cancel();
        }

        const lineText = lines[index];
        const utterance = new SpeechSynthesisUtterance(lineText);
        utterance.lang = 'zh-CN';
        applyVoiceSettings(utterance);

        utterance.onend = () => {
            // Check if we are still playing (wasn't stopped manually)
            // Note: onend fires even when cancel() is called, so we check isPlaying state or ref
            if (currentLineRef.current !== -1) {
                speakLine(index + 1);
            }
        };

        utteranceRef.current = utterance;
        synth.speak(utterance);
    };

    const startAudio = () => {
        setIsPlaying(true);
        setIsPaused(false);

        if (audioUrl) {
            if (!audioRef.current) {
                audioRef.current = new Audio(audioUrl);
                audioRef.current.onended = handleEnded;
            }
            audioRef.current.play().catch(e => console.error("Audio play failed:", e));
        } else {
            // TTS Mode
            if (lines && lines.length > 0) {
                speakLine(0);
            } else if (text) {
                // Component-level TTS fallback (less precise)
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.lang = 'zh-CN';
                applyVoiceSettings(utterance);
                utterance.onend = handleEnded;
                utteranceRef.current = utterance;
                synth.speak(utterance);
            }
        }
    };

    const pauseAudio = () => {
        setIsPlaying(true);
        setIsPaused(true);

        if (audioUrl && audioRef.current) {
            audioRef.current.pause();
        } else {
            synth.pause();
        }
    };

    const resumeAudio = () => {
        setIsPlaying(true);
        setIsPaused(false);

        if (audioUrl && audioRef.current) {
            audioRef.current.play();
        } else {
            synth.resume();
        }
    };

    const stopAudio = () => {
        setIsPlaying(false);
        setIsPaused(false);
        setCurrentRepeat(0);
        currentLineRef.current = -1;
        if (onLineChange) onLineChange(-1);

        if (audioUrl && audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
        } else {
            synth.cancel();
        }
    };

    const handleEnded = () => {
        if (currentRepeat + 1 < audioSettings.repeatCount) {
            setCurrentRepeat(prev => prev + 1);
            // Small delay before repeating
            setTimeout(() => {
                if (audioUrl && audioRef.current) {
                    audioRef.current.currentTime = 0;
                    audioRef.current.play();
                } else if (lines) {
                    speakLine(0);
                } else if (text && utteranceRef.current) {
                    synth.speak(utteranceRef.current);
                }
            }, 1000);
        } else {
            setIsPlaying(false);
            setIsPaused(false);
            setCurrentRepeat(0);
            currentLineRef.current = -1;
            if (onLineChange) onLineChange(-1);
            if (onEnded) onEnded();
        }
    };


    if (variant === 'compact') {
        return (
            <button
                onClick={isPlaying && !isPaused ? pauseAudio : handlePlay}
                style={{
                    display: 'flex', alignItems: 'center', gap: '3px',
                    background: isPlaying && !isPaused ? '#e17055' : '#f0f0f0',
                    color: isPlaying && !isPaused ? 'white' : '#666',
                    border: 'none', padding: '6px 12px', borderRadius: '20px', cursor: 'pointer',
                    fontSize: '0.9rem', transition: 'all 0.3s',
                    justifyContent: 'center',
                    minWidth: '100px'
                }}
            >
                {isPlaying && !isPaused ? <Pause size={16} /> : <Volume2 size={16} />}
                {isPlaying && !isPaused ? '暂停' : '听朗诵'}
            </button>
        );
    }

    return (
        <div className="audio-player" style={{
            background: 'linear-gradient(135deg, #fdfbfb 0%, #ebedee 100%)',
            padding: '1.5rem',
            borderRadius: '16px',
            boxShadow: '0 4px 15px rgba(0,0,0,0.05)',
            marginBottom: '2rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1rem',
            maxWidth: '400px',
            marginLeft: 'auto',
            marginRight: 'auto'
        }}>
            <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                color: '#555',
                fontSize: '0.9rem',
                marginBottom: '0.5rem'
            }}>
                <Volume2 size={18} />
                <span>{title || '语音朗诵'}</span>
                {isPlaying && (
                    <span style={{
                        marginLeft: '10px',
                        fontSize: '0.8rem',
                        color: '#888',
                        background: '#eee',
                        padding: '2px 8px',
                        borderRadius: '10px'
                    }}>
                        {currentRepeat + 1} / {audioSettings.repeatCount}
                    </span>
                )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={stopAudio}
                    style={{
                        background: '#f1f2f6',
                        border: 'none',
                        borderRadius: '50%',
                        width: '40px',
                        height: '40px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: '#747d8c'
                    }}
                    title="停止"
                >
                    <Square size={16} fill="currentColor" />
                </motion.button>

                <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={isPlaying && !isPaused ? pauseAudio : handlePlay}
                    style={{
                        background: 'linear-gradient(135deg, #6c5ce7 0%, #a29bfe 100%)',
                        border: 'none',
                        borderRadius: '50%',
                        width: '64px',
                        height: '64px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: 'white',
                        boxShadow: '0 4px 10px rgba(108, 92, 231, 0.3)'
                    }}
                >
                    {isPlaying && !isPaused ? (
                        <Pause size={28} fill="currentColor" />
                    ) : (
                        <Play size={28} fill="currentColor" style={{ marginLeft: '4px' }} />
                    )}
                </motion.button>

                <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setShowSettings(!showSettings)}
                    style={{
                        background: showSettings ? '#dfe4ea' : '#f1f2f6',
                        border: 'none',
                        borderRadius: '50%',
                        width: '40px',
                        height: '40px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: '#747d8c',
                        position: 'relative'
                    }}
                    title="设置"
                >
                    <Repeat size={18} />
                    {audioSettings.repeatCount > 1 && (
                        <div style={{
                            position: 'absolute',
                            top: '-5px',
                            right: '-5px',
                            background: '#ff6b6b',
                            color: 'white',
                            fontSize: '10px',
                            width: '16px',
                            height: '16px',
                            borderRadius: '50%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center'
                        }}>
                            {audioSettings.repeatCount}
                        </div>
                    )}
                </motion.button>
            </div>

            <AnimatePresence>
                {showSettings && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        style={{ overflow: 'hidden', width: '100%' }}
                    >
                        <div style={{
                            marginTop: '1rem',
                            padding: '1rem',
                            background: 'rgba(255,255,255,0.5)',
                            borderRadius: '12px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between'
                        }}>
                            <span style={{ fontSize: '0.9rem', color: '#666' }}>重复次数:</span>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                {[1, 2, 3, 5, 10].map(count => (
                                    <button
                                        key={count}
                                        // onClick={() => updateAudioSettings({ repeatCount: count })} // Removed write access from here, moved to modal
                                        style={{
                                            background: audioSettings.repeatCount === count ? '#6c5ce7' : '#fff',
                                            color: audioSettings.repeatCount === count ? '#fff' : '#666',
                                            border: '1px solid #ddd',
                                            width: '24px',
                                            height: '24px',
                                            borderRadius: '50%',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '0.8rem',
                                            cursor: 'pointer',
                                            transition: 'all 0.2s'
                                        }}
                                    >
                                        {count}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default AudioPlayer;
