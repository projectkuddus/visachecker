
import React from 'react';
import { PageType, Language } from '../types';
import { translations } from '../translations';

interface AboutPageProps {
  onNavigate: (page: PageType) => void;
  language: Language;
}

const AboutPage: React.FC<AboutPageProps> = ({ onNavigate, language }) => {
  const t = translations[language].about;

  return (
    <div className="pt-32 pb-20 px-6 max-w-4xl mx-auto">
      <div className="animate-fade-in-up">
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-8">{t.title} <span className="text-blue-600">{t.titleHighlight}</span></h1>
        
        <div className="prose prose-lg text-gray-600 mb-12 font-bengali">
          <p className="mb-6">{t.p1}</p>
          <p className="mb-6">{t.p2}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 mb-16">
          <div className="bg-blue-50 p-8 rounded-2xl border border-blue-100">
            <h3 className="text-xl font-bold text-blue-900 mb-3">{t.missionTitle}</h3>
            <p className="text-blue-700 font-bengali">{t.missionDesc}</p>
          </div>
          <div className="bg-gray-50 p-8 rounded-2xl border border-gray-200">
            <h3 className="text-xl font-bold text-gray-900 mb-3">{t.visionTitle}</h3>
            <p className="text-gray-700 font-bengali">{t.visionDesc}</p>
          </div>
        </div>

        <div className="border-t border-gray-200 pt-12 mb-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">{t.team}</h2>
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center text-2xl">👨‍💻</div>
            <div>
              <h3 className="font-bold text-lg text-gray-900">{t.engTeam}</h3>
              <p className="text-gray-500 font-bengali">{t.builtWith}</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-900 rounded-3xl p-10 text-center text-white">
          <h2 className="text-3xl font-bold mb-4">{t.ctaTitle}</h2>
          <p className="text-gray-400 mb-8 max-w-lg mx-auto font-bengali">{t.ctaDesc}</p>
          <button 
            onClick={() => onNavigate('app')}
            className="px-8 py-4 bg-white text-gray-900 rounded-xl font-bold text-lg hover:bg-gray-100 transition-colors shadow-lg"
          >
            {t.ctaButton}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AboutPage;
