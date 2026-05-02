import { open } from 'sqlite';
import sqlite3 from 'sqlite3';
import path from 'path';

const enrich = async () => {
    const db = await open({
        filename: path.join(__dirname, '../../database.sqlite'),
        driver: sqlite3.Database
    });

    console.log('Finding Quiet Night Thought...');
    // Find Li Bai's Jing Ye Si
    const poem = await db.get('SELECT * FROM poems WHERE title LIKE ? AND author LIKE ?', '%静夜思%', '%李白%');

    if (!poem) {
        console.error('Poem not found!');
        return;
    }

    console.log('Found poem:', poem.id, poem.title);

    const explanation = {
        background: "《静夜思》是唐代诗人李白在秋夜思念故乡而作。这首诗写于唐玄宗开元十四年（726年），当时李白26岁，旅居扬州。在一个月明星稀的夜晚，诗人抬望天空一轮明月，思乡之情油然而生。",
        annotation: "1. 疑：怀疑，以为。\n2. 霜：秋夜的霜。这里形容月光皎洁，如同地上的白霜。\n3. 举头：抬头。\n4. 低头：低头。",
        appreciation: "这首诗语言平实，感情真挚，道出了千百年来游子思乡的共同心声。前两句写景，后两句抒情。以“霜”比喻月光，营造出清冷孤寂的氛围。举头望月，低头思乡，动作简单却意味深长。",
        theme: "思乡"
    };

    const media = {
        images: ["http://localhost:3000/images/quiet_night.png"]
    };

    await db.run(
        'UPDATE poems SET explanation = ?, media = ? WHERE id = ?',
        JSON.stringify(explanation),
        JSON.stringify(media),
        poem.id
    );

    console.log('Enrichment complete!');
};

enrich().catch(console.error);
