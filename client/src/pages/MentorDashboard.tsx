import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import TranslateBlock from '../components/TranslateBlock';

const MentorDashboard: React.FC = () => {
  const { token } = useAuth();
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/projects`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        // Fetch progress for each project
        const projectsWithHealth = await Promise.all(res.data.data.map(async (p: any) => {
          const progRes = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/projects/${p.id}/progress`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          return { ...p, health: progRes.data.health, progress: progRes.data.progress };
        }));

        setProjects(projectsWithHealth);
      } catch (error) {
        console.error('Failed to fetch projects', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProjects();
  }, [token]);

  const getHealthBadge = (health: string) => {
    switch (health) {
      case 'On Track': return 'bg-green-100 text-green-800';
      case 'At Risk': return 'bg-yellow-100 text-yellow-800';
      case 'Stalled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">{t('common.loading')}</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">{t('mentor.title')}</h1>
      <p className="text-gray-600 dark:text-gray-300">Overview of your assigned projects and their current health status.</p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map(project => (
          <div key={project.id} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white line-clamp-1">
                <TranslateBlock text={project.problem.title} />
              </h3>
            </div>
            
            <div className="space-y-3 mb-6 text-sm text-gray-600 dark:text-gray-400">
              <p>Team Lead: {project.application?.proposer?.email}</p>
              
              <div className="flex items-center justify-between">
                <span>Health Status:</span>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getHealthBadge(project.health)}`}>
                  {project.health}
                </span>
              </div>
              
              <div>
                <div className="flex justify-between mb-1">
                  <span>Progress</span>
                  <span>{project.progress}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 dark:bg-gray-700">
                  <div className="bg-purple-600 h-2 rounded-full" style={{ width: `${project.progress}%` }}></div>
                </div>
              </div>
            </div>

            <Link to={`/workspace/${project.id}`} className="w-full flex justify-center items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-purple-600 hover:bg-purple-700 focus:outline-none">
              Open Workspace
            </Link>
          </div>
        ))}
        
        {projects.length === 0 && (
          <div className="col-span-full text-center p-8 bg-gray-50 dark:bg-gray-800 rounded-lg border border-dashed border-gray-300 dark:border-gray-700">
            <p className="text-gray-500">{t('mentor.noProjects')}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MentorDashboard;
