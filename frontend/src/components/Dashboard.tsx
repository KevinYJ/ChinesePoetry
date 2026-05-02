import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { Clock, Sparkles, Settings, LogOut, Heart, PlayCircle } from 'lucide-react';
import { api } from '../api/client';
import { Poem } from '../types';
import PreferencesModal from './PreferencesModal';
import FamilyManager from './FamilyManager';
import AchievementsModal from './AchievementsModal';
import Skeleton from './Skeleton';

interface DashboardProps {
    onSelectPoem: (id: string, autoPlay?: boolean) => void;
    onOpenLibrary: () => void;
}

// Simple helper since we moved logic to backend
const isDue = (progress: any) => progress.nextReviewDate <= Date.now();

const Dashboard: React.FC<DashboardProps> = ({ onSelectPoem, onOpenLibrary }) => {
    const { userProgress, currentUser, activeProfile, logout, likes, preferences } = useApp();
    const [recommendations, setRecommendations] = React.useState<Poem[]>([]);
    const [showPrefs, setShowPrefs] = useState(false);
    const [showAchievements, setShowAchievements] = useState(false);

    // Local state for fetched data
    const [duePoems, setDuePoems] = useState<Poem[]>([]);
    const [favoritePoems, setFavoritePoems] = useState<Poem[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const handleStartRecitation = () => {
        // Can't play random if we don't have all poems. 
        // Play recommendations or favorites or due?
        // Let's play due poems first then favorites
        const playlist = [...duePoems, ...favoritePoems];
        if (playlist.length === 0) return;

        onSelectPoem(playlist[0].id, true);
    };

    React.useEffect(() => {
        if (activeProfile) {
            setIsLoading(true);
            Promise.all([
                api.getRecommendations(activeProfile.id).then(setRecommendations),
                // Fetch Due Poems
                (async () => {
                    const dueIds = Object.keys(userProgress).filter(id => {
                        const p = userProgress[id];
                        return p.nextReviewDate <= Date.now();
                    });
                    if (dueIds.length > 0) return api.getPoemsBatch(dueIds).then(setDuePoems);
                    return setDuePoems([]);
                })(),
                // Fetch Favorites
                (async () => {
                    if (likes.length > 0) return api.getPoemsBatch(likes).then(setFavoritePoems);
                    return setFavoritePoems([]);
                })()
            ]).finally(() => setIsLoading(false));
        }
    }, [userProgress, activeProfile, likes]);

    const learningCount = Object.keys(userProgress).length;
    const isParentView = currentUser?.role === 'parent' && activeProfile?.id === currentUser?.id;

    return (
        <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '2rem' }}>
            <header style={{ marginBottom: '3rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span>{activeProfile?.avatar}</span>
                        <span>欢迎, {activeProfile?.name}</span>
                    </h1>
                    <p style={{ color: '#666', margin: '5px 0 0 0' }}>
                        {isParentView ? '请在下方管理您的家庭成员和学习进度。' : `您当前正在学习 ${learningCount} 首诗词。`}
                    </p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <button onClick={onOpenLibrary} style={{ background: '#333', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
                        📖 诗词宝库
                    </button>
                    <button onClick={handleStartRecitation} style={{ background: '#6c5ce7', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer', boxShadow: '0 2px 8px rgba(108, 92, 231, 0.4)' }}>
                        <PlayCircle size={16} /> 语音朗诵
                    </button>

                    <button onClick={() => setShowAchievements(true)} style={{ background: '#fff', border: '1px solid #ddd', color: '#e67e22', display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer', borderRadius: '20px', padding: '8px 16px' }}>
                        <Sparkles size={16} /> 我的成就
                    </button>

                    <button onClick={() => setShowPrefs(true)} style={{ background: '#fff', border: '1px solid #ddd', color: '#333', display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer', borderRadius: '20px', padding: '8px 16px' }}>
                        <Settings size={16} /> 偏好设置
                    </button>
                    <button onClick={logout} style={{ background: '#fff', border: '1px solid #ddd', color: '#d63031', display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer', borderRadius: '20px', padding: '8px 16px' }}>
                        <LogOut size={16} /> 退出登录
                    </button>
                </div>
            </header>

            {isParentView && currentUser && <FamilyManager parentId={currentUser.id} />}

            {showPrefs && <PreferencesModal onClose={() => setShowPrefs(false)} />}
            {showAchievements && <AchievementsModal onClose={() => setShowAchievements(false)} />}

            {/* Due Review Section */}
            <div style={{ marginBottom: '3rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1.5rem' }}>
                    <Clock color="#ff6b6b" />
                    <h2 style={{ fontSize: '1.5rem', margin: 0 }}>今日复习 ({duePoems.length})</h2>
                </div>

                {isLoading ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                        {[1, 2, 3].map(i => (
                            <div key={i} style={{ padding: '1.5rem', background: '#fff', borderRadius: '16px', height: '180px' }}>
                                <Skeleton width="60%" height="24px" style={{ marginBottom: '1rem' }} />
                                <Skeleton width="40%" height="16px" style={{ marginBottom: '1rem' }} />
                                <Skeleton width="100%" height="16px" style={{ marginBottom: '0.5rem' }} />
                                <Skeleton width="90%" height="16px" />
                            </div>
                        ))}
                    </div>
                ) : duePoems.length === 0 ? (
                    <div style={{ padding: '2rem', background: '#fff', borderRadius: '12px', border: '1px dashed #ddd', textAlign: 'center', color: '#888' }}>
                        太棒了！今天没有需要复习的诗词。
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                        {duePoems.map(poem => (
                            <PoemCard key={poem.id} poem={poem} onClick={() => onSelectPoem(poem.id)} type="review" />
                        ))}
                    </div>
                )}
            </div>

            {/* Favorites Section */}
            <section>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1.5rem' }}>
                    <Heart color="#ff6b6b" fill="#ff6b6b" />
                    <h2 style={{ fontSize: '1.5rem', margin: 0 }}>我喜欢的诗词</h2>
                </div>

                {isLoading ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px', marginBottom: '3rem' }}>
                        {[1].map(i => (
                            <div key={i} style={{ padding: '1.5rem', background: '#fff', borderRadius: '16px', height: '180px' }}>
                                <Skeleton width="60%" height="24px" style={{ marginBottom: '1rem' }} />
                            </div>
                        ))}
                    </div>
                ) : likes.length === 0 ? (
                    <div style={{ padding: '2rem', background: '#fff', borderRadius: '12px', border: '1px dashed #ddd', textAlign: 'center', color: '#888', marginBottom: '3rem' }}>
                        还没有喜欢的诗词，去<span onClick={onOpenLibrary} style={{ color: '#3498db', cursor: 'pointer', fontWeight: 'bold' }}> 诗词宝库 </span>添加吧！
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px', marginBottom: '3rem' }}>
                        {favoritePoems.map(poem => (
                            <PoemCard key={poem.id} poem={poem} onClick={() => onSelectPoem(poem.id)} type="favorite" />
                        ))}
                    </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '1.5rem' }}>
                    <Sparkles color="#54a0ff" />
                    <h2 style={{ fontSize: '1.5rem', margin: 0 }}>为你推荐</h2>
                </div>

                {isLoading ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px', marginBottom: '3rem' }}>
                        {[1, 2, 3].map(i => (
                            <div key={i} style={{ padding: '1.5rem', background: '#fff', borderRadius: '16px', height: '180px' }}>
                                <Skeleton width="60%" height="24px" style={{ marginBottom: '1rem' }} />
                                <Skeleton width="40%" height="16px" style={{ marginBottom: '1rem' }} />
                                <Skeleton width="100%" height="16px" style={{ marginBottom: '0.5rem' }} />
                                <Skeleton width="90%" height="16px" />
                            </div>
                        ))}
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                        {recommendations.map(poem => (
                            <PoemCard key={poem.id} poem={poem} onClick={() => onSelectPoem(poem.id)} type="new" />
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
};

const PoemCard = ({ poem, onClick, type }: any) => (
    <motion.div
        whileHover={{ y: -5 }}
        onClick={onClick}
        style={{
            background: '#fff',
            padding: '1.5rem',
            borderRadius: '16px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
            cursor: 'pointer',
            position: 'relative',
            overflow: 'hidden'
        }}
    >
        <div style={{ position: 'absolute', top: 0, left: 0, height: '100%', width: '4px', background: type === 'review' ? '#ff6b6b' : '#54a0ff' }} />
        <h3 style={{ margin: '0 0 0.5rem 0', fontFamily: '"Noto Serif SC", serif' }}>{poem.title}</h3>
        <div style={{ fontSize: '0.9rem', color: '#888', marginBottom: '1rem' }}>
            {poem.author} · {poem.dynasty}
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {poem.tags.map((tag: string) => (
                <span key={tag} style={{ background: '#f0f2f5', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', color: '#666' }}>
                    {tag}
                </span>
            ))}
        </div>
    </motion.div>
);

export default Dashboard;
