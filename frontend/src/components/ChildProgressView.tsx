import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, BookOpen, Trophy, Calendar } from 'lucide-react';
import { User, Poem, UserProgress } from '../types';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import PoemDetail from './PoemDetail';

interface ChildProgressViewProps {
    child: any; // Child user with learningCount
    onClose: () => void;
}

const ChildProgressView: React.FC<ChildProgressViewProps> = ({ child, onClose }) => {
    const { poems } = useApp();
    const [progress, setProgress] = useState<Record<string, UserProgress>>({});
    const [loading, setLoading] = useState(true);
    const [selectedPoem, setSelectedPoem] = useState<Poem | null>(null);

    useEffect(() => {
        loadChildProgress();
    }, [child.id]);

    const loadChildProgress = async () => {
        try {
            const userData = await api.getUserState(child.id);
            setProgress(userData.progress);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const learnedPoems = poems.filter(p => progress[p.id]);
    const totalReviews = Object.values(progress).reduce((sum, p) => sum + p.reviewCount, 0);

    if (selectedPoem) {
        return (
            <PoemDetail
                poem={selectedPoem}
                onBack={() => setSelectedPoem(null)}
                onReview={() => { }}
                isReadOnly={true}
            />
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: 'rgba(0,0,0,0.5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 1000,
                padding: '2rem'
            }}
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                onClick={(e) => e.stopPropagation()}
                style={{
                    background: 'white',
                    borderRadius: '16px',
                    maxWidth: '600px',
                    width: '100%',
                    maxHeight: '80vh',
                    overflow: 'auto',
                    padding: '2rem',
                    position: 'relative'
                }}
            >
                <button
                    onClick={onClose}
                    style={{
                        position: 'absolute',
                        top: '1rem',
                        right: '1rem',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#666'
                    }}
                >
                    <X size={24} />
                </button>

                <div style={{ marginBottom: '2rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                        <span style={{ fontSize: '3rem' }}>{child.avatar}</span>
                        <div>
                            <h2 style={{ margin: 0, fontSize: '1.5rem' }}>{child.name}</h2>
                            <p style={{ margin: '0.25rem 0 0 0', color: '#666' }}>学习进度</p>
                        </div>
                    </div>
                </div>

                {loading ? (
                    <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>加载中...</div>
                ) : (
                    <>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
                            <div style={{ background: '#f0f9ff', padding: '1rem', borderRadius: '8px', textAlign: 'center' }}>
                                <BookOpen size={24} style={{ margin: '0 auto 0.5rem', color: '#3498db' }} />
                                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#3498db' }}>{learnedPoems.length}</div>
                                <div style={{ fontSize: '0.8rem', color: '#666' }}>已学诗词</div>
                            </div>
                            <div style={{ background: '#fef3f2', padding: '1rem', borderRadius: '8px', textAlign: 'center' }}>
                                <Trophy size={24} style={{ margin: '0 auto 0.5rem', color: '#e74c3c' }} />
                                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#e74c3c' }}>{totalReviews}</div>
                                <div style={{ fontSize: '0.8rem', color: '#666' }}>复习次数</div>
                            </div>
                            <div style={{ background: '#f0fdf4', padding: '1rem', borderRadius: '8px', textAlign: 'center' }}>
                                <Calendar size={24} style={{ margin: '0 auto 0.5rem', color: '#27ae60' }} />
                                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: '#27ae60' }}>
                                    {learnedPoems.filter(p => {
                                        const prog = progress[p.id];
                                        return prog && prog.nextReviewDate <= Date.now();
                                    }).length}
                                </div>
                                <div style={{ fontSize: '0.8rem', color: '#666' }}>待复习</div>
                            </div>
                        </div>

                        <div>
                            <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>学习的诗词</h3>
                            {learnedPoems.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '2rem', color: '#999' }}>
                                    还没有学习任何诗词
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                    {learnedPoems.map(poem => {
                                        const prog = progress[poem.id];
                                        return (
                                            <div
                                                key={poem.id}
                                                onClick={() => setSelectedPoem(poem)}
                                                style={{
                                                    padding: '0.75rem',
                                                    background: '#f9f9f9',
                                                    borderRadius: '8px',
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    alignItems: 'center',
                                                    cursor: 'pointer',
                                                    transition: 'background 0.2s'
                                                }}
                                                onMouseEnter={(e) => e.currentTarget.style.background = '#e8e8e8'}
                                                onMouseLeave={(e) => e.currentTarget.style.background = '#f9f9f9'}
                                            >
                                                <div>
                                                    <div style={{ fontWeight: 'bold' }}>{poem.title}</div>
                                                    <div style={{ fontSize: '0.8rem', color: '#666' }}>
                                                        {poem.author} · {poem.dynasty}
                                                    </div>
                                                </div>
                                                <div style={{ textAlign: 'right', fontSize: '0.8rem', color: '#666' }}>
                                                    <div>复习 {prog.reviewCount} 次</div>
                                                    <div>熟练度 {prog.easeFactor.toFixed(1)}</div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    </>
                )}
            </motion.div>
        </motion.div>
    );
};

export default ChildProgressView;
