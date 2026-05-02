import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Search, ArrowLeft, Heart, Loader } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Poem } from '../types';
import { api } from '../api/client';
import Skeleton from './Skeleton';

interface PoemListProps {
    onSelectPoem: (id: string) => void;
    onBack?: () => void;
}

const PoemList: React.FC<PoemListProps> = ({ onSelectPoem, onBack }) => {
    const { toggleLike, likes } = useApp();
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedDynasty, setSelectedDynasty] = useState<string>('All');
    const [poems, setPoems] = useState<Poem[]>([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);

    // Debounce search
    const [debouncedSearch, setDebouncedSearch] = useState('');

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(searchTerm);
        }, 500);
        return () => clearTimeout(handler);
    }, [searchTerm]);

    // Reset when Filters Change
    useEffect(() => {
        setPage(1);
        setPoems([]);
        setHasMore(true);
    }, [debouncedSearch, selectedDynasty]);


    // Fetch Poems
    const fetchPoems = useCallback(async () => {
        if (!hasMore && page > 1) return;
        setLoading(true);
        try {
            const newPoems = await api.getPoems(page, 20, debouncedSearch, selectedDynasty);
            if (newPoems.length < 20) {
                setHasMore(false);
            } else {
                setHasMore(true);
            }

            setPoems(prev => page === 1 ? newPoems : [...prev, ...newPoems]);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    }, [page, debouncedSearch, selectedDynasty]);

    useEffect(() => {
        fetchPoems();
    }, [fetchPoems]);

    // Infinite Scroll Observer
    const observer = useRef<IntersectionObserver | null>(null);
    const lastElementRef = useCallback((node: HTMLDivElement) => {
        if (loading) return;
        if (observer.current) observer.current.disconnect();
        observer.current = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && hasMore) {
                setPage(prev => prev + 1);
            }
        });
        if (node) observer.current.observe(node);
    }, [loading, hasMore]);

    const dynasties = ['All', '唐', '宋', '元', '明', '清']; // Hardcoded common ones

    return (
        <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '2rem' }}>
            <header style={{ marginBottom: '2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
                    {onBack && (
                        <button
                            onClick={onBack}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#666', display: 'flex', alignItems: 'center' }}
                        >
                            <ArrowLeft />
                        </button>
                    )}
                    <h1 style={{ margin: 0, fontSize: '2rem' }}>诗词宝库</h1>
                </div>

                {/* Search Bar */}
                <div style={{ position: 'relative', marginBottom: '1.5rem' }}>
                    <Search style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} size={20} />
                    <input
                        type="text"
                        placeholder="搜索标题、作者、朝代或诗句..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{
                            width: '100%', padding: '12px 12px 12px 40px', fontSize: '1rem',
                            borderRadius: '12px', border: '1px solid #ddd', outline: 'none',
                            boxSizing: 'border-box'
                        }}
                    />
                </div>

                {/* Dynasty Filters */}
                <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '5px' }}>
                    {dynasties.map(dynasty => (
                        <button
                            key={dynasty}
                            onClick={() => { setSelectedDynasty(dynasty); setPage(1); setPoems([]); }}
                            style={{
                                padding: '6px 16px', borderRadius: '20px', border: 'none', cursor: 'pointer',
                                background: selectedDynasty === dynasty ? '#333' : '#eee',
                                color: selectedDynasty === dynasty ? '#fff' : '#333',
                                whiteSpace: 'nowrap'
                            }}
                        >
                            {dynasty === 'All' ? '全部' : dynasty}
                        </button>
                    ))}
                </div>
            </header>

            {/* Results Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
                {poems.map((poem, index) => {
                    if (index === poems.length - 1) {
                        return (
                            <div ref={lastElementRef} key={poem.id}>
                                <PoemCard poem={poem} onSelectPoem={onSelectPoem} toggleLike={toggleLike} likes={likes} />
                            </div>
                        );
                    }
                    return <PoemCard key={poem.id} poem={poem} onSelectPoem={onSelectPoem} toggleLike={toggleLike} likes={likes} />;
                })}
            </div>

            {loading && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px', marginTop: '20px' }}>
                    {[1, 2, 3, 4].map(i => (
                        <div key={i} style={{ padding: '1.5rem', background: '#fff', borderRadius: '16px', height: '180px' }}>
                            <Skeleton width="60%" height="24px" style={{ marginBottom: '1rem' }} />
                            <Skeleton width="40%" height="16px" style={{ marginBottom: '1rem' }} />
                            <Skeleton width="100%" height="16px" style={{ marginBottom: '0.5rem' }} />
                            <Skeleton width="90%" height="16px" />
                        </div>
                    ))}
                </div>
            )}

            {!loading && poems.length === 0 && (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#999' }}>
                    未找到相关诗词
                </div>
            )}
        </div>
    );
};

const PoemCard = ({ poem, onSelectPoem, toggleLike, likes }: any) => (
    <motion.div
        whileHover={{ y: -5 }}
        onClick={() => onSelectPoem(poem.id)}
        style={{
            background: '#fff', padding: '1.5rem', borderRadius: '16px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.04)', cursor: 'pointer',
            borderLeft: '4px solid #333', position: 'relative'
        }}
    >
        <button
            onClick={(e) => {
                e.stopPropagation();
                toggleLike(poem.id);
            }}
            style={{
                position: 'absolute', top: '10px', right: '10px',
                background: 'none', border: 'none', cursor: 'pointer',
                padding: '5px'
            }}
        >
            <Heart
                size={20}
                color={likes.includes(poem.id) ? '#ff6b6b' : '#ccc'}
                fill={likes.includes(poem.id) ? '#ff6b6b' : 'none'}
            />
        </button>
        <h3 style={{ margin: '0 0 0.5rem 0', fontFamily: '"Noto Serif SC", serif' }}>{poem.title}</h3>
        <div style={{ fontSize: '0.9rem', color: '#888', marginBottom: '1rem' }}>
            [{poem.dynasty}] {poem.author}
        </div>
        <div style={{ fontSize: '0.9rem', color: '#555', lineHeight: '1.6', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical' }}>
            {poem.content.join(' ')}
        </div>
    </motion.div>
);

export default PoemList;
