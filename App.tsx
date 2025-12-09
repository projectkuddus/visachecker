
import React, { useState, useRef } from 'react';
import { VisaType, COUNTRIES, FileWithPreview, EligibilityResult, VisaRequirementsData, PageType, Language } from './types';
import { getVisaRequirements, checkVisaEligibility, checkDocumentExpiry } from './services/geminiService';
import { translations } from './translations';
import ResultsDisplay from './components/ResultsDisplay';
import LandingPage from './components/LandingPage';
import Navbar from './components/Navbar';
import PricingPage from './components/PricingPage';
import AboutPage from './components/AboutPage';
import ContactPage from './components/ContactPage';

const App: React.FC = () => {
  // Language State
  const [language, setLanguage] = useState<Language>('bn'); // Default to Bangla for Bangladeshi audience

  // Navigation State
  const [currentPage, setCurrentPage] = useState<PageType>('landing');

  // Visa App State
  const [selectedCountry, setSelectedCountry] = useState<string>('');
  const [selectedVisaType, setSelectedVisaType] = useState<VisaType | ''>('');
  
  const [requirementsData, setRequirementsData] = useState<VisaRequirementsData | null>(null);
  const [isLoadingRequirements, setIsLoadingRequirements] = useState(false);
  
  // Store an array of files for each document category
  const [uploadedDocuments, setUploadedDocuments] = useState<Record<string, FileWithPreview[]>>({});
  
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<EligibilityResult | null>(null);
  
  // Drag and Drop State
  const [dragActiveDocId, setDragActiveDocId] = useState<string | null>(null);

  const requirementsRef = useRef<HTMLDivElement>(null);

  const t = translations[language].tool;
  const footerT = translations[language].footer;

  // Handlers
  const handleNavigate = (page: PageType) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCountryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedCountry(e.target.value);
    // Reset data when selection changes to ensure "Official Form" is accurate
    setRequirementsData(null);
    setUploadedDocuments({});
    setResult(null);
  };

  const handleVisaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedVisaType(e.target.value as VisaType);
    // Reset data when selection changes
    setRequirementsData(null);
    setUploadedDocuments({});
    setResult(null);
  };

  const saveProgress = () => {
    try {
      const appState = {
        selectedCountry,
        selectedVisaType,
        requirementsData,
        timestamp: new Date().toISOString()
      };
      
      localStorage.setItem('visaCheckProgress', JSON.stringify(appState));
      alert("Progress saved! (Note: Uploaded documents are not saved for security)");
    } catch (e) {
      console.error("Save failed", e);
      alert("Could not save progress. Local storage might be full.");
    }
  };

  const loadProgress = () => {
    try {
      const saved = localStorage.getItem('visaCheckProgress');
      if (saved) {
        const parsed = JSON.parse(saved);
        setSelectedCountry(parsed.selectedCountry);
        setSelectedVisaType(parsed.selectedVisaType);
        setRequirementsData(parsed.requirementsData);
        handleNavigate('app');
      }
    } catch (e) {
      console.error("Load failed", e);
    }
  };

  // Check for saved progress on mount
  const hasSavedProgress = !!localStorage.getItem('visaCheckProgress');

  const handleFetchRequirements = async (forceRefresh = false) => {
    if (!selectedCountry || !selectedVisaType) return;
    
    setIsLoadingRequirements(true);
    if (forceRefresh) setRequirementsData(null); 
    
    // Pass language to service
    const data = await getVisaRequirements(selectedCountry, selectedVisaType, language, forceRefresh);
    setRequirementsData(data);
    setIsLoadingRequirements(false);
    
    setTimeout(() => {
      requirementsRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const updateFileState = (docId: string, fileId: string, updates: Partial<FileWithPreview>) => {
    setUploadedDocuments(prev => {
      const docFiles = prev[docId] || [];
      return {
        ...prev,
        [docId]: docFiles.map(f => f.id === fileId ? { ...f, ...updates } : f)
      };
    });
  };

  const processFile = async (docId: string, file: File) => {
    // Basic validation
    if (!file.type.match('image.*') && file.type !== 'application/pdf') {
      alert("Only images and PDFs are allowed.");
      return;
    }

    const fileId = Math.random().toString(36).substring(2, 9);
    const docTitle = requirementsData?.required_documents.find(d => d.id === docId)?.title || "Document";
    const previewUrl = URL.createObjectURL(file);

    const newFileEntry: FileWithPreview = {
        id: fileId,
        file, 
        previewUrl, 
        isCheckingExpiry: true, 
        expiryWarning: null, 
        uploadProgress: 0,
        expiryCheckComplete: false 
    };
    
    // Add file to the list immediately
    setUploadedDocuments(prev => ({
      ...prev,
      [docId]: [...(prev[docId] || []), newFileEntry]
    }));

    // Simulate upload progress for this specific file
    let currentProgress = 0;
    const progressInterval = setInterval(() => {
      currentProgress += 15; // Speed of simulation
      if (currentProgress > 100) currentProgress = 100;

      updateFileState(docId, fileId, { uploadProgress: currentProgress });

      if (currentProgress === 100) {
         clearInterval(progressInterval);
      }
    }, 100);

    // Background check for expiry/validity
    try {
      const warning = await checkDocumentExpiry(file, docTitle, language);
      updateFileState(docId, fileId, {
        isCheckingExpiry: false, 
        expiryWarning: warning, 
        expiryCheckComplete: true,
        uploadProgress: 100
      });
    } catch (e) {
      updateFileState(docId, fileId, {
        isCheckingExpiry: false, 
        expiryCheckComplete: true,
        uploadProgress: 100 
      });
    }
  };

  const handleFileChange = (docId: string, event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      Array.from(event.target.files).forEach((file: File) => processFile(docId, file));
    }
    // IMPORTANT: Reset the input value so the same file can be selected again if needed
    event.target.value = ''; 
  };

  const handleDragOver = (e: React.DragEvent<HTMLLabelElement>, docId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (dragActiveDocId !== docId) {
      setDragActiveDocId(docId);
    }
  };

  const handleDragLeave = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    
    // Check if we are actually leaving the container (not just entering a child)
    if (e.currentTarget.contains(e.relatedTarget as Node)) {
        return;
    }
    setDragActiveDocId(null);
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>, docId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActiveDocId(null);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      Array.from(e.dataTransfer.files).forEach((file: File) => processFile(docId, file));
    }
  };

  const removeFile = (docId: string, fileId: string) => {
    setUploadedDocuments(prev => {
      const docFiles = prev[docId] || [];
      const updatedFiles = docFiles.filter(f => f.id !== fileId);
      
      const newState = { ...prev };
      if (updatedFiles.length > 0) {
        newState[docId] = updatedFiles;
      } else {
        delete newState[docId];
      }
      return newState;
    });
  };

  const clearDocuments = () => {
    if (Object.keys(uploadedDocuments).length > 0) {
        if (window.confirm("Are you sure you want to remove all uploaded files?")) {
            setUploadedDocuments({});
        }
    }
  };

  const handleCheckEligibility = async () => {
    if (!selectedCountry || !selectedVisaType || !requirementsData) return;

    const allFiles: File[] = [];
    const fileCategories: string[] = [];

    // Iterate through required documents to maintain logical order (e.g. Passport first)
    requirementsData.required_documents.forEach(doc => {
      const uploads = uploadedDocuments[doc.id];
      if (uploads && uploads.length > 0) {
        uploads.forEach(f => {
          allFiles.push(f.file);
          fileCategories.push(doc.title);
        });
      }
    });

    if (allFiles.length === 0) {
      alert("Please upload at least one document.");
      return;
    }

    setIsAnalyzing(true);
    // Pass both files and their corresponding categories to the service
    const res = await checkVisaEligibility(selectedCountry, selectedVisaType, requirementsData.html_content, allFiles, fileCategories, language);
    setResult(res);
    setIsAnalyzing(false);
  };

  const resetAll = () => {
    setSelectedCountry('');
    setSelectedVisaType('');
    setRequirementsData(null);
    setUploadedDocuments({});
    setResult(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const requiredDocCount = requirementsData?.required_documents.filter(d => d.is_mandatory).length || 0;
  // A mandatory doc is satisfied if it has at least one uploaded file
  const satisfiedRequiredDocCount = requirementsData?.required_documents.filter(d => 
    d.is_mandatory && uploadedDocuments[d.id] && uploadedDocuments[d.id].length > 0
  ).length || 0;
  
  const progress = requirementsData && requirementsData.required_documents.length > 0
    ? Math.round((satisfiedRequiredDocCount / requiredDocCount) * 100) 
    : 0;

  // Render Tool Logic (extracted for clarity)
  const renderTool = () => (
    <div className="pt-32 pb-20 px-6 max-w-5xl mx-auto">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">{t.title}</h1>
        <p className="text-gray-500 font-bengali">{t.subtitle}</p>
        
        {requirementsData && (
          <div className="mt-4 flex justify-center">
             <button 
               onClick={saveProgress}
               className="flex items-center text-sm font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 px-4 py-2 rounded-lg transition-colors border border-blue-200"
             >
               <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"></path></svg>
               {t.saveProgress}
             </button>
          </div>
        )}
      </div>

      {!result && (
        <section className="bg-white p-8 rounded-3xl border border-gray-200 shadow-xl mb-12 animate-fade-in-up">
          <h2 className="text-2xl font-bold mb-6 text-gray-900 flex items-center">
            <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm mr-3">1</span>
            {t.step1}
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">{t.selectCountry}</label>
              <div className="relative">
                <select 
                  className="w-full p-4 rounded-xl border border-gray-200 bg-gray-50 hover:bg-white hover:border-blue-500 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all outline-none appearance-none cursor-pointer text-lg text-gray-900 font-bengali"
                  value={selectedCountry}
                  onChange={handleCountryChange}
                >
                  <option value="">{t.chooseCountry}</option>
                  {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">{t.selectVisa}</label>
              <div className="relative">
                <select 
                  className="w-full p-4 rounded-xl border border-gray-200 bg-gray-50 hover:bg-white hover:border-blue-500 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all outline-none appearance-none cursor-pointer text-lg text-gray-900 font-bengali"
                  value={selectedVisaType}
                  onChange={handleVisaChange}
                >
                  <option value="">{t.chooseVisa}</option>
                  {Object.values(VisaType).map(v => <option key={v} value={v}>{v}</option>)}
                </select>
                <div className="absolute inset-y-0 right-0 flex items-center px-4 pointer-events-none">
                  <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
                </div>
              </div>
            </div>
          </div>

          {!requirementsData && (
            <button 
              onClick={() => handleFetchRequirements(false)}
              disabled={!selectedCountry || !selectedVisaType || isLoadingRequirements}
              className={`mt-8 w-full py-4 rounded-xl font-bold text-lg transition-all
                ${(!selectedCountry || !selectedVisaType) ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-gray-900 text-white hover:bg-gray-800 hover:shadow-lg'}
                flex justify-center items-center
              `}
            >
              {isLoadingRequirements ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  {t.fetching}
                </>
              ) : t.fetchButton}
            </button>
          )}
        </section>
      )}

      {requirementsData && !result && (
        <section ref={requirementsRef} className="animate-fade-in mb-12">
           <div className={`rounded-3xl p-8 mb-12 ${requirementsData.required_documents.length === 0 ? 'bg-white' : 'bg-blue-50 border border-blue-100'}`}>
             <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
               <h2 className="text-2xl font-bold text-blue-900 flex items-center">
                 <span className="w-8 h-8 rounded-full bg-white text-blue-600 flex items-center justify-center text-sm mr-3 shadow-sm">2</span>
                 {t.step2}
               </h2>
               
               {/* Live Data Badge with Last Checked & Refresh */}
               <div className="flex items-center gap-2 px-3 py-1.5 bg-white rounded-full border border-blue-100 shadow-sm">
                 <span className="relative flex h-2.5 w-2.5">
                   <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${requirementsData.required_documents.length === 0 ? 'bg-red-400' : 'bg-green-400'}`}></span>
                   <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${requirementsData.required_documents.length === 0 ? 'bg-red-500' : 'bg-green-500'}`}></span>
                 </span>
                 <div className="flex items-center gap-1 border-r border-gray-200 pr-2 mr-2">
                   <span className="text-xs font-semibold text-gray-500">{t.updated}</span>
                   <span className="text-xs font-bold text-gray-700">
                     {requirementsData.lastChecked ? new Date(requirementsData.lastChecked).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'Just now'}
                   </span>
                 </div>
                 <button 
                   onClick={() => handleFetchRequirements(true)}
                   disabled={isLoadingRequirements}
                   title={t.refresh}
                   className={`p-1 rounded-full hover:bg-gray-100 text-blue-600 transition-colors ${isLoadingRequirements ? 'animate-spin' : ''}`}
                 >
                   <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
                 </button>
               </div>
             </div>

             {/* Official Form Link - Prominent Display */}
             {requirementsData.official_form_url && (
                <div className="mb-8 p-5 bg-white rounded-xl border border-blue-200 shadow-sm hover:shadow-md transition-shadow flex flex-col sm:flex-row items-center justify-between gap-4 animate-fade-in-up">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 text-lg">{t.officialForm}</h3>
                      <p className="text-sm text-gray-600">
                        {requirementsData.official_form_name ? `${t.requiredForm} ${requirementsData.official_form_name}` : ''}
                      </p>
                    </div>
                  </div>
                  <a 
                    href={requirementsData.official_form_url} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg transition-colors flex items-center justify-center"
                  >
                    {t.accessForm}
                    <svg className="w-4 h-4 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg>
                  </a>
                </div>
             )}

             <div className="prose prose-blue max-w-none font-bengali text-gray-700">
                <div dangerouslySetInnerHTML={{ __html: requirementsData.html_content }} />
             </div>

             {/* Retry Button if Error occurs */}
             {requirementsData.required_documents.length === 0 && (
                <div className="mt-8 text-center">
                  <button 
                    onClick={() => setRequirementsData(null)} 
                    className="px-8 py-3 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg transition-colors flex items-center justify-center mx-auto"
                  >
                    <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
                    {t.retry}
                  </button>
                </div>
             )}

             {requirementsData.sources && requirementsData.sources.length > 0 && (
               <div className="mt-8 pt-6 border-t border-blue-100">
                 <p className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-2">{t.verifiedSources}</p>
                 <div className="flex flex-wrap gap-2">
                   {requirementsData.sources.map((source, idx) => (
                     <a 
                      key={idx} 
                      href={source.uri} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xs bg-white text-blue-600 px-3 py-1 rounded-full border border-blue-100 hover:border-blue-300 hover:shadow-sm transition-all truncate max-w-[200px] flex items-center"
                     >
                       <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg>
                       {source.title || 'Source Link'}
                     </a>
                   ))}
                 </div>
               </div>
             )}
           </div>

           {requirementsData.required_documents.length > 0 && (
             <div className="bg-white rounded-3xl border border-gray-200 shadow-xl p-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 border-b border-gray-100 pb-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-4 mb-2">
                      <h2 className="text-2xl font-bold text-gray-900 flex items-center">
                        <span className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm mr-3">3</span>
                        {t.step3}
                      </h2>
                      {Object.keys(uploadedDocuments).length > 0 && (
                        <button 
                          onClick={clearDocuments}
                          className="text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1 rounded-full transition-all flex items-center"
                          title="Remove all uploaded files"
                        >
                          <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                          {t.clearAll}
                        </button>
                      )}
                    </div>
                    <p className="text-gray-500 font-bengali ml-11">{t.uploadDesc}</p>
                  </div>
                  <div className="mt-6 md:mt-0 text-right w-full md:w-auto">
                    <div className="text-sm font-bold text-blue-600 mb-2">
                       {satisfiedRequiredDocCount}/{requiredDocCount} Required
                    </div>
                    <div className="w-full md:w-48 bg-gray-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-blue-600 h-2 transition-all duration-500 ease-out" style={{ width: `${progress}%` }}></div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
                  {requirementsData.required_documents.map((doc) => {
                    const files = uploadedDocuments[doc.id] || [];
                    const hasFiles = files.length > 0;
                    const isDragActive = dragActiveDocId === doc.id;
                    const isSatisfied = hasFiles; // Requirement met if at least 1 file
                    
                    return (
                      <div key={doc.id} className={`
                        relative flex flex-col p-6 border-2 rounded-2xl transition-all bg-gray-50
                        ${hasFiles ? 'border-blue-500 bg-blue-50/30' : 'border-dashed border-gray-300 hover:border-blue-300 hover:bg-white'}
                        ${isDragActive ? 'border-blue-600 ring-2 ring-blue-100 bg-blue-50' : ''}
                      `}>
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex-1">
                            <h3 className="font-bold text-lg text-gray-900 flex items-center flex-wrap gap-2">
                              {doc.title}
                              {doc.is_mandatory && <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-md font-semibold">Required</span>}
                              {isSatisfied && (
                                <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-md font-semibold animate-fade-in-up">Added</span>
                              )}
                            </h3>
                            <p className="text-sm text-gray-600 mt-2 font-bengali leading-relaxed">{doc.description}</p>
                          </div>
                        </div>

                        <div className="mt-auto">
                            {/* File Grid */}
                            {hasFiles && (
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 mb-4 animate-fade-in-up">
                                    {files.map((fileEntry, idx) => (
                                        <div key={fileEntry.id} className="relative group rounded-xl overflow-hidden shadow-sm border border-gray-200 bg-white">
                                            <div className="aspect-square w-full bg-gray-100 flex items-center justify-center overflow-hidden relative">
                                                {fileEntry.file.type.startsWith('image/') ? (
                                                    <img 
                                                      src={fileEntry.previewUrl} 
                                                      alt="preview" 
                                                      className={`w-full h-full object-cover transition-all ${fileEntry.uploadProgress && fileEntry.uploadProgress < 100 ? 'blur-sm' : ''}`} 
                                                    />
                                                ) : (
                                                    <div className="flex flex-col items-center justify-center text-gray-400 p-2 w-full h-full">
                                                      <svg className="w-8 h-8 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
                                                      <span className="text-[9px] uppercase font-bold truncate w-full text-center px-1">{fileEntry.file.name.split('.').pop()}</span>
                                                    </div>
                                                )}
                                                
                                                {/* File Number Badge */}
                                                <div className="absolute top-1 left-1 bg-black/50 text-white text-[10px] px-1.5 rounded-full backdrop-blur-sm">
                                                    {idx + 1}
                                                </div>
                                            </div>

                                            {/* Overlays */}
                                            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors"></div>

                                            {/* Remove Button */}
                                            <button 
                                                onClick={() => removeFile(doc.id, fileEntry.id)}
                                                className="absolute top-1 right-1 bg-white hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-full p-1 shadow-sm opacity-0 group-hover:opacity-100 transition-all z-10"
                                                title="Remove file"
                                            >
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                                            </button>

                                            {/* Status Indicators */}
                                            <div className="absolute bottom-0 left-0 w-full p-1.5 bg-white/95 backdrop-blur-sm border-t border-gray-100">
                                                {fileEntry.uploadProgress !== undefined && fileEntry.uploadProgress < 100 ? (
                                                    <div className="w-full bg-gray-200 rounded-full h-1">
                                                        <div className="bg-blue-500 h-1 rounded-full transition-all" style={{ width: `${fileEntry.uploadProgress}%` }}></div>
                                                    </div>
                                                ) : fileEntry.expiryWarning ? (
                                                    <div className="flex items-center gap-1 text-[10px] text-orange-600 font-bold" title={fileEntry.expiryWarning}>
                                                        <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                                                        <span className="truncate">Warning</span>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-1 text-[10px] text-green-600 font-bold">
                                                        <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path></svg>
                                                        <span className="truncate">Valid</span>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Drop Zone / Add Button */}
                            <label 
                                onDragOver={(e) => handleDragOver(e, doc.id)}
                                onDragLeave={handleDragLeave}
                                onDrop={(e) => handleDrop(e, doc.id)}
                                className={`
                                flex items-center justify-center w-full rounded-xl border border-gray-200 bg-white cursor-pointer hover:shadow-md transition-all
                                ${hasFiles ? 'h-12 border-dashed' : 'h-32 flex-col'}
                                ${isDragActive ? 'border-blue-500 bg-blue-50' : ''}
                            `}>
                                <div className={`flex items-center justify-center gap-2 ${hasFiles ? '' : 'flex-col'}`}>
                                    <div className={`rounded-full bg-blue-50 text-blue-500 flex items-center justify-center ${hasFiles ? 'w-6 h-6' : 'w-10 h-10 mb-2 group-hover:bg-blue-100 transition-colors'}`}>
                                      {hasFiles ? (
                                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>
                                      ) : (
                                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path></svg>
                                      )}
                                    </div>
                                    <div className={hasFiles ? "" : "text-center"}>
                                        <p className={`text-xs text-gray-500 font-bold group-hover:text-blue-600 font-bengali`}>
                                            {hasFiles ? "Add another file" : (isDragActive ? t.dropFile : t.clickUpload)}
                                        </p>
                                        {!hasFiles && <p className="text-[10px] text-gray-400 mt-1">{doc.file_guidelines}</p>}
                                    </div>
                                </div>
                                <input 
                                  type="file" 
                                  className="hidden" 
                                  multiple // Allow multiple selection
                                  accept="image/*,application/pdf" 
                                  onChange={(e) => handleFileChange(doc.id, e)} 
                                />
                            </label>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="sticky bottom-6 z-20">
                  <button 
                    onClick={handleCheckEligibility}
                    disabled={satisfiedRequiredDocCount < requiredDocCount || isAnalyzing}
                    className={`w-full py-5 rounded-2xl font-bold text-lg text-white transition-all shadow-xl
                      ${(satisfiedRequiredDocCount < requiredDocCount) 
                        ? 'bg-gray-300 cursor-not-allowed text-gray-500' 
                        : 'bg-gray-900 hover:shadow-blue-500/30 transform hover:-translate-y-1'}
                      flex justify-center items-center
                    `}
                  >
                    {isAnalyzing ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        {t.analyzing}
                      </>
                    ) : t.checkEligibility}
                  </button>
                </div>
             </div>
           )}
        </section>
      )}

      {result && (
        <ResultsDisplay result={result} onReset={resetAll} language={language} />
      )}
    </div>
  );

  return (
    <div className="min-h-screen font-sans bg-white text-gray-900 selection:bg-blue-100 selection:text-blue-900">
      <Navbar currentPage={currentPage} onNavigate={handleNavigate} language={language} onLanguageChange={setLanguage} />
      
      <main className="relative">
        {currentPage === 'landing' && (
          <LandingPage onStart={() => handleNavigate('app')} onNavigate={handleNavigate} language={language} />
        )}

        {currentPage === 'app' && renderTool()}

        {currentPage === 'pricing' && <PricingPage onNavigate={handleNavigate} language={language} />}

        {currentPage === 'about' && <AboutPage onNavigate={handleNavigate} language={language} />}

        {currentPage === 'contact' && <ContactPage language={language} />}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-100 py-12 px-6">
        <div className="max-w-7xl mx-auto grid md:grid-cols-4 gap-8 mb-8">
          <div className="col-span-1 md:col-span-1">
             <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
                </div>
                <span className="font-bold text-xl text-gray-900">VisaCheck.ai</span>
             </div>
             <p className="text-gray-500 text-sm font-bengali">{footerT.desc}</p>
          </div>
          
          <div>
            <h4 className="font-bold text-gray-900 mb-4">{footerT.product}</h4>
            <ul className="space-y-2 text-sm text-gray-500">
              <li><button onClick={() => handleNavigate('app')} className="hover:text-blue-600">{t.title}</button></li>
              <li><button onClick={() => handleNavigate('pricing')} className="hover:text-blue-600">{translations[language].nav.pricing}</button></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-gray-900 mb-4">{footerT.company}</h4>
            <ul className="space-y-2 text-sm text-gray-500">
              <li><button onClick={() => handleNavigate('about')} className="hover:text-blue-600">{translations[language].nav.about}</button></li>
              <li><button onClick={() => handleNavigate('contact')} className="hover:text-blue-600">{translations[language].nav.contact}</button></li>
              <li><button className="hover:text-blue-600">Privacy Policy</button></li>
            </ul>
          </div>

          <div>
             <h4 className="font-bold text-gray-900 mb-4">{footerT.legal}</h4>
             <ul className="space-y-2 text-sm text-gray-500">
               <li>Terms of Service</li>
               <li>Cookie Policy</li>
               <li>Disclaimer</li>
             </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto pt-8 border-t border-gray-100 text-center text-gray-400 text-sm">
          &copy; {new Date().getFullYear()} {footerT.rights}
        </div>
      </footer>
    </div>
  );
}

export default App;
