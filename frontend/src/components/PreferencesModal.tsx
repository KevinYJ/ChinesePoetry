import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { X, Check, Volume2, Repeat, SkipForward, Shuffle, ListOrdered } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface PreferencesModalProps {
    onClose: () => void;
}

const AVAILABLE_TAGS = ['Nature', 'Tang', 'Song', 'Love', 'Sad', 'Nostalgia', 'Kids', 'Spring', 'Winter'];

// Extended list of avatars
const AVAILABLE_AVATARS = [
    '👨', '👩', '👴', '👵',
    '👦', '👧', '👶', '🧑',
    '🐯', '🐼', '🐰', '🦁', '🦊', '🐨'
];

const PreferencesModal: React.FC<PreferencesModalProps> = ({ onClose }) => {
    const { preferences, updatePreferences, activeProfile, updateProfile } = useApp();
    const [selectedTags, setSelectedTags] = useState(preferences.favoriteTags || []);
    const [difficulty, setDifficulty] = useState(preferences.targetDifficulty);
    const [selectedAvatar, setSelectedAvatar] = useState(activeProfile?.avatar || '😊');

    // Audio Settings State
    const [audioSettings, setAudioSettings] = useState(preferences.audioSettings || {
        repeatCount: 1,
        autoNext: false,
        playbackMode: 'sequential'
    });

    const toggleTag = (tag: string) => {
        setSelectedTags(prev =>
            prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
        );
    };

    const handleSave = async () => {
        updatePreferences({
            favoriteTags: selectedTags,
            targetDifficulty: difficulty,
            audioSettings: audioSettings // Save audio settings
        });
        if (activeProfile && selectedAvatar !== activeProfile.avatar) {
            await updateProfile({ avatar: selectedAvatar });
        }
        onClose();
    };

    return (
        <div
            onClick={onClose}
            style={{
                position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
                background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                zIndex: 1000,
                backdropFilter: 'blur(5px)'
            }}
        >
            <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                onClick={(e) => e.stopPropagation()}
                style={{
                    background: 'white',
                    padding: '2rem',
                    borderRadius: '24px',
                    width: '90%',
                    maxWidth: '500px',
                    color: '#333',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
                    maxHeight: '90vh',
                    overflowY: 'auto',
                    position: 'relative' // Ensure relative positioning for absolute button
                }}
            >
                <button
                    onClick={onClose}
                    style={{
                        position: 'absolute', top: '1rem', right: '1rem',
                        background: 'none', border: 'none', cursor: 'pointer', color: '#888',
                        zIndex: 20 // Ensure above header
                    }}
                >
                    <X size={24} />
                </button>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', position: 'sticky', top: 0, background: 'white', zIndex: 10, paddingBottom: '10px', borderBottom: '1px solid #eee' }}>
                    <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800 }}>偏好设置</h2>
                </div>

                <section style={{ marginBottom: '2rem' }}>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: '#555' }}>音频设置</h3>
                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', color: '#666' }}>重复次数:</label>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <Repeat size={20} color="#555" />
                            <input
                                type="number"
                                min="1"
                                max="5"
                                value={audioSettings.repeatCount}
                                onChange={(e) => setAudioSettings(prev => ({ ...prev, repeatCount: parseInt(e.target.value) }))}
                                style={{
                                    width: '60px',
                                    padding: '8px',
                                    borderRadius: '8px',
                                    border: '1px solid #ddd',
                                    textAlign: 'center'
                                }}
                            />
                        </div>
                    </div>
                    <div style={{ marginBottom: '1rem' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#666' }}>
                            <SkipForward size={20} color="#555" />
                            自动播放下一首:
                            <input
                                type="checkbox"
                                checked={audioSettings.autoNext}
                                onChange={(e) => setAudioSettings(prev => ({ ...prev, autoNext: e.target.checked }))}
                                style={{ transform: 'scale(1.2)' }}
                            />
                        </label>
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', color: '#666' }}>播放模式:</label>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <button
                                onClick={() => setAudioSettings(prev => ({ ...prev, playbackMode: 'sequential' }))}
                                style={{
                                    padding: '8px 16px',
                                    borderRadius: '20px',
                                    border: `1px solid ${audioSettings.playbackMode === 'sequential' ? '#54a0ff' : '#ddd'}`,
                                    background: audioSettings.playbackMode === 'sequential' ? '#e0efff' : 'transparent',
                                    color: audioSettings.playbackMode === 'sequential' ? '#54a0ff' : '#666',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '5px'
                                }}
                            >
                                <ListOrdered size={18} /> 顺序
                            </button>
                            <button
                                onClick={() => setAudioSettings(prev => ({ ...prev, playbackMode: 'shuffle' }))}
                                style={{
                                    padding: '8px 16px',
                                    borderRadius: '20px',
                                    border: `1px solid ${audioSettings.playbackMode === 'shuffle' ? '#54a0ff' : '#ddd'}`,
                                    background: audioSettings.playbackMode === 'shuffle' ? '#e0efff' : 'transparent',
                                    color: audioSettings.playbackMode === 'shuffle' ? '#54a0ff' : '#666',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '5px'
                                }}
                            >
                                <Shuffle size={18} /> 随机
                            </button>
                        </div>
                    </div>

                    <div style={{ marginTop: '1rem' }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', color: '#666' }}>声音类型:</label>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            {[
                                { id: 'female', label: '👩 女声' },
                                { id: 'male', label: '👨 男声' },
                                { id: 'child', label: '👶 童声' }
                            ].map(voice => (
                                <button
                                    key={voice.id}
                                    onClick={() => setAudioSettings(prev => ({ ...prev, voiceType: voice.id as 'female' | 'male' | 'child' }))}
                                    style={{
                                        padding: '8px 16px',
                                        borderRadius: '20px',
                                        border: `1px solid ${audioSettings.voiceType === voice.id || (!audioSettings.voiceType && voice.id === 'female') ? '#54a0ff' : '#ddd'}`,
                                        background: audioSettings.voiceType === voice.id || (!audioSettings.voiceType && voice.id === 'female') ? '#e0efff' : 'transparent',
                                        color: audioSettings.voiceType === voice.id || (!audioSettings.voiceType && voice.id === 'female') ? '#54a0ff' : '#666',
                                        cursor: 'pointer',
                                        fontWeight: 500,
                                        transition: 'all 0.2s'
                                    }}
                                >
                                    {voice.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </section>

                <section style={{ marginBottom: '2rem' }}>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: '#555' }}>我的头像</h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                        {AVAILABLE_AVATARS.map(avatar => {
                            const isSelected = selectedAvatar === avatar;
                            return (
                                <button
                                    key={avatar}
                                    onClick={() => setSelectedAvatar(avatar)}
                                    style={{
                                        background: isSelected ? '#edf2ff' : 'transparent',
                                        border: isSelected ? '2px solid #54a0ff' : '1px solid transparent',
                                        fontSize: '2rem',
                                        padding: '8px',
                                        borderRadius: '12px',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s',
                                        transform: isSelected ? 'scale(1.1)' : 'scale(1)'
                                    }}
                                >
                                    {avatar}
                                </button>
                            );
                        })}
                    </div>
                </section>

                <section style={{ marginBottom: '2rem' }}>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: '#555' }}>学习难度 ({difficulty})</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <span style={{ fontSize: '1.5rem' }}>🐣</span>
                        <input
                            type="range"
                            min="1"
                            max="5"
                            value={difficulty}
                            onChange={(e) => setDifficulty(parseInt(e.target.value))}
                            style={{ flex: 1, height: '8px', borderRadius: '4px', accentColor: '#54a0ff' }}
                        />
                        <span style={{ fontSize: '1.5rem' }}>🎓</span>
                    </div>
                </section>

                <section style={{ marginBottom: '2rem' }}>
                    <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: '#555' }}>我喜欢的主题</h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        {AVAILABLE_TAGS.map(tag => {
                            const isSelected = selectedTags.includes(tag);
                            return (
                                <button
                                    key={tag}
                                    onClick={() => toggleTag(tag)}
                                    style={{
                                        background: isSelected ? '#54a0ff' : '#f0f2f5',
                                        color: isSelected ? 'white' : '#666',
                                        border: 'none',
                                        padding: '8px 16px',
                                        borderRadius: '20px',
                                        cursor: 'pointer',
                                        fontWeight: 600,
                                        transition: 'all 0.2s'
                                    }}
                                >
                                    {tag}
                                </button>
                            );
                        })}
                    </div>
                </section>

                <button
                    onClick={handleSave}
                    style={{
                        width: '100%',
                        padding: '16px',
                        background: '#333',
                        color: 'white',
                        border: 'none',
                        borderRadius: '16px',
                        fontSize: '1.1rem',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '10px',
                        cursor: 'pointer',
                        boxShadow: '0 4px 15px rgba(0,0,0,0.1)'
                    }}
                >
                    <Check size={20} /> 保存设置
                </button>
            </motion.div>
        </div>
    );
};

export default PreferencesModal;
