import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import TranslateBlock from '../components/TranslateBlock';

const ReviewDashboard: React.FC = () => {
  const { token, user } = useAuth();
  const [problems, setProblems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState<Record<string, any[]>>({});
  const { t } = useTranslation();

  useEffect(() => {
    const fetchPostedProblems = async () => {
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/problems`);
        const userProblems = res.data.data.filter((p: any) => p.posterId === user?.id);
        setProblems(userProblems);

        // Fetch applications for each problem
        const appsData: Record<string, any[]> = {};
        for (const prob of userProblems) {
          const appRes = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/applications/problem/${prob.id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          appsData[prob.id] = appRes.data;
        }
        setApplications(appsData);

      } catch (error) {
        console.error('Failed to fetch data', error);
      } finally {
        setLoading(false);
      }
    };
    fetchPostedProblems();
  }, [token, user]);

  const handleUpdateCredits = async (problemId: string, creditCategory: string, creditValue: string) => {
    if (!creditCategory || !creditValue) {
      toast.error('Please provide both category and value');
      return;
    }
    try {
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/problems/${problemId}/credits`, 
        { creditCategory, creditValue: Number(creditValue) },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setProblems(prev => prev.map(p => p.id === problemId ? { ...p, creditCategory, creditValue: Number(creditValue) } : p));
      toast.success('Credit mapping updated');
    } catch (error) {
      toast.error('Failed to update credits');
    }
  };

  const handleReview = async (applicationId: string, status: string, problemId: string) => {
    try {
      await axios.patch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/applications/${applicationId}/review`, 
        { status },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      // Update local state
      setApplications(prev => ({
        ...prev,
        [problemId]: prev[problemId].map(app => app.id === applicationId ? { ...app, status } : app)
      }));
      toast.success(`Application ${status.toLowerCase()} successfully`);
    } catch (error) {
      toast.error('Review failed');
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">{t('common.loading')}</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">{t('review.title')}</h1>
      
      {problems.length === 0 ? (
        <p className="text-gray-500">{t('problems.noProblems')}</p>
      ) : (
        <div className="space-y-8">
          {problems.map(problem => (
            <div key={problem.id} className="bg-white dark:bg-gray-800 rounded-lg shadow border border-gray-200 dark:border-gray-700 p-6">
              <div className="flex justify-between items-start mb-4">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  <Link to={`/problems/${problem.id}`} className="hover:underline">
                    <TranslateBlock text={problem.title} />
                  </Link>
                </h2>
              </div>
              
              {user?.role === 'FACULTY' && (
                <div className="mb-6 p-4 bg-purple-50 dark:bg-purple-900/20 border border-purple-100 dark:border-purple-800 rounded-md">
                  <h3 className="text-sm font-medium text-purple-800 dark:text-purple-300 mb-2">NEP 2020 Credit Mapping</h3>
                  <div className="flex space-x-3 items-end">
                    <div>
                      <label className="block text-xs text-purple-700 dark:text-purple-400">Category</label>
                      <input 
                        type="text" 
                        placeholder="e.g. SEC" 
                        defaultValue={problem.creditCategory || ''}
                        id={`cat-${problem.id}`}
                        className="mt-1 block w-24 rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-purple-700 dark:text-purple-400">Credits</label>
                      <input 
                        type="number" 
                        placeholder="e.g. 2" 
                        defaultValue={problem.creditValue || ''}
                        id={`val-${problem.id}`}
                        className="mt-1 block w-20 rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500 sm:text-sm dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      />
                    </div>
                    <button 
                      onClick={() => handleUpdateCredits(problem.id, (document.getElementById(`cat-${problem.id}`) as HTMLInputElement).value, (document.getElementById(`val-${problem.id}`) as HTMLInputElement).value)}
                      className="px-3 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 text-sm font-medium shadow-sm"
                    >
                      Save Mapping
                    </button>
                  </div>
                  {problem.creditValue && (
                    <p className="mt-2 text-xs text-purple-600 dark:text-purple-400">
                      Currently mapped: {problem.creditValue} Credits ({problem.creditCategory})
                    </p>
                  )}
                </div>
              )}
              
              <div className="space-y-4">
                {applications[problem.id]?.length === 0 ? (
                  <p className="text-sm text-gray-500">{t('review.noApps')}</p>
                ) : (
                  applications[problem.id]?.map(app => (
                    <div key={app.id} className="border border-gray-200 dark:border-gray-600 rounded-md p-4 bg-gray-50 dark:bg-gray-700/50">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">Applicant: {app.proposer.email}</p>
                          <p className="text-xs text-gray-500 mt-1">Status: <span className="font-semibold">{app.status}</span></p>
                        </div>
                        <div className="flex flex-col items-end">
                           <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                             Match Score: {app.matchScore}%
                           </span>
                        </div>
                      </div>
                      <div className="mt-3">
                        <p className="text-sm text-gray-700 dark:text-gray-300">Proposal:</p>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-600">
                          {app.proposal}
                        </p>
                      </div>
                      
                      {app.status === 'PENDING' && (
                        <div className="mt-4 flex space-x-3">
                          <button onClick={() => handleReview(app.id, 'APPROVED', problem.id)} className="px-3 py-1.5 text-sm bg-green-600 text-white rounded hover:bg-green-700">{t('review.approve')}</button>
                          <button onClick={() => handleReview(app.id, 'REJECTED', problem.id)} className="px-3 py-1.5 text-sm bg-red-600 text-white rounded hover:bg-red-700">{t('review.reject')}</button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReviewDashboard;
