
import React, { useState, useEffect, useRef } from 'react';
import { 
  Home as HomeIcon, 
  Library, 
  Sparkles, 
  Palette, 
  User, 
  Search,
  Send,
  Loader2,
  Bookmark
} from 'lucide-react';
import { AppTab, Poem, Message } from './types';
import { INITIAL_POEMS, DYNASTIES } from './constants';
import PoemCard from './components/PoemCard';
import PoemDetail from './components/PoemDetail';
import { chatWithScholarStream, generatePoemArt, searchPoemsAI } from './services/gemini';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.HOME);
  const [selectedPoem, setSelectedPoem] = useState<Poem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [poems, setPoems] = useState<Poem[]>(INITIAL_POEMS);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedDynasty, setSelectedDynasty] = useState<string | null>(null);

  // Scholar Chat State
  const [chatMessages, setChatMessages] = useState<Message[]>([
    { role: 'model', text: '老朽在此候教多时，不知少侠对哪篇千古名句感兴趣？' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Art State
  const [artVerse, setArtVerse] = useState('');
  const [generatedArt, setGeneratedArt] = useState<string | null>(null);
  const [isGeneratingArt, setIsGeneratingArt] = useState(false);

  // Favorites
  const [favorites, setFavorites] = useState<string[]>([]);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages]);

  const handleSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const results = await searchPoemsAI(searchQuery);
      if (results.length > 0) {
        // Filter out duplicates
        setPoems(prev => {
          const combined = [...results, ...prev];
          const unique = Array.from(new Set(combined.map(p => p.title)))
            .map(title => combined.find(p => p.title === title)!);
          return unique;
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSendChat = async () => {
    if (!chatInput.trim() || isChatting) return;
    const userMsg = chatInput;
    setChatMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setChatInput('');
    setIsChatting(true);

    // Initial placeholder for streaming
    setChatMessages(prev => [...prev, { role: 'model', text: '' }]);
    
    try {
      let fullText = '';
      const stream = chatWithScholarStream(userMsg);
      for await (const chunk of stream) {
        fullText += chunk;
        setChatMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: 'model', text: fullText };
          return updated;
        });
      }
    } catch (e) {
      setChatMessages(prev => [...prev.slice(0, -1), { role: 'model', text: "山路难行，消息断了。老朽先行告退。" }]);
    } finally {
      setIsChatting(false);
    }
  };

  const handleGenerateArt = async () => {
    if (!artVerse.trim() || isGeneratingArt) return;
    setIsGeneratingArt(true);
    try {
      const img = await generatePoemArt(artVerse);
      setGeneratedArt(img);
    } catch (e) {
      alert("笔墨未干，绘制失败。");
    } finally {
      setIsGeneratingArt(false);
    }
  };

  const filteredPoems = selectedDynasty 
    ? poems.filter(p => p.dynasty.includes(selectedDynasty)) 
    : poems;

  const renderContent = () => {
    switch (activeTab) {
      case AppTab.HOME:
        return (
          <div className="animate-in fade-in duration-500">
            <header className="mb-8 flex justify-between items-end">
              <div>
                <h1 className="text-3xl font-calligraphy text-stone-800 mb-2">墨韵诗华</h1>
                <p className="text-stone-400 text-xs">辛丑年 仲秋 · 宜登高</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center text-orange-600">
                  <Bookmark size={16} />
                </span>
              </div>
            </header>
            
            <div className="relative group mb-8 overflow-hidden rounded-2xl shadow-xl shadow-stone-200">
              <div className="absolute inset-0 bg-gradient-to-t from-stone-900/80 to-transparent"></div>
              <img 
                src="https://images.unsplash.com/photo-1542152393-27173b246a47?auto=format&fit=crop&q=80&w=800" 
                alt="Feature" 
                className="w-full h-56 object-cover"
              />
              <div className="absolute inset-0 p-6 flex flex-col justify-end">
                <p className="text-white font-calligraphy text-2xl mb-2 tracking-widest">长风破浪会有时</p>
                <p className="text-stone-200 text-xs font-serif">直挂云帆济沧海 —— 李白</p>
              </div>
            </div>

            <section className="mb-8">
              <div className="flex justify-between items-center mb-4">
                <h2 className="font-bold text-stone-800 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-orange-400 rounded-full"></span>
                  热门鉴赏
                </h2>
                <button onClick={() => setActiveTab(AppTab.LIBRARY)} className="text-orange-500 text-xs font-medium">查看全部</button>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {INITIAL_POEMS.map(poem => (
                  <PoemCard key={poem.id} poem={poem} onClick={setSelectedPoem} />
                ))}
              </div>
            </section>
          </div>
        );

      case AppTab.LIBRARY:
        return (
          <div className="animate-in slide-in-from-right-4 duration-300">
            <h2 className="text-xl font-bold text-stone-800 mb-4">诗词宝库</h2>
            <form onSubmit={handleSearch} className="mb-6 relative">
              <input 
                type="text" 
                placeholder="搜索诗词、诗人、意象..."
                className="w-full pl-10 pr-4 py-3.5 bg-white border border-stone-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-200 shadow-sm transition-all text-sm"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
              <Search className="absolute left-3.5 top-4 text-stone-400" size={18} />
              {isSearching && <Loader2 className="absolute right-3.5 top-4 animate-spin text-orange-400" size={18} />}
            </form>

            <div className="flex gap-2 overflow-x-auto pb-4 mb-6 scrollbar-hide">
              <button 
                onClick={() => setSelectedDynasty(null)}
                className={`whitespace-nowrap px-5 py-2 rounded-full text-xs font-medium transition-colors ${!selectedDynasty ? 'bg-orange-500 text-white shadow-md' : 'bg-white border border-stone-200 text-stone-600'}`}
              >
                全部
              </button>
              {DYNASTIES.map(dyn => (
                <button 
                  key={dyn} 
                  onClick={() => setSelectedDynasty(dyn)}
                  className={`whitespace-nowrap px-5 py-2 rounded-full text-xs font-medium transition-colors ${selectedDynasty === dyn ? 'bg-orange-500 text-white shadow-md' : 'bg-white border border-stone-200 text-stone-600 active:bg-stone-50'}`}
                >
                  {dyn}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4">
              {filteredPoems.length > 0 ? (
                filteredPoems.map(poem => (
                  <PoemCard key={poem.id} poem={poem} onClick={setSelectedPoem} />
                ))
              ) : (
                <div className="text-center py-20 text-stone-400">
                  <p className="text-sm">笔下空空，未觅得相关诗词</p>
                </div>
              )}
            </div>
          </div>
        );

      case AppTab.AI_SCHOLAR:
        return (
          <div className="flex flex-col h-[calc(100vh-140px)]">
            <div className="bg-gradient-to-r from-orange-50 to-white p-4 rounded-2xl mb-4 flex items-center gap-4 border border-orange-100 shadow-sm">
              <div className="relative">
                <div className="w-14 h-14 bg-white rounded-full flex items-center justify-center border-2 border-orange-300 shadow-inner overflow-hidden">
                   <img src="https://api.dicebear.com/7.x/bottts/svg?seed=scholar" alt="Scholar" className="w-10 h-10" />
                </div>
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
              </div>
              <div>
                <p className="font-bold text-stone-800">墨韵居士</p>
                <p className="text-[10px] text-stone-500 bg-orange-100 px-2 py-0.5 rounded-full inline-block mt-1">琴棋书画 · 诗词歌赋</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-6 mb-4 px-2 custom-scrollbar">
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-300`}>
                  <div className={`max-w-[85%] p-4 rounded-2xl text-[13px] leading-relaxed shadow-sm ${
                    msg.role === 'user' 
                      ? 'bg-orange-500 text-white rounded-br-none' 
                      : 'bg-white border border-stone-100 text-stone-700 rounded-bl-none'
                  }`}>
                    {msg.text || (msg.role === 'model' && i === chatMessages.length - 1 && isChatting ? '...' : '')}
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <div className="bg-white p-2 rounded-full border border-stone-200 shadow-lg flex gap-2">
              <input 
                type="text" 
                placeholder="在此向居士讨教..."
                className="flex-1 bg-transparent px-4 py-2 text-sm focus:outline-none"
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSendChat()}
              />
              <button 
                onClick={handleSendChat}
                disabled={isChatting || !chatInput.trim()}
                className={`p-3 rounded-full transition-all ${isChatting || !chatInput.trim() ? 'bg-stone-100 text-stone-300' : 'bg-orange-500 text-white active:scale-90'}`}
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        );

      case AppTab.ZEN_ART:
        return (
          <div className="animate-in zoom-in-95 duration-300">
            <header className="mb-6">
              <h2 className="text-2xl font-calligraphy text-stone-800">诗中画</h2>
              <p className="text-stone-400 text-xs mt-1">墨染宣纸，勾勒诗词中的绝美意境</p>
            </header>
            
            <div className="bg-white p-6 rounded-3xl shadow-xl shadow-stone-200/50 border border-stone-100 mb-8">
              <textarea 
                className="w-full bg-stone-50 border-stone-100 rounded-2xl p-5 text-sm focus:ring-2 focus:ring-orange-200 mb-5 h-32 resize-none transition-all"
                placeholder="例如：大漠孤烟直，长河落日圆。"
                value={artVerse}
                onChange={e => setArtVerse(e.target.value)}
              />
              <button 
                onClick={handleGenerateArt}
                disabled={isGeneratingArt || !artVerse.trim()}
                className="w-full bg-stone-800 text-white py-4 rounded-2xl flex items-center justify-center gap-3 active:scale-[0.98] disabled:opacity-50 transition-all font-medium"
              >
                {isGeneratingArt ? <Loader2 className="animate-spin" size={20} /> : <Palette size={20} />}
                {isGeneratingArt ? "正在丹青妙绘..." : "生成泼墨意境"}
              </button>
            </div>

            {generatedArt && (
              <div className="bg-white p-3 rounded-3xl shadow-2xl animate-in fade-in zoom-in-90 duration-1000 border border-stone-100">
                <div className="relative overflow-hidden rounded-2xl border border-stone-100">
                   <img src={generatedArt} alt="AI Art" className="w-full" />
                   <div className="absolute inset-x-0 bottom-0 bg-white/60 backdrop-blur-md p-6 text-center">
                     <p className="font-calligraphy text-xl text-stone-900 tracking-widest">{artVerse}</p>
                   </div>
                </div>
                <div className="p-4 flex justify-center gap-4">
                  <button className="text-xs text-stone-500 px-4 py-2 rounded-full border border-stone-100 hover:bg-stone-50 transition-colors">分享墨宝</button>
                  <button className="text-xs text-stone-500 px-4 py-2 rounded-full border border-stone-100 hover:bg-stone-50 transition-colors">保存到相册</button>
                </div>
              </div>
            )}
          </div>
        );

      default:
        return (
          <div className="flex flex-col items-center justify-center py-24 px-8 text-center animate-in fade-in duration-500">
            <div className="w-24 h-24 bg-stone-100 rounded-full flex items-center justify-center mb-6 shadow-inner">
              <User size={40} className="text-stone-300" />
            </div>
            <h3 className="text-lg font-bold text-stone-800 mb-2">欢迎来到墨韵阁</h3>
            <p className="text-stone-400 text-xs mb-8 leading-relaxed">
              登录后即可收藏心仪诗篇，并记录您的鉴赏心得与生成的丹青。
            </p>
            <button className="w-full py-3.5 bg-stone-800 text-white rounded-2xl text-sm font-medium shadow-lg active:scale-[0.98] transition-all">
              手机快捷登录
            </button>
            <div className="mt-8 pt-8 border-t border-stone-100 w-full flex justify-around">
              <div className="text-center">
                <p className="text-xl font-bold text-stone-800">0</p>
                <p className="text-[10px] text-stone-400">收藏</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-stone-800">0</p>
                <p className="text-[10px] text-stone-400">足迹</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-stone-800">0</p>
                <p className="text-[10px] text-stone-400">墨宝</p>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="min-h-screen pb-24 max-w-md mx-auto bg-[#fdfaf5] relative shadow-2xl selection:bg-orange-100">
      <main className="p-4 pt-6">
        {renderContent()}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white/95 backdrop-blur-xl border-t border-stone-100 safe-bottom z-40 rounded-t-3xl shadow-[0_-8px_30px_rgb(0,0,0,0.04)]">
        <div className="flex justify-around items-center h-20 px-2">
          <button 
            onClick={() => setActiveTab(AppTab.HOME)}
            className={`flex flex-col items-center gap-1.5 transition-all duration-300 ${activeTab === AppTab.HOME ? 'text-orange-600 scale-110' : 'text-stone-400 opacity-60'}`}
          >
            <HomeIcon size={20} className={activeTab === AppTab.HOME ? 'fill-orange-50' : ''} />
            <span className="text-[10px] font-medium">首页</span>
          </button>
          <button 
            onClick={() => setActiveTab(AppTab.LIBRARY)}
            className={`flex flex-col items-center gap-1.5 transition-all duration-300 ${activeTab === AppTab.LIBRARY ? 'text-orange-600 scale-110' : 'text-stone-400 opacity-60'}`}
          >
            <Library size={20} />
            <span className="text-[10px] font-medium">诗库</span>
          </button>
          <button 
            onClick={() => setActiveTab(AppTab.AI_SCHOLAR)}
            className="flex flex-col items-center group"
          >
            <div className={`p-4 rounded-full -mt-10 shadow-xl transition-all duration-500 border-4 border-[#fdfaf5] ${activeTab === AppTab.AI_SCHOLAR ? 'bg-orange-600 shadow-orange-200' : 'bg-stone-800 shadow-stone-200'}`}>
              <Sparkles size={24} className="text-white" />
            </div>
            <span className={`text-[10px] mt-1.5 font-bold transition-colors ${activeTab === AppTab.AI_SCHOLAR ? 'text-orange-600' : 'text-stone-400 opacity-60'}`}>问墨</span>
          </button>
          <button 
            onClick={() => setActiveTab(AppTab.ZEN_ART)}
            className={`flex flex-col items-center gap-1.5 transition-all duration-300 ${activeTab === AppTab.ZEN_ART ? 'text-orange-600 scale-110' : 'text-stone-400 opacity-60'}`}
          >
            <Palette size={20} />
            <span className="text-[10px] font-medium">意境</span>
          </button>
          <button 
            onClick={() => setActiveTab(AppTab.PROFILE)}
            className={`flex flex-col items-center gap-1.5 transition-all duration-300 ${activeTab === AppTab.PROFILE ? 'text-orange-600 scale-110' : 'text-stone-400 opacity-60'}`}
          >
            <User size={20} />
            <span className="text-[10px] font-medium">我的</span>
          </button>
        </div>
      </nav>

      {/* Detail Overlay */}
      {selectedPoem && (
        <PoemDetail poem={selectedPoem} onBack={() => setSelectedPoem(null)} />
      )}

      <style>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e5e7eb;
          border-radius: 10px;
        }
        @keyframes slide-up {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default App;
