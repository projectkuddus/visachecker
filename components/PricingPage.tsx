
import React from 'react';
import { PageType, Language } from '../types';
import { translations } from '../translations';

interface PricingPageProps {
  onNavigate: (page: PageType) => void;
  language: Language;
}

const PricingPage: React.FC<PricingPageProps> = ({ onNavigate, language }) => {
  const t = translations[language].pricing;

  const handleSubscribe = () => {
    alert("Payment gateway integration is coming soon! Please use the Free plan for now.");
  };

  return (
    <div className="pt-32 pb-20 px-6 max-w-7xl mx-auto">
      <div className="text-center mb-20 animate-fade-in-up">
        <h2 className="text-sm font-bold text-blue-600 uppercase tracking-widest mb-3">{t.tag}</h2>
        <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">{t.title}</h1>
        <p className="text-xl text-gray-500 max-w-2xl mx-auto font-bengali">
          {t.subtitle}
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        {/* Basic Plan */}
        <div className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm hover:shadow-xl transition-all duration-300 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          <h3 className="text-xl font-bold text-gray-900 mb-2">{t.free.name}</h3>
          <div className="text-gray-500 mb-6 text-sm font-bengali">{t.free.desc}</div>
          <div className="flex items-baseline mb-8">
            <span className="text-4xl font-extrabold text-gray-900">{t.free.price}</span>
          </div>
          <ul className="space-y-4 mb-8">
            {t.free.features.map((feat, i) => (
              <li key={i} className="flex items-center text-gray-600 font-bengali">
                <svg className="w-5 h-5 text-green-500 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                {feat}
              </li>
            ))}
          </ul>
          <button 
            onClick={() => onNavigate('app')}
            className="w-full py-3 rounded-xl border border-gray-200 font-semibold text-gray-900 hover:bg-gray-50 transition-colors"
          >
            {t.free.cta}
          </button>
        </div>

        {/* Pro Plan */}
        <div className="relative bg-gray-900 rounded-3xl p-8 shadow-2xl transform md:-translate-y-4 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
          <div className="absolute top-0 right-0 -mt-4 -mr-4 bg-blue-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg">
            POPULAR
          </div>
          <h3 className="text-xl font-bold text-white mb-2">{t.pro.name}</h3>
          <div className="text-gray-400 mb-6 text-sm font-bengali">{t.pro.desc}</div>
          <div className="flex items-baseline mb-8">
            <span className="text-4xl font-extrabold text-white">{t.pro.price}</span>
            <span className="text-gray-400 ml-2">{t.pro.unit}</span>
          </div>
          <ul className="space-y-4 mb-8">
            {t.pro.features.map((feat, i) => (
              <li key={i} className="flex items-center text-gray-300 font-bengali">
                <svg className="w-5 h-5 text-blue-400 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                {feat}
              </li>
            ))}
          </ul>
          <button 
            onClick={handleSubscribe}
            className="w-full py-3 rounded-xl bg-white text-gray-900 font-bold shadow-lg hover:bg-gray-100 transition-all"
          >
            {t.pro.cta}
          </button>
        </div>

        {/* Agency Plan */}
        <div className="bg-white rounded-3xl p-8 border border-gray-200 shadow-sm hover:shadow-xl transition-all duration-300 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
          <h3 className="text-xl font-bold text-gray-900 mb-2">{t.agency.name}</h3>
          <div className="text-gray-500 mb-6 text-sm font-bengali">{t.agency.desc}</div>
          <div className="flex items-baseline mb-8">
            <span className="text-4xl font-extrabold text-gray-900">{t.agency.price}</span>
            <span className="text-gray-400 ml-2">{t.agency.unit}</span>
          </div>
          <ul className="space-y-4 mb-8">
            {t.agency.features.map((feat, i) => (
              <li key={i} className="flex items-center text-gray-600 font-bengali">
                <svg className="w-5 h-5 text-green-500 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                {feat}
              </li>
            ))}
          </ul>
          <button 
            onClick={() => onNavigate('contact')}
            className="w-full py-3 rounded-xl border border-gray-200 font-semibold text-gray-900 hover:bg-gray-50 transition-colors"
          >
            {t.agency.cta}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PricingPage;
