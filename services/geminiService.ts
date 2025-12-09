
import { GoogleGenAI, Type } from "@google/genai";
import { EligibilityResult, VisaRequirementsData, Source, NewsItem, Language } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Cache duration: 24 hours in milliseconds
const CACHE_DURATION_MS = 24 * 60 * 60 * 1000;
const NEWS_CACHE_DURATION_MS = 60 * 60 * 1000; // 1 Hour

// Config for models
const AI_CONFIG = {
  SEARCH_MODEL: 'gemini-2.5-flash', // Fast, good with tools
  REASONING_MODEL: 'gemini-3-pro-preview' // Best for complex reasoning/analysis
};

// Helper to check if a URL is an official/trusted source
const isOfficialSource = (url: string): boolean => {
  const trustedDomains = [
    '.gov', '.gc.ca', '.gov.au', '.gov.uk', '.state.gov', '.eu', 
    'vfsglobal', 'tlscontact', 'bls', 'embassy', 'consulate'
  ];
  const blockedKeywords = [
    'blog', 'news', 'medium', 'wikipedia', 'travel-guide', 
    'tripadvisor', 'immigration-lawyer', 'consultancy', 'moneytransfer'
  ];

  const lowerUrl = url.toLowerCase();
  
  // Must contain a trusted domain part OR be a known highly trusted path
  const isTrusted = trustedDomains.some(domain => lowerUrl.includes(domain));
  
  // Must NOT contain blocked keywords
  const isBlocked = blockedKeywords.some(keyword => lowerUrl.includes(keyword));

  return isTrusted && !isBlocked;
};

// Helper to translate errors into user-friendly Bengali/English messages
const getErrorMessage = (error: any, lang: Language): string => {
  const msg = error?.message || error?.toString() || '';
  const lowerMsg = msg.toLowerCase();
  
  if (lowerMsg.includes('429') || lowerMsg.includes('quota') || lowerMsg.includes('resource exhausted')) {
    return lang === 'bn' 
      ? "সার্ভার বর্তমানে ব্যস্ত আছে (Quota limit exceeded)। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।"
      : "Server is currently busy (Quota limit exceeded). Please try again later.";
  }
  if (lowerMsg.includes('network') || lowerMsg.includes('fetch') || lowerMsg.includes('failed to fetch')) {
    return lang === 'bn'
      ? "ইন্টারনেট সংযোগ সমস্যা। অনুগ্রহ করে আপনার ইন্টারনেট কানেকশন চেক করুন।"
      : "Internet connection issue. Please check your network.";
  }
  if (lowerMsg.includes('safety') || lowerMsg.includes('blocked')) {
    return lang === 'bn'
      ? "নিরাপত্তা বাধার কারণে আপনার অনুরোধটি সম্পন্ন করা যায়নি।"
      : "Request blocked due to safety policies.";
  }
  if (lowerMsg.includes('503') || lowerMsg.includes('overloaded')) {
    return lang === 'bn'
      ? "সার্ভার ওভারলোড হয়েছে। দয়া করে কিছুক্ষণ অপেক্ষা করুন।"
      : "Server overloaded. Please wait a moment.";
  }
  return lang === 'bn'
    ? "একটি প্রযুক্তিগত সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।"
    : "A technical error occurred. Please try again.";
};

// Helper to convert file to base64
export const fileToGenerativePart = async (file: File): Promise<{ inlineData: { data: string; mimeType: string } }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve({
        inlineData: {
          data: base64String,
          mimeType: file.type,
        },
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

// Check specific document for expiration issues
export const checkDocumentExpiry = async (file: File, documentType: string, lang: Language): Promise<string | null> => {
  try {
    const model = AI_CONFIG.SEARCH_MODEL;
    const filePart = await fileToGenerativePart(file);
    const today = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

    const prompt = `
      Act as a Document Verifier. Today is ${today}.
      Analyze this image which is uploaded as: "${documentType}".
      
      Your task is to identify if the document is expiring soon or is too old (invalid).
      
      Rules:
      1. Passport: Check "Date of Expiry". Warn if expired OR expires within 6 months from today.
      2. Bank Statement / Utility Bill: Check "Issue Date" or "Statement Date". Warn if it is older than 3 months from today.
      3. National ID / Visa: Check "Valid Until" or "Expiry". Warn if expired.
      4. If the document type doesn't usually expire (like a Photo), ignore.
      
      Response Format (JSON only):
      { "warning_message": "A short, helpful warning message in ${lang === 'bn' ? 'Bengali (Bangla)' : 'English'} explaining the issue (e.g., ${lang === 'bn' ? 'পাসপোর্টের মেয়াদ ৬ মাসের কম' : 'Passport expires in less than 6 months'})." }
      
      If valid, or no date is found, or not applicable:
      { "warning_message": "" }
    `;

    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [filePart, { text: prompt }]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            warning_message: { type: Type.STRING }
          }
        }
      }
    });

    if (response.text) {
      const data = JSON.parse(response.text);
      return data.warning_message || null;
    }
    return null;
  } catch (error) {
    console.warn("Expiry check failed:", error);
    return null;
  }
};

