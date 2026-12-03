import React, { useMemo, useState } from 'react';
import { MessageSquare, Search } from 'lucide-react';
import type { CollegeConfig, FaqCategory, FaqItem } from '../types.ts';

interface FaqDirectoryViewProps {
  config: CollegeConfig;
  faqs: FaqItem[];
  categories: FaqCategory[];
  onAskInChat: (question: string) => void;
}

export const FaqDirectoryView: React.FC<FaqDirectoryViewProps> = ({
  config,
  faqs,
  categories,
  onAskInChat,
}) => {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<'All' | FaqCategory>('All');

  const filteredFaqs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faqs.filter((item) => {
      const matchesCat = activeCategory === 'All' || item.category === activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [faqs, search, activeCategory]);

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Verified Knowledge Base &amp; VTU FAQ Directory
            </h1>
            <p className="text-sm text-slate-600">
              Browse all <span className="font-semibold tabular-nums">{faqs.length}</span> indexed questions for {config.collegeName}. {config.vtuCircularNote}
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search VTU attendance, CIE, fees..."
              aria-label="Search FAQs"
              className="w-full min-h-[42px] pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:bg-white focus:border-blue-800"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setActiveCategory('All')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeCategory === 'All'
                ? 'bg-blue-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Categories ({faqs.length})
          </button>
          {categories.map((cat) => {
            const count = faqs.filter((f) => f.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeCategory === cat
                    ? 'bg-blue-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </section>

      {filteredFaqs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <p className="text-base font-medium text-slate-900">No matching FAQs found</p>
          <p className="text-sm text-slate-500">
            Try clearing your search filter or ask the chatbot directly with your own wording.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setActiveCategory('All');
            }}
            className="px-4 py-2 text-sm font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredFaqs.map((faq) => (
            <article
              key={faq.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-medium text-blue-900">{faq.category}</span>
                  <span className="font-mono tabular-nums">#{faq.id}</span>
                </div>
                <h2 className="font-display text-base font-semibold text-slate-900 leading-snug">
                  {faq.question}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-400 truncate">
                  Keywords: {faq.keywords}
                </span>
                <button
                  type="button"
                  onClick={() => onAskInChat(faq.question)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-900 hover:text-blue-700 whitespace-nowrap shrink-0"
                >
                  <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Test in Chat</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
