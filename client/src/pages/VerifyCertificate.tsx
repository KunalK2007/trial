import React, { useState } from 'react';
import axios from 'axios';
import { useTranslation } from 'react-i18next';

const VerifyCertificate: React.FC = () => {
  const [hash, setHash] = useState('');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState(false);
  const { t } = useTranslation();

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hash.trim()) return;
    setError(false);
    setResult(null);

    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/certificates/verify/${hash}`);
      if (res.data.valid) {
        setResult(res.data);
      } else {
        setError(true);
      }
    } catch (err) {
      setError(true);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 lg:px-8 flex flex-col items-center">
      <div className="max-w-md w-full space-y-8">
        <div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 dark:text-white">
            {t('certificates.verifyTitle')}
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
            {t('certificates.verifyDesc')}
          </p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleVerify}>
          <div className="rounded-md shadow-sm -space-y-px">
            <div>
              <label htmlFor="hash" className="sr-only">Verification Hash</label>
              <input id="hash" name="hash" type="text" required value={hash} onChange={e => setHash(e.target.value)} className="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-t-md rounded-b-md focus:outline-none focus:ring-purple-500 focus:border-purple-500 focus:z-10 sm:text-sm dark:bg-gray-800 dark:border-gray-700 dark:text-white" placeholder="e.g. a1b2c3d4e5f6..." />
            </div>
          </div>

          <div>
            <button type="submit" className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500">
              Verify
            </button>
          </div>
        </form>

        {error && (
          <div className="rounded-md bg-red-50 p-4 mt-4 border border-red-200">
            <h3 className="text-sm font-medium text-red-800 text-center">Certificate Not Found or Invalid</h3>
          </div>
        )}

        {result && (
          <div className="bg-white dark:bg-gray-800 shadow rounded-lg p-6 mt-6 border border-green-200 dark:border-green-800">
            <div className="text-center">
              <span className="inline-flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                </svg>
              </span>
              <h3 className="text-lg leading-6 font-medium text-gray-900 dark:text-white mb-2">Verified Authentic</h3>
              <div className="mt-2 text-sm text-gray-500 dark:text-gray-400 space-y-2 text-left bg-gray-50 dark:bg-gray-700 p-4 rounded border border-gray-100 dark:border-gray-600">
                <p><strong>Issued To:</strong> {result.issuedTo}</p>
                <p><strong>Project:</strong> {result.projectTitle}</p>
                <p><strong>Issued Date:</strong> {new Date(result.issuedAt).toLocaleDateString()}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default VerifyCertificate;