export const getLatestVisaNews = async (lang: Language): Promise<NewsItem[]> => {
  const cacheKey = `visa_news_cache_${lang}`;
  
  // 1. Check LocalStorage Cache
  const cached = localStorage.getItem(cacheKey);
  if (cached) {
    try {
      const { data, timestamp } = JSON.parse(cached);
      if (Date.now() - timestamp < NEWS_CACHE_DURATION_MS) {
        return data;
      }
    } catch (e) {
      console.warn("News cache parse failed", e);
    }
  }

  const model = AI_CONFIG.SEARCH_MODEL;
  
  try {
    const prompt = `
      Find the top 4 most recent and significant visa, immigration, or worker permit news specifically for Bangladeshi citizens.
      
      Focus on these destinations: USA, UK, Canada, Schengen Area, UAE, Saudi Arabia, Malaysia, Italy.
      Look for news from the last 30 days regarding:
      - Visa fee changes
      - New restrictions or relaxed rules
      - Work permit updates
      - Embassy announcements in Dhaka
      
      Return ONLY a raw JSON array with exactly 4 items. Do not use Markdown formatting.
      The content MUST be in ${lang === 'bn' ? 'Bengali (Bangla)' : 'English'}.
      
      JSON Schema required (Array of Objects):
      [
        {
          "title": "Headline",
          "date": "Date (e.g. 15 Oct 2023)",
          "source": "Name of the news source",
          "summary": "Short summary (max 15 words)"
        }
      ]
    `;

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      }
    });

    if (response.text) {
      let jsonStr = response.text.trim();
      
      // Robust JSON extraction from text (in case model wraps in markdown)
      const firstBracket = jsonStr.indexOf('[');
      const lastBracket = jsonStr.lastIndexOf(']');
      
      if (firstBracket !== -1 && lastBracket !== -1) {
        jsonStr = jsonStr.substring(firstBracket, lastBracket + 1);
      } else {
        throw new Error("Invalid JSON response from news search");
      }

      const newsItems = JSON.parse(jsonStr) as NewsItem[];
      
      const cacheData = {
        data: newsItems,
        timestamp: Date.now()
      };
      localStorage.setItem(cacheKey, JSON.stringify(cacheData));
      
      return newsItems;
    }
    return [];
  } catch (error) {
    console.error("Failed to fetch news:", error);
    return [];
  }
};

