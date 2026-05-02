import { Achievement } from '../types';

export const ACHIEVEMENTS: Achievement[] = [
    {
        id: 'first_step',
        title: '初出茅庐',
        description: '完成 1 首诗词的学习',
        icon: '🌱',
        condition: (progress) => Object.keys(progress).length >= 1
    },
    {
        id: 'poetry_lover',
        title: '诗词爱好者',
        description: '完成 5 首诗词的学习',
        icon: '📚',
        condition: (progress) => Object.keys(progress).length >= 5
    },
    {
        id: 'master',
        title: '诗词达人',
        description: '完成 10 首诗词的学习',
        icon: '🎓',
        condition: (progress) => Object.keys(progress).length >= 10
    },
    {
        id: 'wide_reader',
        title: '博览群书',
        description: '完成 20 首诗词的学习',
        icon: '🌏',
        condition: (progress) => Object.keys(progress).length >= 20
    },
    {
        id: 'collector',
        title: '收藏家',
        description: '收藏 3 首喜欢的诗词',
        icon: '❤️',
        condition: (_, prefs) => (prefs.likes || []).length >= 3
    },
    {
        id: 'super_collector',
        title: '大收藏家',
        description: '收藏 10 首喜欢的诗词',
        icon: '💎',
        condition: (_, prefs) => (prefs.likes || []).length >= 10
    },
    {
        id: 'persistent',
        title: '持之以恒',
        description: '累计复习次数达到 20 次',
        icon: '🔥',
        condition: (progress) => {
            const totalReviews = Object.values(progress).reduce((acc, p) => acc + (p.repetitionCount || 0), 0);
            return totalReviews >= 20;
        }
    },
    {
        id: 'diligent_bee',
        title: '勤劳小蜜蜂',
        description: '累计复习次数达到 50 次',
        icon: '🐝',
        condition: (progress) => {
            const totalReviews = Object.values(progress).reduce((acc, p) => acc + (p.repetitionCount || 0), 0);
            return totalReviews >= 50;
        }
    },
    {
        id: 'libai_fan',
        title: '李白迷',
        description: '学习 3 首李白的诗',
        icon: '🍶',
        condition: (progress, _, poems) => {
            const libaiIds = poems.filter(p => p.author === '李白').map(p => p.id);
            const learnedLibai = libaiIds.filter(id => progress[id]);
            return learnedLibai.length >= 3;
        }
    },
    {
        id: 'tang_scholar',
        title: '唐诗学者',
        description: '学习 5 首唐代诗词',
        icon: '🏯',
        condition: (progress, _, poems) => {
            const tangIds = poems.filter(p => p.dynasty === '唐').map(p => p.id);
            const learnedTang = tangIds.filter(id => progress[id]);
            return learnedTang.length >= 5;
        }
    },
    {
        id: 'day_3_streak',
        title: '坚持不懈',
        description: '连续学习 3 天',
        icon: '🏃',
        condition: (_, prefs) => (prefs.loginStreak || 0) >= 3
    },
    {
        id: 'day_7_streak',
        title: '习惯成自然',
        description: '连续学习 7 天',
        icon: '🗓️',
        condition: (_, prefs) => (prefs.loginStreak || 0) >= 7
    },
    {
        id: 'day_30_streak',
        title: '里程碑',
        description: '连续学习 30 天',
        icon: '🏆',
        condition: (_, prefs) => (prefs.loginStreak || 0) >= 30
    }
];
