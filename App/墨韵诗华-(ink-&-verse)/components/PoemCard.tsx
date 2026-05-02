
import React from 'react';
import { Poem } from '../types';

interface PoemCardProps {
  poem: Poem;
  onClick: (poem: Poem) => void;
}

const PoemCard: React.FC<PoemCardProps> = ({ poem, onClick }) => {
  return (
    <div 
      onClick={() => onClick(poem)}
      className="bg-white p-6 rounded-xl shadow-sm border border-stone-100 mb-4 active:scale-[0.98] transition-transform cursor-pointer"
    >
      <div className="flex justify-between items-start mb-3">
        <h3 className="text-xl font-bold text-stone-800">{poem.title}</h3>
        <span className="text-xs px-2 py-1 bg-stone-100 text-stone-500 rounded">{poem.dynasty}</span>
      </div>
      <p className="text-sm text-stone-500 mb-4">{poem.author}</p>
      <div className="space-y-1">
        {poem.content.slice(0, 2).map((line, idx) => (
          <p key={idx} className="text-stone-700 font-medium">
            {line}
          </p>
        ))}
        {poem.content.length > 2 && <p className="text-stone-400 text-sm">...</p>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {poem.tags.map(tag => (
          <span key={tag} className="text-[10px] text-orange-700 bg-orange-50 px-2 py-0.5 rounded-full border border-orange-100">
            {tag}
          </span>
        ))}
      </div>
    </div>
  );
};

export default PoemCard;
