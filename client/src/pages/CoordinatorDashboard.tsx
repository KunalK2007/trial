import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import CreditFramework from '../components/CreditFramework';
import CreditReport from '../components/CreditReport';
import { useTranslation } from 'react-i18next';
import TranslateBlock from '../components/TranslateBlock';

const CoordinatorDashboard: React.FC = () => {
  const { token } = useAuth();
  const [evaluations, setEvaluations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'evaluations' | 'framework' | 'report' | 'abcSync'>('evaluations');
  const [abcStats, setAbcStats] = useState<any>(null);
  const { t } = useTranslation();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [evalsRes, statsRes] = await Promise.all([
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/evaluations/institution`, { headers: { Authorization: `Bearer ${token}` } }),
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/credits/sync-stats`, { headers: { Authorization: `Bearer ${token}` } })
        ]);
        setEvaluations(evalsRes.data);
        setAbcStats(statsRes.data);
      } catch (error) {
        console.error('Failed to fetch data', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [token]);

  const handleRetrySync = async () => {
    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/credits/sync/retry`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(res.data.message || 'Retry triggered successfully');
      // Refetch stats after a short delay
      setTimeout(async () => {
        const statsRes = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/credits/sync-stats`, { headers: { Authorization: `Bearer ${token}` } });
        setAbcStats(statsRes.data);
      }, 1000);
    } catch (error) {
      toast.error('Failed to retry sync');
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">{t('common.loading')}</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">{t('coordinator.title')}</h1>
        <button className="bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 text-sm font-medium">
          Schedule Demo Day
        </button>
      </div>

      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('evaluations')}
            className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'evaluations'
                ? 'border-purple-500 text-purple-600 dark:text-purple-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Evaluations
          </button>
          <button
            onClick={() => setActiveTab('framework')}
            className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'framework'
                ? 'border-purple-500 text-purple-600 dark:text-purple-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Credit Framework
          </button>
          <button
            onClick={() => setActiveTab('report')}
            className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'report'
                ? 'border-purple-500 text-purple-600 dark:text-purple-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Credit Report
          </button>
          <button
            onClick={() => setActiveTab('abcSync')}
            className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'abcSync'
                ? 'border-purple-500 text-purple-600 dark:text-purple-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            ABC Sync Dashboard
          </button>
        </nav>
      </div>
      
      {activeTab === 'evaluations' && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <h2 className="text-lg font-medium mb-4 dark:text-white">Recent Evaluations & Flags</h2>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Project</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Evaluator</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Total Score</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Originality</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Action</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {evaluations.map((ev) => (
                  <tr key={ev.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      <Link to={`/workspace/${ev.projectId}`} className="hover:text-purple-600">
                        <TranslateBlock text={ev.project?.problem?.title || 'Unknown Project'} />
                      </Link>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {ev.evaluator?.email} ({ev.evaluator?.role})
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {ev.innovationScore + ev.technicalScore + ev.applicabilityScore} / 15
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {ev.project?.similarityScore > 30 ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                          {Math.round(ev.project.similarityScore)}% Similar
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          OK ({Math.round(ev.project?.similarityScore || 0)}%)
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-purple-600 hover:text-purple-900">
                      <button>View Details</button>
                    </td>
                  </tr>
                ))}
                {evaluations.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-6 py-4 text-center text-gray-500">No evaluations submitted yet.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'framework' && <CreditFramework />}
      {activeTab === 'report' && <CreditReport />}
      {activeTab === 'abcSync' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Records</h3>
              <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">{abcStats?.total || 0}</p>
            </div>
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-green-200 dark:border-green-800">
              <h3 className="text-sm font-medium text-green-600 dark:text-green-400">Successfully Synced</h3>
              <p className="mt-2 text-3xl font-bold text-green-700 dark:text-green-300">{abcStats?.synced || 0}</p>
            </div>
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-red-200 dark:border-red-800">
              <h3 className="text-sm font-medium text-red-600 dark:text-red-400">Sync Failed</h3>
              <p className="mt-2 text-3xl font-bold text-red-700 dark:text-red-300">{abcStats?.failed || 0}</p>
            </div>
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-yellow-200 dark:border-yellow-800">
              <h3 className="text-sm font-medium text-yellow-600 dark:text-yellow-400">Pending Sync</h3>
              <p className="mt-2 text-3xl font-bold text-yellow-700 dark:text-yellow-300">{abcStats?.pending || 0}</p>
            </div>
          </div>
          
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <div>
              <h2 className="text-lg font-medium text-gray-900 dark:text-white">Retry Failed Syncs</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Manually re-trigger ABC sync for records that previously failed.</p>
            </div>
            <button
              onClick={handleRetrySync}
              disabled={abcStats?.failed === 0}
              className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50 text-sm font-medium shadow-sm"
            >
              Retry {abcStats?.failed} Failed Records
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CoordinatorDashboard;
