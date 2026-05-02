import express from 'express';
import cors from 'cors';
import path from 'path';
import crypto from 'crypto';
import { Poem, UserProgress, UserPreferences, ReviewGrade, User, PublicUser } from './types';
import { calculateNextReview, createInitialProgress } from './utils/srs';
import { getRecommendations } from './utils/recommender';
import { hashPassword, verifyPassword } from './utils/auth';
import { initDb, getDb } from './db';

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

app.use(cors());
app.use(express.json());
app.use('/images', express.static(path.join(__dirname, '../public/images')));

// Health check endpoint for cloud platforms
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Initialize Database
initDb().catch(err => {
    console.error('Failed to initialize database', err);
    process.exit(1);
});

// --- Helpers ---

const toPublicUser = (user: User): PublicUser => {
    const { passwordHash, salt, ...publicUser } = user;
    return publicUser;
};

// --- API Endpoints ---

// 1. Get All Poems (Paginated & Filtered)
app.get('/api/poems', async (req, res) => {
    try {
        const db = getDb();
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;
        const offset = (page - 1) * limit;
        const search = req.query.q ? `%${req.query.q}%` : null;
        const dynasty = req.query.dynasty as string;

        let query = 'SELECT * FROM poems';
        const params: any[] = [];
        const conditions: string[] = [];

        if (search) {
            conditions.push('(title LIKE ? OR author LIKE ? OR content LIKE ?)');
            params.push(search, search, search);
        }

        if (dynasty && dynasty !== 'All') {
            conditions.push('dynasty = ?');
            params.push(dynasty);
        }

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }

        query += ' LIMIT ? OFFSET ?';
        params.push(limit, offset);

        const poems = await db.all(query, ...params);

        // Parse JSON fields
        const parsedPoems = poems.map(p => ({
            ...p,
            content: JSON.parse(p.content),
            pinyin: p.pinyin ? JSON.parse(p.pinyin) : undefined,
            tags: JSON.parse(p.tags || '[]'),
            explanation: p.explanation ? JSON.parse(p.explanation) : undefined,
            media: p.media ? JSON.parse(p.media) : undefined
        }));

        res.json(parsedPoems);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// 1.5 Get Poems by IDs (Batch)
app.get('/api/poems/batch', async (req, res) => {
    try {
        const ids = req.query.ids as string; // Comma separated
        if (!ids) return res.json([]);

        const idList = ids.split(',');
        const db = getDb();

        const placeholders = idList.map(() => '?').join(',');
        const query = `SELECT * FROM poems WHERE id IN (${placeholders})`;
        const poems = await db.all(query, ...idList);

        const parsedPoems = poems.map(p => ({
            ...p,
            content: JSON.parse(p.content),
            pinyin: p.pinyin ? JSON.parse(p.pinyin) : undefined,
            tags: JSON.parse(p.tags || '[]'),
            explanation: p.explanation ? JSON.parse(p.explanation) : undefined,
            media: p.media ? JSON.parse(p.media) : undefined
        }));

        res.json(parsedPoems);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// 2. Authentication
app.post('/api/register', async (req, res) => {
    const { name, password, avatar, parentRole } = req.body;
    if (!name || !password) return res.status(400).json({ error: 'Name and password required' });

    try {
        const db = getDb();
        const existing = await db.get('SELECT id FROM users WHERE name = ?', name);
        if (existing) {
            return res.status(400).json({ error: 'User already exists' });
        }

        const { hash, salt } = hashPassword(password);

        // Set avatar based on parentRole if not provided
        let userAvatar = avatar;
        if (!userAvatar && parentRole) {
            const roleAvatars: Record<string, string> = {
                dad: '👨',
                mom: '👩',
                grandpa: '👴',
                grandma: '👵'
            };
            userAvatar = roleAvatars[parentRole as string] || '👩‍🏫';
        }

        const newUser: User = {
            id: crypto.randomUUID(),
            name,
            avatar: userAvatar || '👩‍🏫',
            passwordHash: hash,
            salt,
            role: 'parent',
            children: [],
            parentRole: parentRole as 'dad' | 'mom' | 'grandpa' | 'grandma' | undefined
        };

        await db.run(
            `INSERT INTO users (id, name, avatar, passwordHash, salt, role, parentRole)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            newUser.id, newUser.name, newUser.avatar, newUser.passwordHash, newUser.salt, newUser.role, newUser.parentRole
        );

        // Init Preferences
        await db.run(
            `INSERT INTO user_preferences (userId) VALUES (?)`,
            newUser.id
        );

        res.json(toPublicUser(newUser));
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Create Child Account
app.post('/api/user/:parentId/children', async (req, res) => {
    const { parentId } = req.params;
    const { name, avatar, password, nickname, gender } = req.body;

    if (!password) return res.status(400).json({ error: 'Password is required for child account' });
    if (!gender) return res.status(400).json({ error: 'Gender is required' });

    try {
        const db = getDb();
        const parent = await db.get<User>('SELECT * FROM users WHERE id = ?', parentId);

        if (!parent) return res.status(404).json({ error: 'Parent not found' });
        if (parent.role !== 'parent') return res.status(403).json({ error: 'Only parents can create children' });

        const childrenCount = await db.get<{ count: number }>('SELECT count(*) as count FROM user_children WHERE parentId = ?', parentId);
        if (childrenCount && childrenCount.count >= 3) {
            return res.status(400).json({ error: 'Maximum 3 children allowed' });
        }

        const { hash, salt } = hashPassword(password);

        let childAvatar = avatar;
        if (!childAvatar) {
            childAvatar = gender === 'girl' ? '👧' : '👦';
        }

        const newChild: User = {
            id: crypto.randomUUID(),
            name,
            nickname,
            gender: gender as 'boy' | 'girl' | undefined,
            avatar: childAvatar,
            passwordHash: hash,
            salt: salt,
            role: 'child',
            children: []
        };

        await db.run(
            `INSERT INTO users (id, name, avatar, passwordHash, salt, role, gender, nickname)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            newChild.id, newChild.name, newChild.avatar, newChild.passwordHash, newChild.salt, newChild.role, newChild.gender, newChild.nickname
        );

        await db.run(
            'INSERT INTO user_children (parentId, childId) VALUES (?, ?)',
            parentId, newChild.id
        );

        // Init Preferences
        await db.run(
            `INSERT INTO user_preferences (userId) VALUES (?)`,
            newChild.id
        );

        res.json(toPublicUser(newChild));

    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Get Children Summary for Parent
app.get('/api/user/:parentId/children', async (req, res) => {
    const { parentId } = req.params;
    try {
        const db = getDb();
        const parent = await db.get('SELECT id FROM users WHERE id = ?', parentId);
        if (!parent) return res.status(404).json({ error: 'Parent not found' });

        const children = await db.all<User[]>(
            `SELECT u.* FROM users u
             JOIN user_children uc ON u.id = uc.childId
             WHERE uc.parentId = ?`,
            parentId
        );

        const result = await Promise.all(children.map(async (child) => {
            const progressCount = await db.get<{ count: number }>(
                'SELECT count(*) as count FROM user_progress WHERE userId = ?',
                child.id
            );
            return {
                ...toPublicUser(child),
                learningCount: progressCount?.count || 0
            };
        }));

        res.json(result);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Delete Child Account
app.delete('/api/user/:parentId/children/:childId', async (req, res) => {
    const { parentId, childId } = req.params;

    try {
        const db = getDb();
        const parent = await db.get<User>('SELECT role FROM users WHERE id = ?', parentId);
        if (!parent) return res.status(404).json({ error: 'Parent not found' });
        if (parent.role !== 'parent') return res.status(403).json({ error: 'Unauthorized' });

        const relation = await db.get('SELECT * FROM user_children WHERE parentId = ? AND childId = ?', parentId, childId);
        if (!relation) {
            return res.status(403).json({ error: 'Child not found in your family' });
        }

        // Delete relationship
        await db.run('DELETE FROM user_children WHERE parentId = ? AND childId = ?', parentId, childId);

        // Delete user data
        await db.run('DELETE FROM user_progress WHERE userId = ?', childId);
        await db.run('DELETE FROM user_preferences WHERE userId = ?', childId);

        // Delete user
        await db.run('DELETE FROM users WHERE id = ?', childId);

        res.json({ success: true });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

app.post('/api/login', async (req, res) => {
    const { name, password } = req.body;
    try {
        const db = getDb();
        const user = await db.get<User>('SELECT * FROM users WHERE name = ?', name);

        if (!user || !user.passwordHash) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const isValid = verifyPassword(password, user.passwordHash, user.salt);
        if (!isValid) return res.status(401).json({ error: 'Invalid credentials' });

        // Fetch parent role children or child info properly if needed? 
        // For now, minimal user info is enough as frontend fetches children separately
        res.json(toPublicUser(user));
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Get Only Safe User List
app.get('/api/users', async (req, res) => {
    try {
        const db = getDb();
        const users = await db.all<User[]>('SELECT * FROM users');
        res.json(users.map(toPublicUser));
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Error fetching users' });
    }
});


// 3. User Specific State
app.get('/api/user/:userId/state', async (req, res) => {
    const { userId } = req.params;
    try {
        const db = getDb();

        // Get Preferences
        const prefsRow = await db.get('SELECT * FROM user_preferences WHERE userId = ?', userId);
        const preferences: UserPreferences = prefsRow ? {
            targetDifficulty: prefsRow.targetDifficulty,
            favoriteTags: JSON.parse(prefsRow.favoriteTags || '[]'),
            likes: JSON.parse(prefsRow.likes || '[]'),
            audioSettings: prefsRow.audioSettings ? JSON.parse(prefsRow.audioSettings) : undefined
        } : { favoriteTags: [], targetDifficulty: 1, likes: [] };

        // Get Progress
        const progressRows = await db.all<UserProgress[]>('SELECT * FROM user_progress WHERE userId = ?', userId);
        const progress: Record<string, UserProgress> = {};
        progressRows.forEach(row => {
            progress[row.poemId] = row;
        });

        res.json({ progress, preferences });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// 4. Update Preferences
app.patch('/api/user/:userId', async (req, res) => {
    const { userId } = req.params;
    const { avatar, nickname } = req.body;

    try {
        const db = getDb();
        const user = await db.get<User>('SELECT * FROM users WHERE id = ?', userId);
        if (!user) return res.status(404).json({ error: 'User not found' });

        const updates: string[] = [];
        const values: any[] = [];

        if (avatar) {
            updates.push('avatar = ?');
            values.push(avatar);
        }
        if (nickname) {
            updates.push('nickname = ?');
            values.push(nickname);
        }

        if (updates.length === 0) {
            return res.json(toPublicUser(user));
        }

        values.push(userId);
        await db.run(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, ...values);

        const updatedUser = await db.get<User>('SELECT * FROM users WHERE id = ?', userId);
        res.json(toPublicUser(updatedUser!));
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// 4. Update Preferences
app.post('/api/user/:userId/preferences', async (req, res) => {
    const { userId } = req.params;
    const newPrefs = req.body;

    try {
        const db = getDb();
        const existing = await db.get('SELECT * FROM user_preferences WHERE userId = ?', userId);

        let currentPrefs = existing ? {
            targetDifficulty: existing.targetDifficulty,
            favoriteTags: JSON.parse(existing.favoriteTags || '[]'),
            likes: JSON.parse(existing.likes || '[]'),
            audioSettings: existing.audioSettings ? JSON.parse(existing.audioSettings) : undefined
        } : { favoriteTags: [], targetDifficulty: 1, likes: [] };

        const updated = { ...currentPrefs, ...newPrefs };

        await db.run(
            `INSERT OR REPLACE INTO user_preferences (userId, targetDifficulty, favoriteTags, likes, audioSettings)
             VALUES (?, ?, ?, ?, ?)`,
            userId,
            updated.targetDifficulty,
            JSON.stringify(updated.favoriteTags),
            JSON.stringify(updated.likes),
            JSON.stringify(updated.audioSettings || {})
        );

        res.json(updated);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// 4.5 Toggle Like
app.post('/api/user/:userId/likes', async (req, res) => {
    const { userId } = req.params;
    const { poemId } = req.body;

    if (!poemId) return res.status(400).json({ error: 'Missing poemId' });

    try {
        const db = getDb();
        const row = await db.get('SELECT likes FROM user_preferences WHERE userId = ?', userId);
        let likes: string[] = row ? JSON.parse(row.likes || '[]') : [];

        const index = likes.indexOf(poemId);
        if (index === -1) {
            likes.push(poemId);
        } else {
            likes.splice(index, 1);
        }

        await db.run(
            `INSERT OR IGNORE INTO user_preferences (userId) VALUES (?)`, userId
        ); // ensure exists
        await db.run(
            `UPDATE user_preferences SET likes = ? WHERE userId = ?`,
            JSON.stringify(likes), userId
        );

        res.json(likes);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// 5. Submit Review
app.post('/api/user/:userId/review', async (req, res) => {
    const { userId } = req.params;
    const { poemId, grade } = req.body;

    if (!poemId || grade === undefined) {
        return res.status(400).json({ error: 'Missing poemId or grade' });
    }

    try {
        const db = getDb();

        const row = await db.get<UserProgress>(
            'SELECT * FROM user_progress WHERE userId = ? AND poemId = ?',
            userId, poemId
        );

        const currentProgress = row || createInitialProgress(poemId);
        const updatedProgress = calculateNextReview(currentProgress, grade as ReviewGrade);

        await db.run(
            `INSERT OR REPLACE INTO user_progress (userId, poemId, repetitionCount, interval, easeFactor, nextReviewDate, lastReviewDate)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            userId,
            poemId,
            updatedProgress.repetitionCount,
            updatedProgress.interval,
            updatedProgress.easeFactor,
            updatedProgress.nextReviewDate,
            updatedProgress.lastReviewDate
        );

        res.json(updatedProgress);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// 6. Get Recommendations
app.get('/api/user/:userId/recommendations', async (req, res) => {
    const { userId } = req.params;
    try {
        const db = getDb();

        // Fetch data
        const prefsRow = await db.get('SELECT * FROM user_preferences WHERE userId = ?', userId);
        const preferences: UserPreferences = prefsRow ? {
            targetDifficulty: prefsRow.targetDifficulty,
            favoriteTags: JSON.parse(prefsRow.favoriteTags || '[]'),
            likes: JSON.parse(prefsRow.likes || '[]'),
            audioSettings: prefsRow.audioSettings ? JSON.parse(prefsRow.audioSettings) : undefined
        } : { favoriteTags: [], targetDifficulty: 1, likes: [] };

        const progressRows = await db.all<UserProgress[]>('SELECT * FROM user_progress WHERE userId = ?', userId);
        const progress: Record<string, UserProgress> = {};
        progressRows.forEach(row => {
            progress[row.poemId] = row;
        });

        // Optimization: Don't load all 80k poems for recommendations if possible
        // For now, let's just fetch a random sample or top 100 simple ones
        // Since we don't have a recommendation engine that queries SQL yet, we'll fetch a batch.

        // Strategy: Fetch 50 random poems + some matching difficulty
        // This is a naive implementation replacement
        const poems = await db.all<Poem[]>('SELECT * FROM poems ORDER BY RANDOM() LIMIT 50');
        const parsedPoems = poems.map(p => ({
            ...p,
            content: JSON.parse(p.content as any),
            pinyin: p.pinyin ? JSON.parse(p.pinyin as any) : undefined,
            tags: JSON.parse(p.tags as any || '[]'),
            explanation: p.explanation ? JSON.parse(p.explanation as any) : undefined,
            media: p.media ? JSON.parse(p.media as any) : undefined
        }));

        const recs = getRecommendations(
            parsedPoems as unknown as Poem[],
            progress,
            preferences
        );
        res.json(recs);
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

app.listen(PORT, () => {
    console.log(`Backend Server running on http://localhost:${PORT}`);
});
