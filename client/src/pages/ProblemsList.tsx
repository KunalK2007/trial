import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import TranslateBlock from '../components/TranslateBlock';

interface Problem {
  id: string;
  title: string;
  domain: string;
  difficulty: string;
  verifiedBadge: boolean;
  status: string;
  deadline: string;
  poster?: { role: string };
  governmentSchemes?: any[];
}

const ProblemsList: React.FC = () => {
  const [problems, setProblems] = useState<Problem[]>([]);
  const [schemes, setSchemes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'general' | 'government'>('general');
  const [schemeFilter, setSchemeFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const { t } = useTranslation();

  useEffect(() => {
    const fetchProblemsAndSchemes = async () => {
      try {
        const [problemsRes, schemesRes] = await Promise.all([
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/problems`, {
            params: {
              schemeId: schemeFilter || undefined,
              region: regionFilter || undefined
            }
          }),
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/schemes`)
        ]);
        setProblems(problemsRes.data.data);
        setSchemes(schemesRes.data);
      } catch (error) {
        console.error('Failed to fetch data', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProblemsAndSchemes();
  }, [schemeFilter, regionFilter]);

  const filteredProblems = problems.filter(p => {
    if (activeTab === 'general') return p.poster?.role !== 'GOVERNMENT';
    return p.poster?.role === 'GOVERNMENT';
  });

  if (loading) {
    return <div className="p-8 text-center text-gray-500">{t('common.loading')}</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">{t('problems.title')}</h1>
      </div>

      <div className="flex space-x-4 border-b border-gray-200 dark:border-gray-700">
        <button
          className={`py-2 px-4 border-b-2 font-medium text-sm ${activeTab === 'general' ? 'border-purple-500 text-purple-600 dark:text-purple-400' : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'}`}
          onClick={() => { setActiveTab('general'); setRegionFilter(''); setSchemeFilter(''); }}
        >
          General & Industry
        </button>
        <button
          className={`py-2 px-4 border-b-2 font-medium text-sm ${activeTab === 'government' ? 'border-purple-500 text-purple-600 dark:text-purple-400' : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'}`}
          onClick={() => setActiveTab('government')}
        >
          Government & Public Sector
        </button>
      </div>

      {activeTab === 'government' && (
        <div className="flex flex-col sm:flex-row space-y-4 sm:space-y-0 sm:space-x-4 mb-6 bg-white dark:bg-gray-800 p-4 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Filter by Scheme</label>
            <select
              value={schemeFilter}
              onChange={(e) => setSchemeFilter(e.target.value)}
              className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            >
              <option value="">All Schemes</option>
              {schemes.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Filter by Region/District</label>
            <input
              type="text"
              value={regionFilter}
              onChange={(e) => setRegionFilter(e.target.value)}
              placeholder="e.g. Pune"
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
            />
          </div>
        </div>
      )}

      {filteredProblems.length === 0 ? (
        <div className="text-center p-12 bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <p className="text-gray-500 dark:text-gray-400">{t('problems.noProblems')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProblems.map((problem) => (
            <div key={problem.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden hover:shadow-md transition-shadow">
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                    {problem.domain}
                  </span>
                  {problem.verifiedBadge && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                      {t('common.verified')}
                    </span>
                  )}
                </div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2 line-clamp-2">
                  <Link to={`/problems/${problem.id}`} className="hover:text-purple-600 dark:hover:text-purple-400">
                    <TranslateBlock text={problem.title} />
                  </Link>
                </h3>
                <div className="text-sm text-gray-500 dark:text-gray-400 space-y-1">
                  <p>{t('problems.difficulty')}: {problem.difficulty}</p>
                  <p>{t('problems.deadline')}: {new Date(problem.deadline).toLocaleDateString()}</p>
                  <p>{t('problems.status')}: {problem.status}</p>
                </div>
                {activeTab === 'government' && (problem.governmentSchemes?.length ?? 0) > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1">
                    {problem.governmentSchemes?.map((sch: any) => (
                      <span key={sch.id} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200">
                        {sch.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="bg-gray-50 dark:bg-gray-700 px-6 py-3 border-t border-gray-200 dark:border-gray-600">
                <Link to={`/problems/${problem.id}`} className="text-sm font-medium text-purple-600 dark:text-purple-400 hover:text-purple-500">
                  {t('problems.viewDetails')} &rarr;
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProblemsList;
