import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Play, Trash2, StopCircle } from 'lucide-react';

const AudioRecorder: React.FC = () => {
    const [isRecording, setIsRecording] = useState(false);
    const [audioUrl, setAudioUrl] = useState<string | null>(null);
    const [permissionError, setPermissionError] = useState(false);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);
    const [isPlaying, setIsPlaying] = useState(false);
    const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    audioChunksRef.current.push(event.data);
                }
            };

            mediaRecorder.onstop = () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
                const url = URL.createObjectURL(audioBlob);
                setAudioUrl(url);

                // Stop all tracks to release microphone
                stream.getTracks().forEach(track => track.stop());
            };

            mediaRecorder.start();
            setIsRecording(true);
            setPermissionError(false);
        } catch (err) {
            console.error("Error accessing microphone:", err);
            setPermissionError(true);
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    const deleteRecording = () => {
        if (audioUrl) {
            URL.revokeObjectURL(audioUrl);
            setAudioUrl(null);
            setIsPlaying(false);
        }
    };

    const playRecording = () => {
        if (audioUrl) {
            if (!audioPlayerRef.current) {
                audioPlayerRef.current = new Audio(audioUrl);
                audioPlayerRef.current.onended = () => setIsPlaying(false);
            }
            audioPlayerRef.current.play();
            setIsPlaying(true);
        }
    };

    useEffect(() => {
        return () => {
            // Cleanup on unmount
            if (audioUrl) {
                URL.revokeObjectURL(audioUrl);
            }
        };
    }, [audioUrl]);

    if (permissionError) {
        return (
            <div style={{ color: '#ff6b6b', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                <span>❌ 无法访问麦克风</span>
            </div>
        );
    }

    if (audioUrl) {
        return (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                    onClick={playRecording}
                    disabled={isPlaying}
                    style={{
                        display: 'flex', alignItems: 'center', gap: '5px',
                        background: isPlaying ? '#a29bfe' : '#6c5ce7',
                        color: 'white',
                        border: 'none', padding: '8px 16px', borderRadius: '20px', cursor: isPlaying ? 'default' : 'pointer',
                        fontSize: '0.9rem', transition: 'all 0.3s'
                    }}
                >
                    <Play size={16} /> {isPlaying ? '播放中...' : '回放录音'}
                </button>
                <button
                    onClick={deleteRecording}
                    style={{
                        background: '#ff7675',
                        color: 'white',
                        border: 'none', padding: '8px', borderRadius: '50%', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}
                    title="删除录音"
                >
                    <Trash2 size={16} />
                </button>
            </div>
        );
    }

    return (
        <button
            onClick={isRecording ? stopRecording : startRecording}
            style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                background: isRecording ? '#ff4757' : '#f0f0f0',
                color: isRecording ? 'white' : '#666',
                border: 'none', padding: '8px 16px', borderRadius: '20px', cursor: 'pointer',
                fontSize: '0.9rem', transition: 'all 0.3s'
            }}
        >
            {isRecording ? <Square size={16} fill="white" /> : <Mic size={16} />}
            {isRecording ? '停止录音' : '跟读录音'}
        </button>
    );
};

export default AudioRecorder;