export const getVisaRequirements = async (country: string, visaType: string, lang: Language, forceRefresh = false): Promise<VisaRequirementsData> => {
  const cacheKey = `visacheck_reqs_${country}_${visaType}_${lang}`;

  // 1. Caching Strategy: Check LocalStorage
  if (!forceRefresh) {
    const cachedData = localStorage.getItem(cacheKey);
    if (cachedData) {
      try {
        const parsedData = JSON.parse(cachedData) as VisaRequirementsData;
        const lastChecked = parsedData.lastChecked ? new Date(parsedData.lastChecked).getTime() : 0;
        const now = Date.now();
        
        // Return cached data if it's less than 24 hours old
        if (now - lastChecked < CACHE_DURATION_MS) {
          console.log("Using cached requirements data");
          return parsedData;
        } else {
          console.log("Cache expired, fetching fresh data");
        }
      } catch (e) {
        console.warn("Cache parse failed", e);
      }
    }
  }

  const model = AI_CONFIG.SEARCH_MODEL; // Use Flash for search
  let searchContext = "";
  let sources: Source[] = [];

  // Step 1: Search for real-time information using Google Search Tool
  try {
    const searchPrompt = `
      Find the absolute latest official visa requirements, application rules, fees, and document checklist for a Bangladeshi citizen applying for a ${visaType} visa to ${country} in ${new Date().getFullYear()}.
      
      IMPORTANT:
      - Look for official embassy websites, government portals (e.g., .gov), or VFS Global.
      - Check for any recent policy changes in the last 6 months.
      - Identify any conflicting information (e.g., different visa fees on different sites) and prioritize the official government source.
      - SPECIFICALLY search for the direct URL to the official Application Form (e.g., DS-160, IMM5257, Online Portal Link) and the specific Form Name/Number.
    `;
    
    const searchResponse = await ai.models.generateContent({
      model,
      contents: searchPrompt,
      config: {
        tools: [{ googleSearch: {} }],
      }
    });

    if (searchResponse.text) {
      searchContext = searchResponse.text;
    }
    
    // Extract sources
    const chunks = searchResponse.candidates?.[0]?.groundingMetadata?.groundingChunks;
    if (chunks) {
      chunks.forEach((chunk: any) => {
        if (chunk.web && isOfficialSource(chunk.web.uri)) {
          sources.push({
            title: chunk.web.title,
            uri: chunk.web.uri
          });
        }
      });
    }
  } catch (error) {
    console.warn("Search grounding failed, falling back to internal knowledge:", error);
    // We continue to Step 2 even if search fails, using internal model knowledge
  }

  // Step 2: Format the data into the required JSON structure using the smarter model
  try {
    const formattingPrompt = `
      You are an expert Visa Consultant for Bangladeshi citizens.
      User wants to go to ${country} on a ${visaType} visa.
      
      I have performed a live search for the latest requirements. 
      Use the following SEARCH CONTEXT to answer.
      
      SEARCH CONTEXT:
      ${searchContext ? searchContext : 'No live search data available. Use your internal knowledge.'}
      
      Robustness Rules:
      1. Data Consistency: If the search context contains conflicting information, explicitly state the rule from the official government/embassy source.
      2. IGNORE any context that seems to come from a third-party travel blog or commercial site.
      3. Currency: Ensure financial requirements are stated in the correct currency (USD/BDT) as per official guidelines.
      
      Task:
      1. Create a detailed HTML list of requirements in ${lang === 'bn' ? 'Bengali (Bangla)' : 'English'}. Explain the process, fees, and rules clearly. If there are recent updates, highlight them.
      2. Create a structured list of specific documents the user MUST upload.
      3. Extract the Official Visa Application Form Name (e.g. "DS-160", "IMM 5257", "Schengen Visa Application Form") and the exact Direct URL to the form or portal.
      
      Structured List Guidelines:
      - Break it down into individual upload slots.
      - 'description': Explain in ${lang === 'bn' ? 'Bengali (Bangla)' : 'English'} exactly what is needed (e.g., "${lang === 'bn' ? 'পাসপোর্টের তথ্য পাতার স্ক্যান, মেয়াদ ৬ মাস থাকতে হবে' : 'Scan of passport bio page, 6 months validity required'}").
      - 'file_guidelines': Technical specs (e.g., "Clear color scan, Max 5MB, JPG/PDF").
      - 'is_mandatory': true/false.
      
      Official Form Guidelines:
      - 'official_form_name': The exact name of the form or portal.
      - 'official_form_url': The direct link to the PDF or online application portal. ONLY use official government links (e.g. .gov, .gc.ca, state.gov, vfsglobal.com). If unknown, leave empty.
    `;

    // Using Reasoning Model for accurate checklist generation
    const response = await ai.models.generateContent({
      model: AI_CONFIG.REASONING_MODEL, 
      contents: formattingPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            html_content: { type: Type.STRING },
            official_form_name: { type: Type.STRING },
            official_form_url: { type: Type.STRING },
            required_documents: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  file_guidelines: { type: Type.STRING },
                  is_mandatory: { type: Type.BOOLEAN }
                },
                required: ["id", "title", "description", "file_guidelines", "is_mandatory"]
              }
            }
          },
          required: ["html_content", "required_documents"]
        }
      }
    });

    if (response.text) {
      const data = JSON.parse(response.text) as VisaRequirementsData;
      
      const resultData: VisaRequirementsData = { 
        ...data, 
        sources, 
        lastChecked: new Date().toISOString() 
      };

      // Save to cache
      localStorage.setItem(cacheKey, JSON.stringify(resultData));

      return resultData;
    }
    throw new Error("No data returned");
  } catch (error) {
    console.error("Error fetching requirements:", error);
    const userMsg = getErrorMessage(error, lang);
    return {
      html_content: `
        <div class="p-6 bg-red-50 border border-red-200 rounded-xl text-red-800">
          <h3 class="font-bold text-xl mb-3 flex items-center">
            <svg class="w-6 h-6 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
            ${lang === 'bn' ? 'তথ্য লোড করতে সমস্যা হয়েছে' : 'Error Loading Data'}
          </h3>
          <p class="font-medium">${userMsg}</p>
        </div>
      `,
      required_documents: []
    };
  }
};

