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
        background?: string;      // 创作背景
        annotation?: string;       // 注释/字词解释
        appreciation?: string;     // 赏析
        theme?: string;           // 主题思想
    };
    media?: {
        images?: string[];        // 配图 URLs
        video?: string;           // 视频 URL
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
    likes: string[]; // List of Poem IDs
    audioSettings?: {
        repeatCount: number;
        autoNext: boolean;
        playbackMode: 'sequential' | 'shuffle';
    };
}

export interface User {
    id: string;
    name: string;
    avatar: string; // Emoji
    passwordHash: string;
    salt: string;
    role: 'parent' | 'child';
    children: string[]; // List of User IDs
    parentRole?: 'dad' | 'mom' | 'grandpa' | 'grandma'; // Only for parent accounts
    gender?: 'boy' | 'girl';
    nickname?: string;
}

// Sent to frontend (excludes secrets)
export type PublicUser = Omit<User, 'passwordHash' | 'salt'>;

export type ReviewGrade = 0 | 1 | 2 | 3 | 4 | 5;
// 0: Blackout/Forgot
// 1: Incorrect/Hard
// 2: Hard/Struggled
// 3: Good
// 4: Easy
// 5: Perfect
