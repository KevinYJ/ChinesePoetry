
import React, { useState, useRef } from 'react';
import { Poem } from '../types';
import { analyzePoem, generatePoemSpeech } from '../services/gemini';
import { decode, decodeAudioData } from '../utils/audio';
import { ChevronLeft, Share2, BookOpen, Loader2, Volume2, VolumeX } from 'lucide-react';

interface PoemDetailProps {
  poem: Poem;
  onBack: () => void;
}

const PoemDetail: React.FC<PoemDetailProps> = ({ poem, onBack }) => {
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const fetchAnalysis = async () => {
    setLoading(true);
    try {
      const res = await analyzePoem(poem);
      setAnalysis(res);
    } catch (e) {
      setAnalysis("分析请求失败。");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSpeech = async () => {
    if (isPlaying) {
      sourceRef.current?.stop();
      setIsPlaying(false);
      return;
    }

    setIsPlaying(true);
    const textToRead = `${poem.title}。${poem.author}。${poem.content.join('。')}`;
    const base64Audio = await generatePoemSpeech(textToRead);

    if (!base64Audio) {
      setIsPlaying(false);
      return;
    }

    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      
      const ctx = audioContextRef.current;
      const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
      
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(ctx.destination);
      source.onended = () => setIsPlaying(false);
      
      sourceRef.current = source;
      source.start();
    } catch (err) {
      console.error("Audio playback failed", err);
      setIsPlaying(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-[#fdfaf5] z-50 flex flex-col overflow-y-auto animate-in slide-in-from-bottom-full duration-300">
      {/* Header */}
      <div className="sticky top-0 bg-[#fdfaf5]/90 backdrop-blur-sm p-4 flex justify-between items-center border-b border-stone-100 z-10">
        <button onClick={onBack} className="p-2 -ml-2 text-stone-600 active:scale-90 transition-transform">
          <ChevronLeft size={24} />
        </button>
        <div className="text-center flex-1">
          <h1 className="text-lg font-bold truncate px-4">{poem.title}</h1>
        </div>
        <button className="p-2 -mr-2 text-stone-600 active:scale-90 transition-transform">
          <Share2 size={20} />
        </button>
      </div>

      <div className="p-6 max-w-2xl mx-auto w-full">
        {/* Author Section */}
        <div className="text-center mb-8">
          <p className="text-stone-400 mb-1">〔{poem.dynasty}〕· {poem.author}</p>
          <button 
            onClick={handleToggleSpeech}
            className={`mt-2 p-2 rounded-full transition-colors ${isPlaying ? 'bg-orange-500 text-white' : 'bg-stone-100 text-stone-500'}`}
          >
            {isPlaying ? <VolumeX size={20} /> : <Volume2 size={20} />}
          </button>
        </div>

        {/* Content Section */}
        <div className="space-y-6 text-center mb-12">
          {poem.content.map((line, idx) => (
            <p key={idx} className="text-2xl font-serif leading-relaxed text-stone-800 tracking-widest font-medium">
              {line}
            </p>
          ))}
        </div>

        {/* Basic Info */}
        <div className="space-y-8">
          <section>
            <h2 className="text-lg font-bold text-stone-800 border-l-4 border-orange-400 pl-3 mb-3">译文</h2>
            <div className="text-stone-600 leading-relaxed text-sm bg-stone-50 p-5 rounded-xl border border-stone-100 italic">
              {poem.translation || "暂无译文，AI 正在整理中..."}
            </div>
          </section>

          {/* AI Analysis */}
          <section className="pb-20">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-stone-800 border-l-4 border-orange-400 pl-3">AI 居士深度解析</h2>
              {!analysis && !loading && (
                <button 
                  onClick={fetchAnalysis}
                  className="text-xs flex items-center gap-1 text-orange-600 bg-orange-50 px-4 py-2 rounded-full border border-orange-200 active:bg-orange-100 transition-colors shadow-sm"
                >
                  <BookOpen size={14} /> 开启慧眼
                </button>
              )}
            </div>
            
            {loading ? (
              <div className="flex flex-col items-center py-12 bg-white rounded-xl border border-dashed border-stone-200">
                <Loader2 className="animate-spin mb-3 text-orange-400" />
                <p className="text-stone-400 text-xs tracking-widest">正在神游物外，参悟诗情...</p>
              </div>
            ) : analysis ? (
              <div className="prose prose-stone prose-sm max-w-none text-stone-600 leading-loose whitespace-pre-wrap bg-white p-6 rounded-xl border border-stone-100 shadow-sm">
                {analysis}
              </div>
            ) : (
              <p className="text-center py-10 text-stone-300 text-xs">点击上方按钮，由 AI 为您解构诗意</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default PoemDetail;