export const checkVisaEligibility = async (
  country: string, 
  visaType: string, 
  requirementsHtml: string,
  files: File[],
  fileCategories: string[], // Added context for multiple files
  lang: Language
): Promise<EligibilityResult> => {
  try {
    const model = AI_CONFIG.REASONING_MODEL; // Use Pro for deep analysis
    
    // Convert files to Gemini parts
    const fileParts = await Promise.all(files.map(fileToGenerativePart));
    
    // Create mapping context for the AI
    const documentMapping = fileCategories.map((cat, index) => `Document ${index + 1}: ${cat}`).join('\n      ');

    const promptText = `
      Act as a strict Visa Officer for ${country}.
      
      CONTEXT:
      A Bangladeshi citizen is applying for a ${visaType} visa.
      
      ATTACHED DOCUMENTS:
      The user has provided ${files.length} images/files. Treat them as the following categories:
      ${documentMapping}
      
      OFFICIAL REQUIREMENTS (Source of Truth): ${requirementsHtml}
      
      YOUR TASK:
      Perform a line-by-line FORENSIC AUDIT of the attached document images against the OFFICIAL requirements.
      You must identify EXACTLY what is missing, what is incorrect, and what is valid.
      
      STRICT RULES:
      1. ONLY OFFICIAL SOURCES: Base your evaluation strictly on official immigration rules.
      2. EXTRACT DATA: You MUST quote specific data found in the image (e.g., "Bank Statement balance is 50,000 BDT", "Passport Expiry is 12 Dec 2024").
      3. GAP ANALYSIS: For every requirement, compare "What the user submitted" vs "What is officially required".
      4. GUIDANCE: If data is missing or wrong, tell the user exactly what document to add or how to fix it.
      
      Output strictly in JSON format with this schema:
      {
        "score": number (0-100 probability of success),
        "status": "GREEN" (high chance), "YELLOW" (moderate/issues found), or "RED" (rejection likely),
        "summary": "A personalized summary in ${lang === 'bn' ? 'Bengali (Bangla)' : 'English'}.",
        "detailed_analysis": [
           {
              "category": "String (e.g. 'Financial Strength', 'Identity', 'Purpose of Visit')",
              "status": "pass" | "warning" | "fail",
              "observation": "What you found in the user's file (e.g. 'Balance is 50k BDT'). Write in ${lang === 'bn' ? 'Bengali (Bangla)' : 'English'}.",
              "requirement": "What the rule requires (e.g. 'Minimum 200k BDT required'). Write in ${lang === 'bn' ? 'Bengali (Bangla)' : 'English'}.",
              "advice": "Specific action to fix the gap (e.g. 'Add a sponsor letter or increase balance'). Write in ${lang === 'bn' ? 'Bengali (Bangla)' : 'English'}."
           }
        ]
      }
    `;

    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          ...fileParts,
          { text: promptText }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER },
            status: { type: Type.STRING, enum: ["GREEN", "YELLOW", "RED"] },
            summary: { type: Type.STRING },
            detailed_analysis: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  status: { type: Type.STRING, enum: ["pass", "warning", "fail"] },
                  observation: { type: Type.STRING },
                  requirement: { type: Type.STRING },
                  advice: { type: Type.STRING }
                },
                required: ["category", "status", "observation", "requirement", "advice"]
              }
            }
          },
          required: ["score", "status", "summary", "detailed_analysis"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as EligibilityResult;
    }
    throw new Error("Empty response");

  } catch (error) {
    console.error("Error analyzing eligibility:", error);
    const userMsg = getErrorMessage(error, lang);
    return {
      score: 0,
      status: 'RED',
      summary: lang === 'bn' ? "দুঃখিত, আপনার ডকুমেন্ট বিশ্লেষণ করার সময় একটি ত্রুটি হয়েছে।" : "Sorry, an error occurred while analyzing your documents.",
      detailed_analysis: [
        {
          category: lang === 'bn' ? "সিস্টেম এরর" : "System Error",
          status: 'fail',
          observation: userMsg,
          requirement: "N/A",
          advice: lang === 'bn' ? "দয়া করে আবার চেষ্টা করুন।" : "Please try again."
        }
      ]
    };
  }
};
