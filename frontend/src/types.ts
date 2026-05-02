export interface Poem {
    id: string;
    title: string;
    dynasty: string;
    author: string;
    content: string[]; // Array of lines
    pinyin?: string[]; // Array of pinyin lines corresponding to content
    tags: string[]; // e.g., "Nature", "Sadning", "Tang"
    difficulty: number; // 1 (Easy) to 5 (Hard)
    translation?: string;
    notes?: string;
    explanation?: {
        background?: string;
        annotation?: string;
        appreciation?: string;
        theme?: string;
    };
    media?: {
        images?: string[];
        video?: string;
        audio?: string;
        audioDuration?: number;
    };
}

export interface UserProgress {
    poemId: string;
    repetitionCount: number; // How many times reviewed successfully
    interval: number; // Days until next review
    easeFactor: number; // Multiplier for interval (default 2.5)
    nextReviewDate: number; // Timestamp
    lastReviewDate?: number; // Timestamp
}

export interface UserPreferences {
    favoriteTags: string[];
    targetDifficulty: number; // 1-5
    likes: string[];
    audioSettings?: AudioSettings;
    unlockedAchievements?: string[]; // IDs of unlocked achievements
    loginStreak?: number; // Consecutive days
    lastActiveDate?: string; // ISO Date string YYYY-MM-DD
}

export interface Achievement {
    id: string;
    title: string;
    description: string;
    icon: string; // Emoji or Lucide icon name
    condition: (progress: Record<string, UserProgress>, preferences: UserPreferences, poems: Poem[]) => boolean;
}

export interface AudioSettings {
    repeatCount: number;
    autoNext: boolean;
    playbackMode: 'sequential' | 'shuffle';
    voiceType?: 'male' | 'female' | 'child';
}

export interface User {
    id: string;
    name: string;
    avatar: string;
    role: 'parent' | 'child';
    children: string[];
    parentRole?: 'dad' | 'mom' | 'grandpa' | 'grandma';
    gender?: 'boy' | 'girl';
    nickname?: string;
}

export type ReviewGrade = 0 | 1 | 2 | 3 | 4 | 5;
// 0: Blackout/Forgot
// 1: Incorrect/Hard
// 2: Hard/Struggled
// 3: Good
// 4: Easy
// 5: Perfect
