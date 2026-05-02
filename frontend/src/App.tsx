import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Dashboard from './components/Dashboard';
import PoemDetail from './components/PoemDetail';
import PoemList from './components/PoemList';
import LoginScreen from './components/LoginScreen';

const AppContent = () => {
    const { poems, currentUser, login, preferences } = useApp();
    const [activePoemId, setActivePoemId] = useState<string | null>(null);
    const [view, setView] = useState<'dashboard' | 'library'>('dashboard');
    const [isAutoPlay, setIsAutoPlay] = useState(false);

    const [activePoem, setActivePoem] = useState<any | null>(null);

    // Fetch active poem data
    React.useEffect(() => {
        if (!activePoemId) {
            setActivePoem(null);
            return;
        }
        import('./api/client').then(({ api }) => {
            api.getPoemsBatch([activePoemId]).then(res => {
                if (res && res.length > 0) setActivePoem(res[0]);
            });
        });
    }, [activePoemId]);

    const handleSelectPoem = (id: string, autoPlay: boolean = false) => {
        setIsAutoPlay(autoPlay);
        setActivePoemId(id);
    };

    const handleNextPoem = () => {
        if (!activePoemId || poems.length === 0) return;

        const currentIdx = poems.findIndex(p => p.id === activePoemId);
        let nextIdx = 0;
        const mode = preferences.audioSettings?.playbackMode || 'sequential';

        if (mode === 'shuffle') {
            nextIdx = Math.floor(Math.random() * poems.length);
            // Avoid immediate repeat if we have more than 1 poem
            if (poems.length > 1 && nextIdx === currentIdx) {
                nextIdx = (nextIdx + 1) % poems.length;
            }
        } else {
            nextIdx = (currentIdx + 1) % poems.length;
        }

        setIsAutoPlay(true); // Always auto-play when moving to next poem
        setActivePoemId(poems[nextIdx].id);
    };

    if (!currentUser) {
        return <LoginScreen onLogin={login} />;
    }

    return (
        <div style={{ minHeight: '100vh', background: '#f8f9fa', color: '#2c3e50', fontFamily: 'Inter, sans-serif' }}>
            {activePoemId && activePoem ? (
                <PoemDetail
                    poem={activePoem}
                    onBack={() => { setActivePoemId(null); setIsAutoPlay(false); }}
                    onNextPoem={handleNextPoem}
                    autoPlay={isAutoPlay}
                />
            ) : view === 'library' ? (
                <PoemList onSelectPoem={(id) => handleSelectPoem(id, false)} onBack={() => setView('dashboard')} />
            ) : (
                <Dashboard
                    onSelectPoem={handleSelectPoem}
                    onOpenLibrary={() => setView('library')}
                />
            )}
        </div>
    );
};

const App = () => {
    return (
        <AppProvider>
            <AppContent />
        </AppProvider>
    );
};

export default App;
