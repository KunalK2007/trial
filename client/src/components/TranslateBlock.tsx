import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';

interface TranslateBlockProps {
  text: string;
  className?: string;
}

const TranslateBlock: React.FC<TranslateBlockProps> = ({ text, className = '' }) => {
  const { i18n } = useTranslation();
  const [translatedText, setTranslatedText] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [showOriginal, setShowOriginal] = useState(true);

  useEffect(() => {
    // Reset if language changes and we were showing translated
    if (!showOriginal) {
      handleTranslate();
    }
  }, [i18n.language]);

  const handleTranslate = async () => {
    if (i18n.language === 'en') {
      setShowOriginal(true);
      return;
    }

    if (translatedText && !showOriginal) {
      setShowOriginal(true);
      return;
    }

    setIsTranslating(true);
    try {
      const token = localStorage.getItem('token');
      // Call our mock Bhashini stub
      const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/translation/translate`, 
        { text, targetLang: i18n.language },
        token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
      );
      setTranslatedText(res.data.translatedText);
      setShowOriginal(false);
    } catch (error) {
      console.error('Translation failed', error);
      setShowOriginal(true);
    } finally {
      setIsTranslating(false);
    }
  };

  const currentLangCode = i18n.language;
  const isEnglish = currentLangCode === 'en';

  return (
    <div className={`relative group ${className}`}>
      <div className="absolute -top-3 right-0 opacity-0 group-hover:opacity-100 transition-opacity">
        {!isEnglish && (
          <button 
            onClick={handleTranslate}
            disabled={isTranslating}
            className="text-xs bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 px-2 py-1 rounded shadow-sm flex items-center gap-1 border border-gray-200 dark:border-gray-600"
            title={showOriginal ? `Translate to ${currentLangCode.toUpperCase()}` : "Show Original"}
          >
            <span className="font-serif">A / अ</span>
            {isTranslating && <span className="animate-pulse">...</span>}
          </button>
        )}
      </div>
      <div className={!showOriginal ? 'text-gray-800 dark:text-gray-100' : ''}>
        {showOriginal ? text : (translatedText || text)}
      </div>
    </div>
  );
};

export default TranslateBlock;
