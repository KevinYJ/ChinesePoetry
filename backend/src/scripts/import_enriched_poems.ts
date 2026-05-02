import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import fs from 'fs';
import { pinyin } from 'pinyin-pro';
import crypto from 'crypto';

// Path to enriched poetry repo
const ENRICHED_REPO_PATH = 'D:\\AI Tools\\chinese-poetry-enriched';

const dbPath = path.join(__dirname, '../../database.sqlite');

// Generate unique ID based on poem content
const generatePoemId = (title: string, author: string, dynasty: string): string => {
    const key = `${dynasty}-${author}-${title}`;
    return crypto.createHash('md5').update(key).digest('hex');
};

// Map difficulty based on dynasty/type
const getDifficulty = (dynasty: string, type?: string): number => {
    if (type === 'ci' || dynasty === '宋') return 4; // Song Ci is harder
    if (dynasty === '元') return 4; // Yuan Qu is harder
    if (dynasty === '唐') return 3; // Tang poems
    return 3; // Default
};

const importEnrichedPoems = async () => {
    const db = await open({
        filename: dbPath,
        driver: sqlite3.Database
    });

    console.log('Connected to database at', dbPath);
    console.log('Starting enriched poetry import...\n');

    let totalImported = 0;
    let totalSkipped = 0;

    const stmt = await db.prepare(`
        INSERT OR REPLACE INTO poems (id, title, dynasty, author, content, pinyin, tags, difficulty, translation, explanation, media)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    // Helper function to process a single poem
    const processPoem = async (poem: any, dynasty: string, type?: string) => {
        try {
            const title = poem.title || poem.rhythmic || '无题';
            const author = poem.author || '佚名';
            const paragraphs = poem.paragraphs || poem.content;

            if (!paragraphs || paragraphs.length === 0) {
                totalSkipped++;
                return;
            }

            const id = generatePoemId(title, author, dynasty);
            const contentStr = JSON.stringify(paragraphs);

            // Generate pinyin if not present
            let pinyinStr = '[]';
            if (poem.pinyin) {
                pinyinStr = JSON.stringify(poem.pinyin);
            } else {
                const pinyinLines = paragraphs.map((line: string) =>
                    pinyin(line, { toneType: 'symbol' })
                );
                pinyinStr = JSON.stringify(pinyinLines);
            }

            // Process tags
            let tags = poem.tags || [];
            if (type === 'ci') tags.push('宋词');
            if (type === 'qu') tags.push('元曲');
            const tagsStr = JSON.stringify(tags);

            // Process explanation (enriched data)
            let explanationObj: any = {};
            if (poem.explanation) {
                explanationObj.appreciation = poem.explanation;
            }
            if (poem.classification) {
                explanationObj.classification = poem.classification;
            }
            if (poem.keywords) {
                explanationObj.keywords = poem.keywords;
            }
            if (poem.background) {
                explanationObj.background = poem.background;
            }
            if (poem.theme) {
                explanationObj.theme = poem.theme;
            }
            // For Shuimo Tangshi
            if (poem.prologue) {
                explanationObj.appreciation = poem.prologue;
            }

            const explanationStr = Object.keys(explanationObj).length > 0
                ? JSON.stringify(explanationObj)
                : null;

            // Translation
            const translation = poem.translation || null;

            // Media (will be enriched later with images)
            const media = poem.media ? JSON.stringify(poem.media) : null;

            const difficulty = getDifficulty(dynasty, type);

            await stmt.run(
                id,
                title,
                dynasty,
                author,
                contentStr,
                pinyinStr,
                tagsStr,
                difficulty,
                translation,
                explanationStr,
                media
            );

            totalImported++;
        } catch (error) {
            console.error(`Error processing poem "${poem.title || 'unknown'}":`, error);
            totalSkipped++;
        }
    };

    // Process Song Ci (宋词)
    console.log('Processing Song Ci (宋词)...');
    const songDir = path.join(ENRICHED_REPO_PATH, '宋词');
    if (fs.existsSync(songDir)) {
        const files = fs.readdirSync(songDir).filter(f => f.endsWith('.json'));
        for (const file of files) {
            console.log(`  - Processing ${file}...`);
            const content = fs.readFileSync(path.join(songDir, file), 'utf-8');
            const poems = JSON.parse(content);

            if (Array.isArray(poems)) {
                for (const poem of poems) {
                    await processPoem(poem, '宋', 'ci');
                }
            }
        }
    }
    console.log(`Song Ci imported: ${totalImported}\n`);

    // Process Yuan Qu (元曲)
    console.log('Processing Yuan Qu (元曲)...');
    const yuanFile = path.join(ENRICHED_REPO_PATH, '元曲', 'yuanqu.json');
    if (fs.existsSync(yuanFile)) {
        const content = fs.readFileSync(yuanFile, 'utf-8');
        const poems = JSON.parse(content);
        const beforeCount = totalImported;

        if (Array.isArray(poems)) {
            for (const poem of poems) {
                await processPoem(poem, '元', 'qu');
            }
        }
        console.log(`Yuan Qu imported: ${totalImported - beforeCount}\n`);
    }

    // Process Shuimo Tangshi (水墨唐诗)
    console.log('Processing Shuimo Tangshi (水墨唐诗)...');
    const shuimoFile = path.join(ENRICHED_REPO_PATH, '水墨唐诗', 'shuimotangshi.json');
    if (fs.existsSync(shuimoFile)) {
        const content = fs.readFileSync(shuimoFile, 'utf-8');
        const poems = JSON.parse(content);
        const beforeCount = totalImported;

        if (Array.isArray(poems)) {
            for (const poem of poems) {
                await processPoem(poem, '唐');
            }
        }
        console.log(`Shuimo Tangshi imported: ${totalImported - beforeCount}\n`);
    }

    // Process Caocao (曹操诗集)
    console.log('Processing Caocao Poetry (曹操诗集)...');
    const caocaoFile = path.join(ENRICHED_REPO_PATH, '曹操诗集', 'caocao.json');
    if (fs.existsSync(caocaoFile)) {
        const content = fs.readFileSync(caocaoFile, 'utf-8');
        const poems = JSON.parse(content);
        const beforeCount = totalImported;

        if (Array.isArray(poems)) {
            for (const poem of poems) {
                await processPoem(poem, '汉魏');
            }
        }
        console.log(`Caocao Poetry imported: ${totalImported - beforeCount}\n`);
    }

    // Process Lunyu (论语)
    console.log('Processing Lunyu (论语)...');
    const lunyuFile = path.join(ENRICHED_REPO_PATH, '论语', 'lunyu.json');
    if (fs.existsSync(lunyuFile)) {
        const content = fs.readFileSync(lunyuFile, 'utf-8');
        const data = JSON.parse(content);
        const beforeCount = totalImported;

        if (Array.isArray(data)) {
            for (const item of data) {
                // Lunyu has a different structure
                const poem = {
                    title: item.chapter || '论语',
                    author: '孔子',
                    paragraphs: item.paragraphs || [item.content],
                    explanation: item.explanation,
                    translation: item.translation
                };
                await processPoem(poem, '先秦');
            }
        }
        console.log(`Lunyu imported: ${totalImported - beforeCount}\n`);
    }

    // Process Mengzi (四书五经/mengzi.json)
    console.log('Processing Mengzi (孟子)...');
    const mengziFile = path.join(ENRICHED_REPO_PATH, '四书五经', 'mengzi.json');
    if (fs.existsSync(mengziFile)) {
        const content = fs.readFileSync(mengziFile, 'utf-8');
        const data = JSON.parse(content);
        const beforeCount = totalImported;

        if (Array.isArray(data)) {
            for (const item of data) {
                const poem = {
                    title: item.chapter || '孟子',
                    author: '孟子',
                    paragraphs: item.paragraphs || [item.content],
                    explanation: item.explanation,
                    translation: item.translation
                };
                await processPoem(poem, '先秦');
            }
        }
        console.log(`Mengzi imported: ${totalImported - beforeCount}\n`);
    }

    await stmt.finalize();

    console.log('\n=== Import Summary ===');
    console.log(`Total poems imported: ${totalImported}`);
    console.log(`Total poems skipped: ${totalSkipped}`);
    console.log('✅ Enriched poetry import complete!\n');

    // Verify import
    const verifyCount = await db.get('SELECT COUNT(*) as count FROM poems');
    console.log(`Database verification: ${verifyCount.count} poems in database`);

    await db.close();
};

importEnrichedPoems().catch(console.error);
