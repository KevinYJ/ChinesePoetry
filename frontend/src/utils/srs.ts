import { UserProgress, ReviewGrade } from '../types';

const DEFAULT_EASE = 2.5;

export const createInitialProgress = (poemId: string): UserProgress => ({
    poemId,
    repetitionCount: 0,
    interval: 0,
    easeFactor: DEFAULT_EASE,
    nextReviewDate: Date.now(),
});

/**
 * Calculates new progress based on the SuperMemo-2 (SM-2) algorithm.
 */
export const calculateNextReview = (
    progress: UserProgress,
    grade: ReviewGrade
): UserProgress => {
    let { repetitionCount, interval, easeFactor } = progress;

    if (grade >= 3) {
        // Correct response
        if (repetitionCount === 0) {
            interval = 1;
        } else if (repetitionCount === 1) {
            interval = 6;
        } else {
            interval = Math.round(interval * easeFactor);
        }
        repetitionCount += 1;
    } else {
        // Incorrect response - reset interval but keep ease factor (mostly) or reduce it?
        // SM-2 resets interval to 1 on failure
        repetitionCount = 0;
        interval = 1;
    }

    // Update Ease Factor
    // EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
    // q is grade
    const newEaseFactor = easeFactor + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02));

    // EF should not drop below 1.3
    const validEaseFactor = Math.max(1.3, newEaseFactor);

    const nextReviewDate = Date.now() + interval * 24 * 60 * 60 * 1000;

    return {
        poemId: progress.poemId,
        repetitionCount,
        interval,
        easeFactor: validEaseFactor,
        nextReviewDate,
        lastReviewDate: Date.now(),
    };
};

export const isDue = (progress: UserProgress): boolean => {
    return progress.nextReviewDate <= Date.now();
};
