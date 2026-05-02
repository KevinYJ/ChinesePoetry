import fs from 'fs';
import path from 'path';
import { initDb, getDb } from './db';
import { User, UserProgress } from './types';

const DB_FILE = path.join(__dirname, '../persistence.json');

interface UserData {
    progress: Record<string, UserProgress>;
    preferences: {
        favoriteTags: string[];
        targetDifficulty: number;
        likes: string[];
    };
}

interface OldDatabase {
    users: User[];
    userData: Record<string, UserData>;
}

const migrate = async () => {
    if (!fs.existsSync(DB_FILE)) {
        console.log('No persistence.json found, skipping migration.');
        return;
    }

    console.log('Starting migration...');
    const oldDb: OldDatabase = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));

    await initDb();
    const db = getDb();

    // 1. Migrate Users
    for (const user of oldDb.users) {
        const existing = await db.get('SELECT id FROM users WHERE id = ?', user.id);
        if (!existing) {
            await db.run(
                `INSERT INTO users (id, name, avatar, passwordHash, salt, role, parentRole, gender, nickname)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                user.id,
                user.name,
                user.avatar,
                user.passwordHash,
                user.salt,
                user.role,
                user.parentRole,
                user.gender,
                user.nickname
            );
        }
    }
    console.log(`Migrated ${oldDb.users.length} users.`);

    // 2. Migrate Children Relations
    for (const user of oldDb.users) {
        if (user.children && user.children.length > 0) {
            for (const childId of user.children) {
                // Check if relation exists
                const existing = await db.get('SELECT * FROM user_children WHERE parentId =? AND childId = ?', user.id, childId);
                if (!existing) {
                    await db.run('INSERT INTO user_children (parentId, childId) VALUES (?, ?)', user.id, childId);
                }
            }
        }
    }
    console.log('Migrated parent-child relationships.');

    // 3. Migrate User Data (Progress & Preferences)
    if (oldDb.userData) {
        for (const [userId, data] of Object.entries(oldDb.userData)) {
            // Preferences
            if (data.preferences) {
                const favTags = JSON.stringify(data.preferences.favoriteTags || []);
                const likes = JSON.stringify(data.preferences.likes || []);
                const diff = data.preferences.targetDifficulty || 1;

                await db.run(
                    `INSERT OR REPLACE INTO user_preferences (userId, targetDifficulty, favoriteTags, likes)
                     VALUES (?, ?, ?, ?)`,
                    userId, diff, favTags, likes
                );
            }

            // Progress
            if (data.progress) {
                for (const [poemId, prog] of Object.entries(data.progress)) {
                    await db.run(
                        `INSERT OR REPLACE INTO user_progress (userId, poemId, repetitionCount, interval, easeFactor, nextReviewDate, lastReviewDate)
                         VALUES (?, ?, ?, ?, ?, ?, ?)`,
                        userId,
                        poemId, // prog.poemId might be missing in some old data, but key is safe
                        prog.repetitionCount,
                        prog.interval,
                        prog.easeFactor,
                        prog.nextReviewDate,
                        prog.lastReviewDate
                    );
                }
            }
        }
    }
    console.log('Migrated user data and progress.');
    console.log('Migration complete.');
};

migrate().catch(console.error);
