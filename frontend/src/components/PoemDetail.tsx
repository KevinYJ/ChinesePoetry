import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, BookOpen, Star, RefreshCcw, ThumbsUp, CheckCircle, HelpCircle, Eye, EyeOff, Settings, Sparkles } from 'lucide-react';
import { Poem, ReviewGrade } from '../types';
import { useApp } from '../context/AppContext';
import AudioPlayer from './AudioPlayer';
import TextToSpeechButton from './TextToSpeechButton';
import AudioRecorder from './AudioRecorder';

interface PoemDetailProps {
    poem: Poem;
    onBack: () => void;
    onReview?: (grade: ReviewGrade) => void;
    onReview?: (grade: number) => void;
    isReadOnly?: boolean;
    onNextPoem?: () => void;
    autoPlay?: boolean;
}

const PoemDetail: React.FC<PoemDetailProps> = ({ poem, onBack, onReview, isReadOnly = false, onNextPoem, autoPlay = false }) => {
    const { reviewPoem, userProgress, preferences } = useApp();
    const [isRecitationMode, setIsRecitationMode] = useState(false);
    const [showPinyin, setShowPinyin] = useState(false);
    const [activeLineIndex, setActiveLineIndex] = useState(-1);

    // Helper function to safely render explanation fields that might be objects or strings
    const renderExplanationField = (field: any): string => {
        // Only render if it's a string
        if (typeof field === 'string') return field;
        // If it's an array, join the elements
        if (Array.isArray(field)) {
            return field.map(item => renderExplanationField(item)).filter(Boolean).join(', ');
        }
        // If it's an object, recursively extract all string values
        if (typeof field === 'object' && field !== null) {
            const values = Object.values(field)
                .map(val => renderExplanationField(val))
                .filter(Boolean);
            return values.join(' ');
        }
        // For other types, return empty string
        return '';
    };

    const progress = userProgress[poem.id];
    const isLearned = !!progress;

    const handleGrade = (grade: ReviewGrade) => {
        if (onReview) {
            onReview(grade);
        } else {
            reviewPoem(poem.id, grade);
        }
        onBack(); // Return to dashboard after grading
    };

    const handleAudioEnded = () => {
        if (preferences.audioSettings?.autoNext && onNextPoem) {
            onNextPoem();
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="poem-detail-container"
            style={{ padding: '2rem', maxWidth: '100%', margin: '0 auto', boxSizing: 'border-box' }}
        >
            <button
                onClick={onBack}
                style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'none', border: 'none', cursor: 'pointer', marginBottom: '1rem', color: '#666' }}
            >
                <ArrowLeft size={20} /> 返回
            </button>

            <div className="poem-card" style={{ background: '#fff', borderRadius: '16px', padding: '3rem', boxShadow: '0 10px 30px rgba(0,0,0,0.05)', textAlign: 'center', maxWidth: '1400px', margin: '0 auto' }}>
                <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem', fontFamily: '"Noto Serif SC", serif' }}>{poem.title}</h1>
                <div style={{ color: '#888', marginBottom: '2rem', fontSize: '1.1rem' }}>
                    [{poem.dynasty}] {poem.author}
                </div>

                <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                        onClick={() => setShowPinyin(!showPinyin)}
                        style={{
                            display: 'flex', alignItems: 'center', gap: '8px',
                            background: showPinyin ? '#fab1a0' : '#f0f0f0',
                            color: showPinyin ? 'white' : '#666',
                            border: 'none', padding: '8px 16px', borderRadius: '20px', cursor: 'pointer',
                            fontSize: '0.9rem', transition: 'all 0.3s'
                        }}
                    >
                        <span style={{ fontSize: '1.2rem' }}>āē</span>
                        {showPinyin ? '隐藏拼音' : '显示拼音'}
                    </button>
                    <button
                        onClick={() => setIsRecitationMode(!isRecitationMode)}
                        style={{
                            display: 'flex', alignItems: 'center', gap: '8px',
                            background: isRecitationMode ? '#3498db' : '#f0f0f0',
                            color: isRecitationMode ? 'white' : '#666',
                            border: 'none', padding: '8px 16px', borderRadius: '20px', cursor: 'pointer',
                            fontSize: '0.9rem', transition: 'all 0.3s'
                        }}
                    >
                        {isRecitationMode ? <EyeOff size={16} /> : <Eye size={16} />}
                        {isRecitationMode ? '退出背诵' : '背诵模式'}
                    </button>

                    <AudioRecorder />



                    <AudioPlayer
                        text={!poem.media?.audio ? undefined : `${poem.title}。${poem.dynasty}，${poem.author}。${Array.isArray(poem.content) ? poem.content.join('。') : ''}`}
                        lines={Array.isArray(poem.content) ? poem.content : []}
                        audioUrl={poem.media?.audio}
                        title={poem.title}
                        variant="compact"
                        onLineChange={setActiveLineIndex}
                        onEnded={handleAudioEnded}
                        autoPlay={autoPlay}
                    />
                </div>



                <div className="poem-content" style={{ fontSize: '1.5rem', lineHeight: '2.5', marginBottom: '3rem', fontWeight: 500 }}>
                    {Array.isArray(poem.content) && poem.content.length > 0 ? (
                        poem.content.map((line, idx) => (
                            <LineLine
                                key={idx}
                                line={line}
                                pinyin={poem.pinyin ? poem.pinyin[idx] : undefined}
                                idx={idx}
                                isRecitationMode={isRecitationMode}
                                showPinyin={showPinyin}
                                isActive={activeLineIndex === idx}
                            />
                        ))
                    ) : (
                        <div style={{ color: '#999', fontStyle: 'italic' }}>
                            诗词内容缺失或格式错误
                        </div>
                    )}
                </div>


                {poem.translation && (
                    <div style={{ background: '#f9f9f9', padding: '1.5rem', borderRadius: '12px', fontSize: '0.95rem', color: '#555', marginTop: '2rem', textAlign: 'left' }}>
                        <strong>译文：</strong> {poem.translation}
                    </div>
                )}

                {/* Review Session Button - Moved here */}
                {!isReadOnly && (
                    <div style={{ marginTop: '2rem', paddingTop: '1rem', borderTop: '1px solid #eee' }}>
                        <div className="srs-controls">
                            <p style={{ marginBottom: '1rem', color: '#666' }}>你觉得自己背得怎么样？</p>
                            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                <SRSButton color="#ff6b6b" icon={<HelpCircle size={16} />} label="不记得 (0)" onClick={() => handleGrade(0)} />
                                <SRSButton color="#ff9f43" icon={<RefreshCcw size={16} />} label="有点难 (2)" onClick={() => handleGrade(2)} />
                                <SRSButton color="#1dd1a1" icon={<ThumbsUp size={16} />} label="还不错 (3)" onClick={() => handleGrade(3)} />
                                <SRSButton color="#54a0ff" icon={<CheckCircle size={16} />} label="很简单 (5)" onClick={() => handleGrade(5)} />
                            </div>
                        </div>
                    </div>
                )}



                {/* Detailed Explanation Section */}
                {poem.explanation && (
                    <div style={{ marginTop: '2rem', textAlign: 'left' }}>
                        <h3 style={{ fontSize: '1.3rem', marginBottom: '1rem', color: '#333' }}>📖 赏析</h3>

                        {poem.explanation.appreciation.background && (
                            <div style={{ marginBottom: '1.5rem', padding: '1rem', background: '#fff8e1', borderLeft: '4px solid #ffc107', borderRadius: '8px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                    <h4 style={{ fontSize: '1rem', margin: 0, color: '#f57c00' }}>创作背景 (background)</h4>
                                    <TextToSpeechButton text={renderExplanationField(poem.explanation.appreciation.background)} />
                                </div>
                                <p style={{ margin: 0, lineHeight: '1.8', color: '#555' }}>{renderExplanationField(poem.explanation.appreciation.background)}</p>
                            </div>
                        )}

                        {poem.explanation.appreciation.notes && (
                            <div style={{ marginBottom: '1.5rem', padding: '1rem', background: '#e1f5fe', borderLeft: '4px solid #03a9f4', borderRadius: '8px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                    <h4 style={{ fontSize: '1rem', margin: 0, color: '#0277bd' }}>笔记 (notes)</h4>
                                    <TextToSpeechButton text={renderExplanationField(poem.explanation.appreciation.notes)} />
                                </div>
                                <p style={{ margin: 0, lineHeight: '1.8', color: '#555' }}>{renderExplanationField(poem.explanation.appreciation.notes)}</p>
                            </div>
                        )}

                        {poem.explanation.appreciation.appreciation && (
                            <div style={{ marginBottom: '1.5rem', padding: '1rem', background: '#f3e5f5', borderLeft: '4px solid #9c27b0', borderRadius: '8px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                    <h4 style={{ fontSize: '1rem', margin: 0, color: '#7b1fa2' }}>赏析内容 (appreciation)</h4>
                                    <TextToSpeechButton text={renderExplanationField(poem.explanation.appreciation.appreciation)} />
                                </div>
                                <p style={{ margin: 0, lineHeight: '1.8', color: '#555' }}>{renderExplanationField(poem.explanation.appreciation.appreciation)}</p>
                            </div>
                        )}

                        {poem.explanation.appreciation.theme && (
                            <div style={{ marginBottom: '1.5rem', padding: '1rem', background: '#e8f5e9', borderLeft: '4px solid #4caf50', borderRadius: '8px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                                    <h4 style={{ fontSize: '1rem', margin: 0, color: '#388e3c' }}>主题思想 (theme)</h4>
                                    <TextToSpeechButton text={renderExplanationField(poem.explanation.appreciation.theme)} />
                                </div>
                                <p style={{ margin: 0, lineHeight: '1.8', color: '#555' }}>{renderExplanationField(poem.explanation.appreciation.theme)}</p>
                            </div>
                        )}
                    </div>
                )}

                {/* Media Section */}
                {poem.media && (
                    <div style={{ marginTop: '2rem', textAlign: 'left' }}>
                        {poem.media.images && poem.media.images.length > 0 && (
                            <div style={{ marginBottom: '2rem' }}>
                                <h3 style={{ fontSize: '1.3rem', marginBottom: '1rem', color: '#333' }}>🖼️ 配图</h3>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
                                    {poem.media.images.map((img, idx) => (
                                        <img
                                            key={idx}
                                            src={img}
                                            alt={`${poem.title} - 配图 ${idx + 1}`}
                                            style={{ width: '100%', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}

                        {poem.media.video && (
                            <div style={{ marginBottom: '2rem' }}>
                                <h3 style={{ fontSize: '1.3rem', marginBottom: '1rem', color: '#333' }}>🎬 视频讲解</h3>
                                <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, overflow: 'hidden', borderRadius: '12px', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}>
                                    <iframe
                                        src={poem.media.video}
                                        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }}
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                        allowFullScreen
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}
                {/* AI Analysis Button if Missing Data */}
                {(!poem.explanation || !poem.media?.images) && (
                    <div style={{ marginTop: '3rem', padding: '2rem', background: '#f8f9fa', borderRadius: '16px', border: '1px dashed #ccc' }}>
                        <h3 style={{ fontSize: '1.2rem', color: '#555', marginBottom: '1rem' }}>✨ AI 深度赏析</h3>
                        <p style={{ color: '#888', marginBottom: '1.5rem' }}>
                            该诗词暂未生成详细解读和配图。点击下方按钮让 AI 帮您分析。（演示功能）
                        </p>
                        <button
                            onClick={() => alert('AI 分析功能需要接入后端大模型服务。目前仅“静夜思”已预置示例数据。请搜索“静夜思”查看效果。')}
                            style={{
                                background: 'linear-gradient(135deg, #6c5ce7, #a29bfe)',
                                color: 'white',
                                border: 'none',
                                padding: '12px 24px',
                                borderRadius: '25px',
                                fontSize: '1rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                margin: '0 auto',
                                boxShadow: '0 4px 15px rgba(108, 92, 231, 0.3)'
                            }}
                        >
                            <Sparkles size={18} /> 生成深度赏析 & 配图
                        </button>
                    </div>
                )}
            </div>
        </motion.div >
    );
};

const SRSButton = ({ color, icon, label, onClick }: any) => (
    <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={onClick}
        style={{
            background: color,
            color: 'white',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '12px',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '5px',
            minWidth: '100px'
        }}
    >
        {icon}
        <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{label}</span>
    </motion.button>
);


const LineLine = ({ line, pinyin, idx, isRecitationMode, showPinyin, isActive }: { line: string, pinyin?: string, idx: number, isRecitationMode: boolean, showPinyin: boolean, isActive: boolean }) => {
    const [isRevealed, setIsRevealed] = useState(false);

    // Reset reveal state when mode toggle changes
    React.useEffect(() => {
        if (!isRecitationMode) setIsRevealed(false);
    }, [isRecitationMode]);

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{
                opacity: 1,
                y: 0,
                scale: isActive ? 1.05 : 1,
                color: isActive ? '#d35400' : 'inherit'
            }}
            transition={{ delay: idx * 0.1 }}
            onClick={() => isRecitationMode && setIsRevealed(!isRevealed)}
            style={{
                cursor: isRecitationMode ? 'pointer' : 'default',
                filter: isRecitationMode && !isRevealed ? 'blur(8px)' : 'none',
                opacity: isRecitationMode && !isRevealed ? 0.3 : 1,
                transition: 'all 0.3s',
                userSelect: isRecitationMode && !isRevealed ? 'none' : 'auto',
                marginBottom: '1rem',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: '0.5rem',
                borderRadius: '8px',
                background: isActive ? '#fff3cd' : 'transparent',
                width: 'fit-content',
                margin: '0 auto 1rem auto'
            }}
        >
            {showPinyin && pinyin && (
                <div style={{ fontSize: '1rem', color: '#888', marginBottom: '-5px', fontFamily: 'Arial, sans-serif' }}>
                    {pinyin}
                </div>
            )}
            <div>
                {line}
            </div>
        </motion.div>
    );
};

export default PoemDetail;
