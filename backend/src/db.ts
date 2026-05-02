import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import path from 'path';

export let db: Database<sqlite3.Database, sqlite3.Statement>;

export const initDb = async () => {
    db = await open({
        filename: process.env.DB_PATH || path.join(__dirname, '../database.sqlite'),
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            avatar TEXT,
            passwordHash TEXT,
            salt TEXT,
            role TEXT,
            parentRole TEXT,
            gender TEXT,
            nickname TEXT
        );

        CREATE TABLE IF NOT EXISTS user_children (
            parentId TEXT,
            childId TEXT,
            PRIMARY KEY (parentId, childId),
            FOREIGN KEY(parentId) REFERENCES users(id),
            FOREIGN KEY(childId) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS user_progress (
            userId TEXT,
            poemId TEXT,
            repetitionCount INTEGER DEFAULT 0,
            interval INTEGER DEFAULT 0,
            easeFactor REAL DEFAULT 2.5,
            nextReviewDate INTEGER,
            lastReviewDate INTEGER,
            PRIMARY KEY (userId, poemId),
            FOREIGN KEY(userId) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS user_preferences (
            userId TEXT PRIMARY KEY,
            targetDifficulty INTEGER DEFAULT 1,
            favoriteTags TEXT DEFAULT '[]',
            likes TEXT DEFAULT '[]',
            audioSettings TEXT,
            FOREIGN KEY(userId) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS poems (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            dynasty TEXT,
            author TEXT,
            content TEXT NOT NULL, -- JSON array of strings
            pinyin TEXT, -- JSON array of strings
            tags TEXT DEFAULT '[]', -- JSON array of strings
            difficulty INTEGER DEFAULT 1,
            translation TEXT,
            explanation TEXT, -- JSON object
            media TEXT -- JSON object
        );
    `);

    // Migration: Add audioSettings column if it doesn't exist
    try {
        await db.exec(`ALTER TABLE user_preferences ADD COLUMN audioSettings TEXT`);
    } catch (e: any) {
        // Find a cleaner way to check if column exists, but for sqlite, ignoring "duplicate column name" error is common lazy migration
        if (!e.message.includes('duplicate column name')) {
            // console.error('Migration note:', e.message); 
        }
    }

    console.log('Database initialized');
};

export const getDb = () => {
    if (!db) {
        throw new Error('Database not initialized. Call initDb() first.');
    }
    return db;
};
