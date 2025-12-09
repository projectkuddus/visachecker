
import React, { useEffect, useState } from 'react';
import { PageType, NewsItem, Language } from '../types';
import { getLatestVisaNews } from '../services/geminiService';
import { translations } from '../translations';

interface LandingPageProps {
  onStart: () => void;
  onNavigate: (page: PageType) => void;
  language: Language;
}

const LandingPage: React.FC<LandingPageProps> = ({ onStart, onNavigate, language }) => {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loadingNews, setLoadingNews] = useState(true);
  const t = translations[language];

  useEffect(() => {
    const fetchNews = async () => {
      setLoadingNews(true);
      const items = await getLatestVisaNews(language);
      setNews(items);
      setLoadingNews(false);
    };
    fetchNews();
  }, [language]);

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden bg-white">
        {/* Background Gradients (Simpler) */}
        <div className="absolute top-0 left-0 w-full h-full -z-10">
          <div className="absolute top-0 right-0 w-1/3 h-1/3 bg-blue-50 rounded-full blur-3xl opacity-60"></div>
          <div className="absolute bottom-0 left-0 w-1/3 h-1/3 bg-gray-50 rounded-full blur-3xl opacity-60"></div>
        </div>

        <div className="max-w-7xl mx-auto px-6 text-center">
          <div className="inline-flex items-center px-4 py-2 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-sm font-semibold mb-8 animate-fade-in-up">
            <span className="flex h-2 w-2 relative mr-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
            </span>
            {t.hero.tag}
          </div>
          
          <h1 className="text-6xl md:text-7xl lg:text-8xl font-bold tracking-tight text-gray-900 mb-8 leading-tight animate-fade-in-up whitespace-pre-line" style={{ animationDelay: '0.1s' }}>
            {t.hero.title}
          </h1>
          
          <p className="text-xl md:text-2xl text-gray-500 mb-12 max-w-2xl mx-auto leading-relaxed animate-fade-in-up font-bengali" style={{ animationDelay: '0.2s' }}>
            {t.hero.subtitle}
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
            <button 
              onClick={onStart}
              className="w-full sm:w-auto px-8 py-4 bg-gray-900 hover:bg-gray-800 text-white font-bold text-lg rounded-2xl shadow-xl shadow-gray-200 transition-all transform hover:-translate-y-1"
            >
              {t.hero.cta}
            </button>
            <button 
              onClick={() => onNavigate('about')}
              className="w-full sm:w-auto px-8 py-4 bg-white hover:bg-gray-50 text-gray-900 border border-gray-200 font-bold text-lg rounded-2xl shadow-sm transition-all"
            >
              {t.hero.learn}
            </button>
          </div>
        </div>
      </section>

      {/* News & Updates Section */}
      <section className="py-16 bg-gray-50 border-y border-gray-200">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
              </span>
              {t.news.title}
            </h2>
            <span className="text-sm text-gray-500 hidden md:block">{t.news.subtitle}</span>
          </div>

          {loadingNews ? (
             <div className="grid md:grid-cols-4 gap-6 animate-pulse">
                {[1, 2, 3, 4].map(i => (
                  <div key={i} className="bg-white p-6 rounded-2xl border border-gray-100 h-48 flex flex-col justify-between">
                     <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
                     <div className="space-y-2">
                       <div className="h-3 bg-gray-200 rounded"></div>
                       <div className="h-3 bg-gray-200 rounded"></div>
                       <div className="h-3 bg-gray-200 rounded w-5/6"></div>
                     </div>
                     <div className="h-3 bg-gray-200 rounded w-1/4 mt-4"></div>
                  </div>
                ))}
             </div>
          ) : news.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {news.map((item, idx) => (
                <div key={idx} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow flex flex-col h-full animate-fade-in-up" style={{ animationDelay: `${idx * 0.1}s` }}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-md uppercase tracking-wider">{item.source}</span>
                    <span className="text-xs text-gray-400">{item.date}</span>
                  </div>
                  <h3 className="font-bold text-gray-900 mb-3 line-clamp-2">{item.title}</h3>
                  <p className="text-sm text-gray-600 mb-4 line-clamp-3 flex-grow font-bengali">{item.summary}</p>
                </div>
              ))}
            </div>
          ) : (
             <div className="text-center py-10 text-gray-500 font-bengali">
               <p>{t.news.noNews}</p>
             </div>
          )}
        </div>
      </section>

      {/* Feature Section */}
      <section className="py-24 bg-white relative">
        <div className="max-w-7xl mx-auto px-6">
           <div className="grid md:grid-cols-3 gap-12">
              <div className="p-8 rounded-3xl bg-blue-50 border border-blue-100 shadow-sm hover:shadow-md transition-shadow">
                <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center text-2xl mb-6 text-white shadow-lg shadow-blue-200">🛡️</div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">{t.features.fraud.title}</h3>
                <p className="text-gray-600 font-bengali">{t.features.fraud.desc}</p>
              </div>

              <div className="p-8 rounded-3xl bg-gray-50 border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                <div className="w-14 h-14 rounded-2xl bg-gray-700 flex items-center justify-center text-2xl mb-6 text-white shadow-lg shadow-gray-300">⚡</div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">{t.features.instant.title}</h3>
                <p className="text-gray-600 font-bengali">{t.features.instant.desc}</p>
              </div>

              <div className="p-8 rounded-3xl bg-emerald-50 border border-emerald-100 shadow-sm hover:shadow-md transition-shadow">
                <div className="w-14 h-14 rounded-2xl bg-emerald-600 flex items-center justify-center text-2xl mb-6 text-white shadow-lg shadow-emerald-200">💰</div>
                <h3 className="text-2xl font-bold text-gray-900 mb-3">{t.features.save.title}</h3>
                <p className="text-gray-600 font-bengali">{t.features.save.desc}</p>
              </div>
           </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
