import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../lib/firebase';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from '../components/LanguageSwitcher';

const Signup: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('STUDENT');
  const [institution, setInstitution] = useState('');
  const [institutionTier, setInstitutionTier] = useState('Tier 1');
  const [department, setDepartment] = useState('');
  const [govLevel, setGovLevel] = useState('STATE_CENTRAL');
  const [region, setRegion] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [industrySector, setIndustrySector] = useState('');
  const [isIncubationPartner, setIsIncubationPartner] = useState(false);
  const [, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { syncUser } = useAuth();
  const { t } = useTranslation();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // 1. Create user in Firebase
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const token = await userCredential.user.getIdToken();

      // 2. Register user in backend Postgres
      let profilePayload = {};
      if (role === 'FACULTY') {
        profilePayload = { institution, institutionTier };
      } else if (role === 'STUDENT') {
        profilePayload = { institution };
      } else if (role === 'GOVERNMENT') {
        profilePayload = { department, level: govLevel, region: govLevel === 'LOCAL_BODY' ? region : undefined };
      } else if (role === 'INDUSTRY') {
        profilePayload = { companyName, industrySector, isIncubationPartner };
      }

      await axios.post(
        `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/auth/sync`,
        { role, profile: profilePayload },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // 3. Sync context state
      await syncUser();

      toast.success(t('auth.signupSuccess'));
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.message || t('auth.signupFailed'));
      console.error('Signup error:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
          {t('auth.signUpTitle')}
        </h2>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <form className="space-y-6" onSubmit={handleSignup}>
            <div>
              <label className="block text-sm font-medium text-gray-700">{t('auth.email')}</label>
              <div className="mt-1">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm text-gray-900 dark:bg-gray-800 dark:text-white dark:border-gray-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">{t('auth.password')}</label>
              <div className="mt-1">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm text-gray-900 dark:bg-gray-800 dark:text-white dark:border-gray-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">{t('auth.role')}</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm rounded-md text-gray-900 dark:bg-gray-800 dark:text-white dark:border-gray-600"
              >
                <option value="STUDENT">{t('auth.student')}</option>
                <option value="MENTOR">{t('auth.mentor')}</option>
                <option value="INDUSTRY">{t('auth.industry')}</option>
                <option value="GOVERNMENT">{t('auth.government')}</option>
                <option value="FACULTY">{t('auth.faculty')}</option>
              </select>
            </div>

            {(role === 'STUDENT' || role === 'FACULTY') && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Institution Name</label>
                <div className="mt-1">
                  <input
                    type="text"
                    required
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm text-gray-900 dark:bg-gray-800 dark:text-white dark:border-gray-600"
                    placeholder="e.g. Govt Engineering College"
                  />
                </div>
              </div>
            )}

            {role === 'FACULTY' && (
              <div>
                <label className="block text-sm font-medium text-gray-700">Institution Tier</label>
                <select
                  value={institutionTier}
                  onChange={(e) => setInstitutionTier(e.target.value)}
                  className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm rounded-md text-gray-900 dark:bg-gray-800 dark:text-white dark:border-gray-600"
                >
                  <option value="Tier 1">Tier 1</option>
                  <option value="Tier 2">Tier 2</option>
                  <option value="Tier 3">Tier 3</option>
                </select>
              </div>
            )}

            {role === 'GOVERNMENT' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Department / Ministry</label>
                  <div className="mt-1">
                    <input
                      type="text"
                      required
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm text-gray-900 dark:bg-gray-800 dark:text-white dark:border-gray-600"
                      placeholder="e.g. Ministry of Education"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Government Level</label>
                  <select
                    value={govLevel}
                    onChange={(e) => setGovLevel(e.target.value)}
                    className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm rounded-md text-gray-900 dark:bg-gray-800 dark:text-white dark:border-gray-600"
                  >
                    <option value="STATE_CENTRAL">State / Central</option>
                    <option value="LOCAL_BODY">Local Body (Panchayat / Municipal)</option>
                  </select>
                </div>
                {govLevel === 'LOCAL_BODY' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Region / District</label>
                    <div className="mt-1">
                      <input
                        type="text"
                        required
                        value={region}
                        onChange={(e) => setRegion(e.target.value)}
                        className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm text-gray-900 dark:bg-gray-800 dark:text-white dark:border-gray-600"
                        placeholder="e.g. Pune District"
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            {role === 'INDUSTRY' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Company Name</label>
                  <div className="mt-1">
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm text-gray-900 dark:bg-gray-800 dark:text-white dark:border-gray-600"
                      placeholder="e.g. TechCorp Inc."
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Industry Sector</label>
                  <div className="mt-1">
                    <input
                      type="text"
                      required
                      value={industrySector}
                      onChange={(e) => setIndustrySector(e.target.value)}
                      className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm text-gray-900 dark:bg-gray-800 dark:text-white dark:border-gray-600"
                      placeholder="e.g. IT / Software"
                    />
                  </div>
                </div>
                <div className="flex items-center">
                  <input
                    id="isIncubationPartner"
                    type="checkbox"
                    checked={isIncubationPartner}
                    onChange={(e) => setIsIncubationPartner(e.target.checked)}
                    className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                  />
                  <label htmlFor="isIncubationPartner" className="ml-2 block text-sm font-medium text-gray-700">
                    Register as an Incubation Partner / Cell
                  </label>
                </div>
              </>
            )}

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500"
              >
                {loading ? t('auth.signingUp') : t('auth.signUpButton')}
              </button>
            </div>
          </form>

          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white text-gray-500">
                  {t('auth.alreadyHaveAccount')} <Link to="/login" className="font-medium text-purple-600 hover:text-purple-500">{t('auth.loginLink')}</Link>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;
