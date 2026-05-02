import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';

const dbPath = path.join(__dirname, '../../database.sqlite');

const clearDatabase = async () => {
    const db = await open({
        filename: dbPath,
        driver: sqlite3.Database
    });

    console.log('Connected to database at', dbPath);
    console.log('⚠️  WARNING: This will delete ALL data from the database!');
    console.log('Starting database cleanup...\n');

    try {
        // Get counts before deletion
        const poemsCount = await db.get('SELECT COUNT(*) as count FROM poems');
        const usersCount = await db.get('SELECT COUNT(*) as count FROM users');
        const progressCount = await db.get('SELECT COUNT(*) as count FROM user_progress');
        const preferencesCount = await db.get('SELECT COUNT(*) as count FROM user_preferences');
        const childrenCount = await db.get('SELECT COUNT(*) as count FROM user_children');

        console.log('Current database contents:');
        console.log(`  - Poems: ${poemsCount.count}`);
        console.log(`  - Users: ${usersCount.count}`);
        console.log(`  - User Progress: ${progressCount.count}`);
        console.log(`  - User Preferences: ${preferencesCount.count}`);
        console.log(`  - User Children: ${childrenCount.count}\n`);

        // Delete all data from tables
        await db.run('DELETE FROM user_children');
        await db.run('DELETE FROM user_progress');
        await db.run('DELETE FROM user_preferences');
        await db.run('DELETE FROM users');
        await db.run('DELETE FROM poems');

        console.log('✅ Successfully deleted all data from database!');
        console.log('Table structures have been preserved.\n');

        // Verify deletion
        const verifyPoems = await db.get('SELECT COUNT(*) as count FROM poems');
        const verifyUsers = await db.get('SELECT COUNT(*) as count FROM users');

        console.log('Verification:');
        console.log(`  - Poems remaining: ${verifyPoems.count}`);
        console.log(`  - Users remaining: ${verifyUsers.count}`);

    } catch (error) {
        console.error('Error clearing database:', error);
        throw error;
    } finally {
        await db.close();
        console.log('\nDatabase connection closed.');
    }
};

clearDatabase().catch(console.error);
