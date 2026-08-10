import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import TranslateBlock from '../components/TranslateBlock';

const InnovationPipeline: React.FC = () => {
  const { token, user } = useAuth();
  const { t } = useTranslation();
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState<string | null>(null);

  useEffect(() => {
    const fetchPipeline = async () => {
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/pipeline/queue`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setProjects(res.data);
      } catch (error) {
        console.error('Error fetching innovation pipeline:', error);
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchPipeline();
  }, [token]);

  const handleConnect = async (projectId: string) => {
    try {
      setConnecting(projectId);
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/pipeline/connect`, 
        { projectId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Interest expressed! The project team has been notified.');
      setProjects(projects.map(p => {
        if (p.id === projectId) {
          return { ...p, incubationConnections: [{ status: 'PENDING' }] };
        }
        return p;
      }));
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to express interest.');
    } finally {
      setConnecting(null);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500">{t('common.loading')}</div>;
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Innovation Pipeline</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            High-potential completed projects aligned with national innovation initiatives.
          </p>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 p-8 text-center rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <p className="text-gray-500 dark:text-gray-400">No high-potential projects in the pipeline yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map(project => {
            const hasExpressedInterest = project.incubationConnections?.length > 0;
            return (
              <div key={project.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-5 flex flex-col h-full hover:shadow-md transition-shadow">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2 line-clamp-2">
                    <TranslateBlock text={project.problem?.title || 'Unknown Project'} />
                  </h3>
                  
                  {project.nationalPrograms && project.nationalPrograms.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {project.nationalPrograms.map((prog: any) => (
                        <span key={prog.id} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                          {prog.name}
                        </span>
                      ))}
                    </div>
                  )}

                  <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-3 mb-4">
                    <TranslateBlock text={project.problem?.description || ''} />
                  </p>
                </div>
                
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 flex flex-col gap-3">
                  <Link
                    to={`/workspace/${project.id}`}
                    className="text-center w-full px-4 py-2 text-sm font-medium text-purple-600 bg-purple-50 hover:bg-purple-100 dark:text-purple-400 dark:bg-purple-900/30 dark:hover:bg-purple-900/50 rounded-md transition-colors"
                  >
                    View Project Details
                  </Link>
                  
                  {user?.role === 'INDUSTRY' && (
                    <button
                      onClick={() => handleConnect(project.id)}
                      disabled={hasExpressedInterest || connecting === project.id}
                      className={`w-full px-4 py-2 text-sm font-medium text-white rounded-md transition-colors ${
                        hasExpressedInterest 
                          ? 'bg-green-500 cursor-not-allowed'
                          : 'bg-purple-600 hover:bg-purple-700'
                      }`}
                    >
                      {connecting === project.id 
                        ? 'Sending...' 
                        : hasExpressedInterest 
                          ? 'Interest Expressed ✓' 
                          : 'Express Interest'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default InnovationPipeline;
