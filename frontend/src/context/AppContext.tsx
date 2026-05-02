import React, { createContext, useContext, useEffect, useState } from 'react';
import { Poem, UserPreferences, UserProgress, ReviewGrade, User, AudioSettings } from '../types';
import { api } from '../api/client';
import { ACHIEVEMENTS } from '../data/achievements';

interface AppContextType {
    currentUser: User | null; // The authenticated parent (or solitary user)
    activeProfile: User | null; // The user currently learning (could be child)
    poems: Poem[];
    userProgress: Record<string, UserProgress>;
    preferences: UserPreferences;
    login: (user: User, rememberMe: boolean) => Promise<void>;
    logout: () => void;
    switchProfile: (userId: string) => Promise<void>;
    reviewPoem: (poemId: string, grade: ReviewGrade) => Promise<void>;
    toggleLike: (poemId: string) => Promise<void>;
    likes: string[];
    updatePreferences: (prefs: Partial<UserPreferences>) => void;
    updateProfile: (data: { avatar?: string, nickname?: string }) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [activeProfile, setActiveProfile] = useState<User | null>(null); // New State
    const [poems, setPoems] = useState<Poem[]>([]);
    const [userProgress, setUserProgress] = useState<Record<string, UserProgress>>({});


    const [preferences, setPreferences] = useState<UserPreferences>({
        favoriteTags: [],
        targetDifficulty: 1,
        likes: [], // Initialize likes
        unlockedAchievements: [],
        audioSettings: {
            repeatCount: 1,
            autoNext: false,
            playbackMode: 'sequential'
        }
    });

    // Check Streak
    const checkStreak = () => {
        if (!activeProfile) return;

        const today = new Date().toISOString().split('T')[0];
        const lastActive = preferences.lastActiveDate;
        let streak = preferences.loginStreak || 0;

        if (lastActive !== today) {
            const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
            if (lastActive === yesterday) {
                streak += 1;
            } else {
                streak = 1;
            }
            // Update preferences directly (this will trigger effect below)
            updatePreferences({ lastActiveDate: today, loginStreak: streak });
        }
    };

    // Run streak check on load/activeProfile change
    useEffect(() => {
        if (activeProfile) {
            checkStreak();
        }
    }, [activeProfile]);

    // Check Achievements whenever progress or preferences/likes change
    useEffect(() => {
        if (!activeProfile) return;

        const unlocked = preferences.unlockedAchievements || [];
        const newUnlocks: string[] = [];

        ACHIEVEMENTS.forEach(ach => {
            if (!unlocked.includes(ach.id)) {
                if (ach.condition(userProgress, preferences, poems)) {
                    newUnlocks.push(ach.id);
                }
            }
        });

        if (newUnlocks.length > 0) {
            // Update preferences with new achievements
            const updatedList = [...unlocked, ...newUnlocks];
            updatePreferences({ unlockedAchievements: updatedList });
            // Ideally trigger a visual toast here. 
            // For now, simple console log or alert.
            // console.log("New Achievement Unlocked!", newUnlocks);
            // alert(`🎉 恭喜！你解锁了 ${newUnlocks.length} 个新成就！`); // A bit intrusive?
        }
    }, [userProgress, preferences.likes]); // Depend on progress and likes

    // Load Poems once on mount (shared data)
    useEffect(() => {
        api.getPoems().then(setPoems).catch(console.error);

        // Check persistence
        // Check persistence (Local or Session)
        const storedUser = localStorage.getItem('currentUser') || sessionStorage.getItem('currentUser');
        if (storedUser) {
            try {
                const user = JSON.parse(storedUser);
                // We call the internal login logic directly or set state.
                // Since 'login' function might be recreated, we can just duplicate logic or hope closure catches it?
                // Actually 'login' is available in scope.
                // But better to just set state directly here to avoid issues or complex dependencies.
                setCurrentUser(user);
                setActiveProfile(user);
                loadProfileState(user.id);
            } catch (e) {
                localStorage.removeItem('currentUser');
                sessionStorage.removeItem('currentUser');
            }
        }
    }, []);

    const login = async (user: User, rememberMe: boolean) => {
        setCurrentUser(user);
        setActiveProfile(user); // Default to parent profile
        if (rememberMe) {
            localStorage.setItem('currentUser', JSON.stringify(user));
        } else {
            sessionStorage.setItem('currentUser', JSON.stringify(user));
        }

        await loadProfileState(user.id);
    };

