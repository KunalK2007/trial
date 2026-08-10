import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const MockDigilockerLogin: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  
  // Extract client_id and state from URL
  const queryParams = new URLSearchParams(location.search);
  const clientId = queryParams.get('client_id');
  const state = queryParams.get('state');

  useEffect(() => {
    // If accessed directly without token or query params, redirect back
    if (!token || !clientId || !state) {
      navigate('/dashboard');
    }
  }, [token, clientId, state, navigate]);

  const handleAction = async (status: 'SUCCESS' | 'DENIED') => {
    setLoading(true);
    try {
      // Post the callback to our own backend
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/digilocker/callback`, 
        { 
          authCode: status === 'SUCCESS' ? 'mock_auth_code_123' : null,
          status 
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Navigate back with success state
      navigate('/dashboard', { state: { digilockerCallback: status } });
    } catch (error: any) {
      // Could be the simulated failure (1 in 5)
      navigate('/dashboard', { state: { digilockerCallback: 'FAILED', message: error.response?.data?.message } });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 bg-blue-600 rounded-full flex items-center justify-center">
            <span className="text-white font-bold text-xl">DL</span>
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 dark:text-white">
            DigiLocker Authentication
          </h2>
          <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
            Mock OAuth Consent Screen
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white dark:bg-gray-800 py-8 px-4 shadow sm:rounded-lg sm:px-10 border border-gray-200 dark:border-gray-700">
            
            <div className="mb-6">
              <p className="text-sm text-gray-700 dark:text-gray-300">
                <strong>{clientId || 'The application'}</strong> is requesting access to your DigiLocker account to:
              </p>
              <ul className="mt-4 list-disc pl-5 text-sm text-gray-600 dark:text-gray-400 space-y-2">
                <li>Read your issued documents</li>
                <li>Push verified certificates to your account</li>
              </ul>
            </div>

            <div className="flex space-x-4 mt-8">
              <button
                onClick={() => handleAction('DENIED')}
                disabled={loading}
                className="w-full flex justify-center py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none dark:bg-gray-700 dark:text-white dark:border-gray-600 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={() => handleAction('SUCCESS')}
                disabled={loading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none"
              >
                {loading ? 'Processing...' : 'Continue'}
              </button>
            </div>
            
            <div className="mt-6 text-xs text-center text-gray-500">
              Note: This is a simulated environment. Clicking 'Continue' has a 20% chance of failing to simulate network errors.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MockDigilockerLogin;
