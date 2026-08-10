import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

interface CreditAward {
  id: string;
  category: string;
  value: number;
  academicYear: string;
  semester: string;
  awardedAt: string;
  abcSyncStatus: string;
  project: {
    problem: {
      title: string;
    }
  };
}

const MyCredits: React.FC = () => {
  const { token } = useAuth();
  const [awards, setAwards] = useState<CreditAward[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAwards = async () => {
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/credits/student`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setAwards(res.data.data ? res.data.data : res.data);
      } catch (error) {
        console.error('Failed to fetch student credits', error);
      } finally {
        setLoading(false);
      }
    };
    fetchAwards();
  }, [token]);

  if (loading) return <div>Loading credits...</div>;

  // Group by category
  const groupedCredits = awards.reduce((acc, curr) => {
    acc[curr.category] = (acc[curr.category] || 0) + curr.value;
    return acc;
  }, {} as Record<string, number>);

  const totalCredits = awards.reduce((sum, curr) => sum + curr.value, 0);

  return (
    <div className="space-y-6">
      <div className="bg-blue-50 dark:bg-blue-900/30 border-l-4 border-blue-400 p-4 rounded-md">
        <div className="flex">
          <div className="flex-shrink-0">
            <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z" clipRule="evenodd" />
            </svg>
          </div>
          <div className="ml-3">
            <p className="text-sm text-blue-700 dark:text-blue-200">
              <strong>Disclaimer:</strong> This panel tracks credit eligibility based on your completed projects on this platform. For official academic transcripts, your institution's academic office must verify and post this record.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Credits Earned</h3>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">{totalCredits}</p>
        </div>
        {Object.entries(groupedCredits).map(([category, value]) => (
          <div key={category} className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">{category}</h3>
            <p className="mt-2 text-3xl font-bold text-purple-600 dark:text-purple-400">{value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">Credit History</h3>
        </div>
        <ul className="divide-y divide-gray-200 dark:divide-gray-700">
          {awards.length === 0 ? (
            <li className="px-6 py-4 text-gray-500 dark:text-gray-400">No credits earned yet.</li>
          ) : awards.map(award => (
            <li key={award.id} className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between">
              <div className="mb-2 md:mb-0">
                <p className="font-medium text-gray-900 dark:text-white">{award.project.problem.title}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">Awarded: {new Date(award.awardedAt).toLocaleDateString()}</p>
              </div>
              <div className="flex items-center space-x-4">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200">
                  {award.semester} {award.academicYear}
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                  {award.category} (+{award.value})
                </span>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  award.abcSyncStatus === 'SYNCED' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                  award.abcSyncStatus === 'FAILED' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                  'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                }`}>
                  {award.abcSyncStatus === 'SYNCED' ? 'ABC Synced' : award.abcSyncStatus === 'FAILED' ? 'Sync Failed' : 'Sync Pending'}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default MyCredits;