    const loadProfileState = async (userId: string) => {
        try {
            const userData = await api.getUserState(userId);
            setUserProgress(userData.progress);
            setPreferences(userData.preferences);
        } catch (e) {
            console.error('Failed to load user state', e);
        }
    };

    const switchProfile = async (userId: string) => {
        // If switching to self (Parent)
        if (currentUser && userId === currentUser.id) {
            setActiveProfile(currentUser);
            await loadProfileState(currentUser.id);
            return;
        }

        // If switching to Child
        // In a real app we'd verify the hierarchy, but for now trusting the ID
        // We need the Child's User Object (Name/Avatar/Role)
        // Since we don't have it locally stored easily, we might need to fetch it or finding from children list
        // For simplicity, let's assume the caller passes the User object or we fetch activeProfile details if missing.
        // Actually, let's fetch the children list to find the user, or fetch user details.
        // Or simpler: switchProfile takes a User object? No, ID is cleaner.
        // Let's just fetch state. But for the UI Name/Avatar, we need to know who Active Profile is.
        // Optimization: Helper to get profile details, but for now let's rely on dashboard to pass fetched child object?
        // Wait, Context needs to hold the Active User Object.

        // Let's implement a fetch active profile logic if needed, OR fetching children list on login
        // For this step, I'll fetch children list from API to find the child if needed?
        // Better: client.ts -> api.getUser(id)? We don't have that endpoint exposed publicly for children details specifically except via parent.
        // Let's assume fetching state is enough for data, but for UI we need the object.
        // Implementation: switchProfile will try to find userId in currentUser's children list (fetched via API)

        if (currentUser) {
            const children = await api.getChildren(currentUser.id);
            const child = children.find((c: any) => c.id === userId);
            if (child) {
                setActiveProfile(child);
                await loadProfileState(userId);
            }
        }
    };

    const logout = () => {
        setCurrentUser(null);
        setActiveProfile(null);
        setUserProgress({});
        setPreferences({ favoriteTags: [], targetDifficulty: 1, likes: [] });
        localStorage.removeItem('currentUser');
        sessionStorage.removeItem('currentUser');
    };

    const reviewPoem = async (poemId: string, grade: ReviewGrade) => {
        if (!activeProfile) return;
        try {
            const updatedProgress = await api.submitReview(activeProfile.id, poemId, grade);
            setUserProgress((prev) => ({ ...prev, [poemId]: updatedProgress }));
        } catch (err) {
            console.error("Failed to submit review", err);
        }
    };

    const toggleLike = async (poemId: string) => {
        if (!activeProfile) return;
        try {
            const newLikes = await api.toggleLike(activeProfile.id, poemId);
            setPreferences(prev => ({ ...prev, likes: newLikes }));
        } catch (err) {
            console.error("Failed to toggle like", err);
        }
    };

    const likes = preferences.likes || [];

    const updatePreferences = async (prefs: Partial<UserPreferences>) => {
        if (!activeProfile) return;
        try {
            const updated = await api.updatePreferences(activeProfile.id, prefs);
            setPreferences(updated);
        } catch (err) {
            console.error("Failed to update preferences", err);
        }
    };

    const updateProfile = async (data: { avatar?: string, nickname?: string }) => {
        if (!activeProfile) return;
        try {
            const updatedUser = await api.updateProfile(activeProfile.id, data);
            setActiveProfile(updatedUser);
            // Also update currentUser if it's the same person
            if (currentUser && currentUser.id === updatedUser.id) {
                setCurrentUser(updatedUser);
                // Update storage
                const storage = localStorage.getItem('currentUser') ? localStorage : sessionStorage;
                storage.setItem('currentUser', JSON.stringify(updatedUser));
            }
        } catch (err) {
            console.error("Failed to update profile", err);
        }
    };



    return (
        <AppContext.Provider
            value={{
                currentUser,
                activeProfile,
                poems,
                userProgress,
                preferences,
                login,
                logout,
                switchProfile,
                reviewPoem,
                toggleLike,
                likes,
                updatePreferences,
                updateProfile
            }}
        >
            {children}
        </AppContext.Provider>
    );
};

export const useApp = () => {
    const context = useContext(AppContext);
    if (context === undefined) {
        throw new Error('useApp must be used within an AppProvider');
    }
    return context;
};
