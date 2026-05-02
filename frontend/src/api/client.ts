import { Poem, ReviewGrade, UserPreferences, UserProgress, User } from '../types';

const API_BASE = 'http://localhost:3000/api';

export const api = {
    getPoems: async (page: number = 1, limit: number = 20, q?: string, dynasty?: string): Promise<Poem[]> => {
        const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() });
        if (q) params.append('q', q);
        if (dynasty && dynasty !== 'All') params.append('dynasty', dynasty);

        const res = await fetch(`${API_BASE}/poems?${params.toString()}`);
        return res.json();
    },

    getPoemsBatch: async (ids: string[]): Promise<Poem[]> => {
        if (!ids.length) return [];
        const res = await fetch(`${API_BASE}/poems/batch?ids=${ids.join(',')}`);
        return res.json();
    },

    getDuePoems: async (userId: string): Promise<Poem[]> => {
        // Since we didn't implement a specific due endpoint yet, 
        // we might simply rely on user state progress to filter, but that requires full poems list?
        // Ah, the implementation plan mentioned specific endpoint.
        // But for now, let's just use getPoemsBatch with progress IDs.
        // Actually, backend needs to support this or frontend logic remains same (but slow if we fetch one by one).
        // Let's implement getDuePoems if we added it to server? I added /api/poems/batch. 
        // So I can fetch user progress, get IDs, and then call batch.
        return [];
    },

    getUsers: async (): Promise<User[]> => {
        const res = await fetch(`${API_BASE}/users`);
        return res.json();
    },

    register: async (name: string, password: string, parentRole?: string, avatar?: string): Promise<User> => {
        const res = await fetch(`${API_BASE}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, password, parentRole, avatar })
        });
        if (!res.ok) throw new Error('Registration failed');
        return res.json();
    },

    login: async (name: string, password: string): Promise<User> => {
        const res = await fetch(`${API_BASE}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, password })
        });
        if (!res.ok) throw new Error('Login failed');
        return res.json();
    },

    createChild: async (parentId: string, name: string, password: string, avatar: string, nickname?: string, gender?: 'boy' | 'girl'): Promise<User> => {
        const res = await fetch(`${API_BASE}/user/${parentId}/children`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, password, avatar, nickname, gender })
        });
        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Failed to create child');
        }
        return res.json();
    },

    deleteChild: async (parentId: string, childId: string): Promise<void> => {
        const res = await fetch(`${API_BASE}/user/${parentId}/children/${childId}`, {
            method: 'DELETE'
        });
        if (!res.ok) throw new Error('Failed to delete child');
        return res.json();
    },

    getChildren: async (parentId: string): Promise<any[]> => {
        const res = await fetch(`${API_BASE}/user/${parentId}/children`);
        return res.json();
    },

    getUserState: async (userId: string): Promise<{ progress: Record<string, UserProgress>, preferences: UserPreferences }> => {
        const res = await fetch(`${API_BASE}/user/${userId}/state`);
        return res.json();
    },

    updateProfile: async (userId: string, data: { avatar?: string, nickname?: string }): Promise<User> => {
        const res = await fetch(`${API_BASE}/user/${userId}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        if (!res.ok) throw new Error('Failed to update profile');
        return res.json();
    },

    updatePreferences: async (userId: string, prefs: Partial<UserPreferences>): Promise<UserPreferences> => {
        const res = await fetch(`${API_BASE}/user/${userId}/preferences`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(prefs)
        });
        return res.json();
    },

    submitReview: async (userId: string, poemId: string, grade: ReviewGrade): Promise<UserProgress> => {
        const res = await fetch(`${API_BASE}/user/${userId}/review`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ poemId, grade })
        });
        return res.json();
    },

    getRecommendations: async (userId: string): Promise<Poem[]> => {
        const res = await fetch(`${API_BASE}/user/${userId}/recommendations`);
        return res.json();
    },

    toggleLike: async (userId: string, poemId: string): Promise<string[]> => {
        const res = await fetch(`${API_BASE}/user/${userId}/likes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ poemId })
        });
        if (!res.ok) throw new Error('Failed to toggle like');
        return res.json();
    }
};
