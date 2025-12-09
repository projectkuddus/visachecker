
import React from 'react';
import { EligibilityResult, Language } from '../types';
import { translations } from '../translations';

interface ResultsDisplayProps {
  result: EligibilityResult;
  onReset: () => void;
  language: Language;
}

const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ result, onReset, language }) => {
  const t = translations[language].results;
  const isGreen = result.status === 'GREEN';
  const isYellow = result.status === 'YELLOW';
  const isRed = result.status === 'RED';

  const getThemeColor = () => {
    if (isGreen) return 'from-green-500 to-emerald-600';
    if (isYellow) return 'from-yellow-400 to-orange-500';
    return 'from-red-500 to-rose-600';
  };

  const getBorderColor = () => {
    if (isGreen) return 'border-green-200';
    if (isYellow) return 'border-yellow-200';
    return 'border-red-200';
  };

  return (
    <div className="w-full animate-fade-in-up pb-10">
      {/* Summary Card */}
      <div className={`rounded-3xl overflow-hidden border ${getBorderColor()} shadow-xl bg-white mb-8`}>
        <div className={`p-8 bg-gradient-to-r ${getThemeColor()} text-white flex flex-col md:flex-row items-center justify-between gap-6`}>
           <div>
             <h2 className="text-3xl font-bold tracking-tight mb-2">
               {isGreen ? t.high : isYellow ? t.moderate : t.low}
             </h2>
             <p className="opacity-90 font-medium">{t.confidence}</p>
           </div>
           <div className="relative w-32 h-32 flex items-center justify-center">
              <svg className="absolute w-full h-full transform -rotate-90">
                 <circle cx="64" cy="64" r="56" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-white opacity-20" />
                 <circle cx="64" cy="64" r="56" stroke="currentColor" strokeWidth="8" fill="transparent" strokeDasharray="351.86" strokeDashoffset={351.86 - (351.86 * result.score) / 100} className="text-white transition-all duration-1000 ease-out" />
              </svg>
              <span className="text-4xl font-black">{result.score}%</span>
           </div>
        </div>
        
        <div className="p-8">
           <p className="text-xl font-medium font-bengali text-gray-800 leading-relaxed">
             {result.summary}
           </p>
        </div>
      </div>

      {/* Detailed Analysis Title */}
      <div className="flex items-center gap-4 mb-6">
        <div className="h-px bg-gray-200 flex-grow"></div>
        <h3 className="text-gray-500 font-bold uppercase tracking-widest text-sm">{t.analysisTitle}</h3>
        <div className="h-px bg-gray-200 flex-grow"></div>
      </div>

      {/* Analysis Cards */}
      <div className="grid gap-6 mb-10">
        {result.detailed_analysis.map((item, idx) => (
          <div key={idx} className={`rounded-2xl border-2 overflow-hidden shadow-sm transition-all hover:shadow-md bg-white 
             ${item.status === 'pass' ? 'border-green-100' : item.status === 'warning' ? 'border-yellow-100' : 'border-red-100'}
          `}>
            {/* Card Header */}
            <div className={`px-6 py-4 flex items-center justify-between 
              ${item.status === 'pass' ? 'bg-green-50' : item.status === 'warning' ? 'bg-yellow-50' : 'bg-red-50'}
            `}>
              <h4 className="font-bold text-gray-900 font-bengali text-lg">{item.category}</h4>
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1
                ${item.status === 'pass' ? 'bg-green-200 text-green-800' : item.status === 'warning' ? 'bg-yellow-200 text-yellow-800' : 'bg-red-200 text-red-800'}
              `}>
                {item.status === 'pass' && <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>}
                {item.status === 'warning' && <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>}
                {item.status === 'fail' && <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>}
                
                {item.status === 'pass' ? t.passed : item.status === 'warning' ? t.warning : t.failed}
              </span>
            </div>

            {/* Gap Analysis */}
            <div className="p-6 grid md:grid-cols-2 gap-8 border-b border-gray-100">
               {/* What User Provided */}
               <div className="relative">
                  <div className="absolute -left-3 top-1 w-1 h-full bg-gray-100 rounded-full"></div>
                  <h5 className="text-xs font-bold text-gray-500 uppercase mb-2 pl-3">{t.yourData}</h5>
                  <p className="text-gray-900 font-bengali pl-3 leading-relaxed">
                    {item.observation}
                  </p>
               </div>

               {/* Official Requirement */}
               <div className="relative">
                  <div className="absolute -left-3 top-1 w-1 h-full bg-blue-100 rounded-full"></div>
                  <h5 className="text-xs font-bold text-blue-500 uppercase mb-2 pl-3">{t.officialRule}</h5>
                  <p className="text-gray-900 font-bengali pl-3 leading-relaxed">
                    {item.requirement}
                  </p>
               </div>
            </div>

            {/* Action Plan (Only if not pass) */}
            {item.status !== 'pass' && (
              <div className="px-6 py-4 bg-gray-50">
                 <h5 className="text-xs font-bold text-gray-500 uppercase mb-2 flex items-center gap-2">
                   <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                   {t.actionRequired}
                 </h5>
                 <p className="text-gray-800 font-bengali font-medium">
                   {item.advice}
                 </p>
              </div>
            )}
          </div>
        ))}
      </div>

      <button
        onClick={onReset}
        className="w-full py-5 bg-gray-900 hover:bg-gray-800 text-white font-bold text-lg transition-all uppercase tracking-widest rounded-2xl shadow-lg hover:shadow-xl"
      >
        {translations[language].tool.startNew}
      </button>
    </div>
  );
};

export default ResultsDisplay;
