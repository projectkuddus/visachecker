
import React, { useState } from 'react';
import { PageType, Language } from '../types';
import { translations } from '../translations';

interface NavbarProps {
  currentPage: PageType;
  onNavigate: (page: PageType) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
}

const Navbar: React.FC<NavbarProps> = ({ currentPage, onNavigate, language, onLanguageChange }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const t = translations[language].nav;

  const navItems: { label: string; value: PageType }[] = [
    { label: t.home, value: 'landing' },
    { label: t.check, value: 'app' },
    { label: t.pricing, value: 'pricing' },
    { label: t.about, value: 'about' },
    { label: t.contact, value: 'contact' },
  ];

  return (
    <nav className="fixed w-full z-50 glass-nav transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo */}
          <div 
            className="flex-shrink-0 flex items-center gap-2 cursor-pointer"
            onClick={() => onNavigate('landing')}
          >
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg text-white">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
            </div>
            <span className="font-extrabold text-2xl text-gray-900">
              VisaCheck<span className="text-blue-600">.ai</span>
            </span>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-8">
            {navItems.map((item) => (
              <button
                key={item.value}
                onClick={() => onNavigate(item.value)}
                className={`text-sm font-semibold transition-colors duration-200 ${
                  currentPage === item.value 
                    ? 'text-blue-600' 
                    : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {item.label}
              </button>
            ))}
            
            {/* Language Switcher */}
            <div className="flex items-center bg-gray-100 rounded-full p-1">
              <button 
                onClick={() => onLanguageChange('en')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${language === 'en' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              >
                EN
              </button>
              <button 
                onClick={() => onLanguageChange('bn')}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${language === 'bn' ? 'bg-white shadow text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
              >
                বাংলা
              </button>
            </div>

            <button 
              onClick={() => onNavigate('app')}
              className="px-6 py-2.5 rounded-full bg-gray-900 text-white font-semibold text-sm shadow-md hover:bg-gray-800 transform hover:-translate-y-0.5 transition-all"
            >
              {t.getStarted}
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center gap-4">
             {/* Mobile Lang Switcher */}
            <div className="flex items-center bg-gray-100 rounded-full p-1">
              <button 
                onClick={() => onLanguageChange('en')}
                className={`px-2 py-1 rounded-full text-[10px] font-bold transition-all ${language === 'en' ? 'bg-white shadow text-gray-900' : 'text-gray-500'}`}
              >
                EN
              </button>
              <button 
                onClick={() => onLanguageChange('bn')}
                className={`px-2 py-1 rounded-full text-[10px] font-bold transition-all ${language === 'bn' ? 'bg-white shadow text-gray-900' : 'text-gray-500'}`}
              >
                বাংলা
              </button>
            </div>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-gray-500 hover:text-gray-900 focus:outline-none"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 absolute w-full shadow-xl">
          <div className="px-4 pt-2 pb-6 space-y-1">
            {navItems.map((item) => (
              <button
                key={item.value}
                onClick={() => {
                  onNavigate(item.value);
                  setMobileMenuOpen(false);
                }}
                className={`block w-full text-left px-3 py-3 rounded-md text-base font-medium ${
                  currentPage === item.value
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
