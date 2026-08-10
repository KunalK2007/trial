import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';

const AnalyticsDashboard: React.FC = () => {
  const { token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [inclusionData, setInclusionData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'general' | 'inclusion'>('general');
  const { t } = useTranslation();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/analytics/institution`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setData(res.data);
        
        try {
          const incRes = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/inclusion/analytics`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setInclusionData(incRes.data);
        } catch (err) {
          console.error('Failed to fetch inclusion analytics', err);
        }
      } catch (error) {
        console.error('Failed to fetch analytics', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [token]);

  if (loading) return <div className="p-8 text-center text-gray-500">{t('common.loading')}</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">{t('analytics.title')}</h1>
        <button onClick={() => window.print()} className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-md hover:bg-gray-50 text-sm font-medium">
          Export as PDF
        </button>
      </div>
      
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('general')}
            className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'general'
                ? 'border-purple-500 text-purple-600 dark:text-purple-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            General Analytics
          </button>
          <button
            onClick={() => setActiveTab('inclusion')}
            className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'inclusion'
                ? 'border-purple-500 text-purple-600 dark:text-purple-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Inclusion Analytics
          </button>
        </nav>
      </div>

      {activeTab === 'general' && data && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Projects</h3>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">{data.totalProjects}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Avg Outcome Rating</h3>
          <p className="mt-2 text-3xl font-bold text-purple-600">{data.avgRating} / 15</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Participating Students</h3>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">{data.participationMetrics.totalStudents}</p>
        </div>
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Active Applications</h3>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">{data.participationMetrics.totalApplications}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">SDG Coverage Breakdown</h3>
            <div className="space-y-4">
              {Object.entries(data.sdgDistribution).map(([tag, count]: [string, any]) => (
                <div key={tag}>
                  <div className="flex justify-between text-sm font-medium mb-1 dark:text-gray-300">
                    <span>{tag}</span>
                    <span>{count} projects</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                    <div className="bg-indigo-600 h-2 rounded-full" style={{ width: `${(count / data.totalProjects) * 100}%` }}></div>
                  </div>
                </div>
              ))}
              {Object.keys(data.sdgDistribution).length === 0 && (
                <p className="text-gray-500 text-sm">No SDG data available yet.</p>
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === 'inclusion' && inclusionData && (
        <div className="space-y-8">
          {['applied', 'approved', 'highOutcome'].map((bucketKey) => {
            const bucket = inclusionData[bucketKey];
            const title = bucketKey === 'applied' ? 'Problem Applications' 
              : bucketKey === 'approved' ? 'Approved Projects' 
              : 'High Outcome Projects';
              
            return (
              <div key={bucketKey} className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-6 border-b border-gray-200 dark:border-gray-700 pb-2">{title} (Total Students: {bucket.total})</h3>
                
                {bucket.total === 0 ? (
                  <p className="text-gray-500 text-sm">No data available for this segment.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div>
                      <h4 className="text-md font-medium text-gray-700 dark:text-gray-300 mb-4">Gender Ratio</h4>
                      <div className="space-y-3">
                        {Object.entries(bucket.gender).map(([key, count]: [string, any]) => (
                          <div key={key}>
                            <div className="flex justify-between text-xs mb-1 dark:text-gray-400">
                              <span>{key}</span>
                              <span>{count} ({(count / bucket.total * 100).toFixed(1)}%)</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-1.5 dark:bg-gray-700">
                              <div className="bg-purple-600 h-1.5 rounded-full" style={{ width: `${(count / bucket.total) * 100}%` }}></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="text-md font-medium text-gray-700 dark:text-gray-300 mb-4">Rural / Urban Split</h4>
                      <div className="space-y-3">
                        {Object.entries(bucket.rural).map(([key, count]: [string, any]) => (
                          <div key={key}>
                            <div className="flex justify-between text-xs mb-1 dark:text-gray-400">
                              <span>{key}</span>
                              <span>{count} ({(count / bucket.total * 100).toFixed(1)}%)</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-1.5 dark:bg-gray-700">
                              <div className="bg-green-600 h-1.5 rounded-full" style={{ width: `${(count / bucket.total) * 100}%` }}></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-md font-medium text-gray-700 dark:text-gray-300 mb-4">Category Representation</h4>
                      <div className="space-y-3">
                        {Object.entries(bucket.category).map(([key, count]: [string, any]) => (
                          <div key={key}>
                            <div className="flex justify-between text-xs mb-1 dark:text-gray-400">
                              <span>{key}</span>
                              <span>{count} ({(count / bucket.total * 100).toFixed(1)}%)</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-1.5 dark:bg-gray-700">
                              <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: `${(count / bucket.total) * 100}%` }}></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AnalyticsDashboard;
