import { useState } from 'react';
import { BookOpen, Sparkles, Quote, Check, Pencil } from 'lucide-react';
import type { LibraryStats } from '../types';

export type ActiveTab = 'library' | 'quotes' | 'studio';

interface HeaderHeroProps {
  stats: LibraryStats;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  studioName: string;
  onStudioNameChange: (name: string) => void;
}

export function HeaderHero({
  stats,
  activeTab,
  onTabChange,
  studioName,
  onStudioNameChange,
}: HeaderHeroProps) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(studioName);

  const commitName = () => {
    const cleaned = draftName.trim();
    if (cleaned) onStudioNameChange(cleaned);
    else setDraftName(studioName);
    setEditing(false);
  };

  return (
    <header className="border-b border-[#E6DFD3] bg-[#FBF9F5]/85 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top bar */}
        <div className="h-16 flex items-center justify-between gap-4">
          {/* Brand + Red Seal */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-8 h-8 rounded-[4px] border border-[#B5533C] bg-[#B5533C]/8 text-[#B5533C] flex items-center justify-center shrink-0 text-[11px] font-semibold leading-none tracking-tighter select-none"
              title="私人藏书印"
            >
              藏书
            </div>
            <div className="min-w-0">
              {editing ? (
                <div className="flex items-center gap-1.5">
                  <input
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitName();
                      if (e.key === 'Escape') {
                        setDraftName(studioName);
                        setEditing(false);
                      }
                    }}
                    autoFocus
                    className="px-2 py-0.5 text-sm font-semibold bg-white border border-[#B5533C]/50 rounded outline-none w-48"
                  />
                  <button
                    onClick={commitName}
                    className="p-1 rounded bg-[#B5533C] text-white hover:bg-[#9E4530] cursor-pointer"
                    title="保存书房名"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 group">
                  <h1 className="text-base sm:text-lg font-semibold tracking-tight text-[#23201C] truncate">
                    {studioName}
                  </h1>
                  <button
                    onClick={() => {
                      setDraftName(studioName);
                      setEditing(true);
                    }}
                    className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-[#8D8275] hover:text-[#B5533C] cursor-pointer"
                    title="修改书房名称（同步至小红书出图水印）"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <p className="text-[11px] text-[#8D8275] hidden sm:block">
                Personal Reading Archive · {stats.minYear}–{stats.maxYear}
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center gap-1 bg-[#F2ECE1] p-1 rounded-full border border-[#E6DFD3]">
            <button
              onClick={() => onTabChange('library')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                activeTab === 'library'
                  ? 'bg-[#23201C] text-[#FBF9F5] shadow-sm'
                  : 'text-[#6E655A] hover:text-[#23201C]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>书房展厅</span>
            </button>
            <button
              onClick={() => onTabChange('quotes')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                activeTab === 'quotes'
                  ? 'bg-[#23201C] text-[#FBF9F5] shadow-sm'
                  : 'text-[#6E655A] hover:text-[#23201C]'
              }`}
            >
              <Quote className="w-3.5 h-3.5" />
              <span>灵感漫游</span>
            </button>
            <button
              onClick={() => onTabChange('studio')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                activeTab === 'studio'
                  ? 'bg-[#B5533C] text-[#FBF9F5] shadow-sm'
                  : 'text-[#B5533C] hover:bg-[#B5533C]/10'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>小红书出图</span>
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
}
