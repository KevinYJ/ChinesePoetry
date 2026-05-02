import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import fs from 'fs';
import { pinyin } from 'pinyin-pro';
import crypto from 'crypto';

// Path to chinese-poetry repo
const POETRY_REPO_PATH = 'D:\\AI Tools\\chinese-poetry';

// Initial Poems Data (migrate this too)
import poemsData from '../data/poems.json';

const dbPath = path.join(__dirname, '../../database.sqlite');

const initDb = async () => {
    return open({
        filename: dbPath,
        driver: sqlite3.Database
    });
};

const importPoems = async () => {
    const db = await initDb();
    console.log('Connected to database at', dbPath);

    // Ensure table exists (in case script runs before server init)
    await db.exec(`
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
        )
    `);

    // 1. Import Existing poems.json (High Quality, with tags/explanation)
    console.log('Importing existing curated poems...');
    const stmt = await db.prepare(`
        INSERT OR REPLACE INTO poems (id, title, dynasty, author, content, pinyin, tags, difficulty, translation, explanation, media)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const p of poemsData) {
        await stmt.run(
            p.id,
            p.title,
            p.dynasty,
            p.author,
            JSON.stringify(p.content),
            JSON.stringify(p.pinyin),
            JSON.stringify(p.tags),
            p.difficulty,
            p.translation,
            JSON.stringify(p.explanation),
            JSON.stringify(p.media)
        );
    }
    await stmt.finalize();
    console.log(`Imported ${poemsData.length} existing poems.`);

    // 2. Import Tang Poems
    console.log('Scanning Tang Poems...');
    const tangDir = path.join(POETRY_REPO_PATH, '全唐诗');
    if (fs.existsSync(tangDir)) {
        const files = fs.readdirSync(tangDir).filter(f => f.startsWith('poet.tang.') && f.endsWith('.json'));

        for (const file of files) {
            console.log(`Processing ${file}...`);
            const content = fs.readFileSync(path.join(tangDir, file), 'utf-8');
            try {
                const poems = JSON.parse(content);
                const batchSize = 100;

                // Process in batches
                for (let i = 0; i < poems.length; i += batchSize) {
                    const batch = poems.slice(i, i + batchSize);

                    const insertQuery = `
                        INSERT OR IGNORE INTO poems (id, title, dynasty, author, content, pinyin, tags, difficulty, translation, explanation, media)
                        VALUES ${batch.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ')}
                    `;

                    const values: any[] = [];

                    for (const p of batch) {
                        // Generate ID deterministically or random? Random is fine for new data.
                        const id = crypto.randomUUID();
                        const title = p.title || '无题';
                        const dynasty = '唐';
                        const author = p.author || '佚名';
                        const lines = p.paragraphs; // chinese-poetry uses 'paragraphs'

                        // Skip if no content
                        if (!lines || lines.length === 0) continue;

                        const contentStr = JSON.stringify(lines);

                        // Generate Pinyin
                        const pinyinLines = lines.map((line: string) => pinyin(line, { toneType: 'symbol' }));
                        const pinyinStr = JSON.stringify(pinyinLines);

                        values.push(
                            id,
                            title,
                            dynasty,
                            author,
                            contentStr,
                            pinyinStr,
                            '[]', // tags
                            3, // Default difficulty
                            null, // translation
                            null, // explanation
                            null // media
                        );
                    }

                    if (values.length > 0) {
                        await db.run(insertQuery, values);
                    }
                }

            } catch (e) {
                console.error(`Error parsing ${file}:`, e);
            }
        }
    } else {
        console.warn('Tang directory not found:', tangDir);
    }

    // 3. Import Song Ci
    console.log('Scanning Song Ci...');
    const songDir = path.join(POETRY_REPO_PATH, '宋词');
    if (fs.existsSync(songDir)) {
        const files = fs.readdirSync(songDir).filter(f => f.startsWith('ci.song.') && f.endsWith('.json'));

        for (const file of files) {
            console.log(`Processing ${file}...`);
            const content = fs.readFileSync(path.join(songDir, file), 'utf-8');
            try {
                const poems = JSON.parse(content);
                const batchSize = 100;

                for (let i = 0; i < poems.length; i += batchSize) {
                    const batch = poems.slice(i, i + batchSize);
                    const insertQuery = `
                        INSERT OR IGNORE INTO poems (id, title, dynasty, author, content, pinyin, tags, difficulty, translation, explanation, media)
                        VALUES ${batch.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ')}
                    `;
                    const values: any[] = [];

                    for (const p of batch) {
                        const id = crypto.randomUUID();
                        const title = p.rhythmic || '无题'; // Ci uses rhythmic (cipai)
                        const dynasty = '宋';
                        const author = p.author || '佚名';
                        const lines = p.paragraphs;

                        if (!lines || lines.length === 0) continue;

                        const contentStr = JSON.stringify(lines);
                        const pinyinLines = lines.map((line: string) => pinyin(line, { toneType: 'symbol' }));
                        const pinyinStr = JSON.stringify(pinyinLines);

                        values.push(
                            id,
                            title,
                            dynasty,
                            author,
                            contentStr,
                            pinyinStr,
                            '["SongCi"]',
                            4, // Ci is harder usually
                            null,
                            null,
                            null
                        );
                    }
                    if (values.length > 0) {
                        await db.run(insertQuery, values);
                    }
                }
            } catch (e) {
                console.error(`Error parsing ${file}:`, e);
            }
        }
    } else {
        console.warn('Song directory not found:', songDir);
    }

    console.log('Import complete!');
    await db.close();
};

importPoems().catch(console.error);
