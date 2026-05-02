import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Award } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/achievements';
import { useApp } from '../context/AppContext';

interface AchievementsModalProps {
    onClose: () => void;
}

const AchievementsModal: React.FC<AchievementsModalProps> = ({ onClose }) => {
    const { preferences } = useApp();
    const unlocked = preferences.unlockedAchievements || [];

    const total = ACHIEVEMENTS.length;
    const earned = unlocked.length;

    return (
        <div
            onClick={onClose}
            style={{
                position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
                background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center',
                zIndex: 1000
            }}
        >
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={(e) => e.stopPropagation()}
                style={{
                    background: '#fff', padding: '2rem', borderRadius: '16px',
                    width: '90%', maxWidth: '600px', maxHeight: '80vh', overflowY: 'auto',
                    position: 'relative'
                }}
            >
                <button
                    onClick={onClose}
                    style={{
                        position: 'absolute', top: '1rem', right: '1rem',
                        background: 'none', border: 'none', cursor: 'pointer', color: '#888'
                    }}
                >
                    <X size={24} />
                </button>

                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{
                        background: '#feca57', width: '64px', height: '64px', borderRadius: '50%',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto',
                        boxShadow: '0 4px 15px rgba(254, 202, 87, 0.4)'
                    }}>
                        <Award size={32} color="white" />
                    </div>
                    <h2 style={{ fontSize: '1.8rem', margin: '0 0 0.5rem 0' }}>我的成就</h2>
                    <p style={{ color: '#666', margin: 0 }}>
                        已解锁 {earned} / {total} 个徽章
                    </p>
                    <div style={{
                        background: '#f1f2f6', height: '8px', borderRadius: '4px', margin: '1rem auto 0 auto',
                        width: '80%', overflow: 'hidden'
                    }}>
                        <div style={{
                            background: '#ff9f43', height: '100%', width: `${(earned / total) * 100}%`,
                            transition: 'width 0.5s ease-out'
                        }} />
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '1.5rem' }}>
                    {ACHIEVEMENTS.map(ach => {
                        const isUnlocked = unlocked.includes(ach.id);
                        return (
                            <div key={ach.id} style={{
                                background: isUnlocked ? '#fff' : '#f8f8f8',
                                border: isUnlocked ? '2px solid #ff9f43' : '1px dashed #ddd',
                                borderRadius: '12px',
                                padding: '1rem',
                                textAlign: 'center',
                                opacity: isUnlocked ? 1 : 0.6,
                                filter: isUnlocked ? 'none' : 'grayscale(100%)',
                                transition: 'all 0.3s'
                            }}>
                                <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>
                                    {ach.icon}
                                </div>
                                <h3 style={{ fontSize: '1rem', margin: '0 0 0.5rem 0', color: '#333' }}>
                                    {ach.title}
                                </h3>
                                <p style={{ fontSize: '0.8rem', color: '#888', margin: 0, lineHeight: 1.4 }}>
                                    {ach.description}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </motion.div>
        </div>
    );
};

export default AchievementsModal;
