import { Poem, UserPreferences, UserProgress } from '../types';

export const getRecommendations = (
    allPoems: Poem[],
    userProgress: Record<string, UserProgress>,
    preferences: UserPreferences
): Poem[] => {
    // 1. Filter out poems that are already being learned (present in userProgress)
    const availablePoems = allPoems.filter((poem) => !userProgress[poem.id]);

    // 2. Score remaining poems
    const scoredPoems = availablePoems.map((poem) => {
        let score = 0;

        // Preference Match: Tags (Weight: 10 per match)
        const tagMatchCount = poem.tags.filter((tag) =>
            preferences.favoriteTags.includes(tag)
        ).length;
        score += tagMatchCount * 10;

        // Difficulty Match (Weight: 20 if exact, 10 if close)
        const diffDiff = Math.abs(poem.difficulty - preferences.targetDifficulty);
        if (diffDiff === 0) {
            score += 20;
        } else if (diffDiff === 1) {
            score += 10;
        } else {
            score -= diffDiff * 5; // Penalize too far from target
        }

        return { poem, score };
    });

    // 3. Sort by score descending
    scoredPoems.sort((a, b) => b.score - a.score);

    // 4. Return top 5
    return scoredPoems.slice(0, 5).map((item) => item.poem);
};
