import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import LanguageSwitcher from '../components/LanguageSwitcher';
import { useTranslation } from 'react-i18next';
import TranslateBlock from '../components/TranslateBlock';

const Showcase: React.FC = () => {
  const [projects, setProjects] = useState<any[]>([]);
  const [schemes, setSchemes] = useState<any[]>([]);
  const [schemeFilter, setSchemeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();

  useEffect(() => {
    const fetchShowcaseAndSchemes = async () => {
      try {
        const [showcaseRes, schemesRes] = await Promise.all([
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/showcase`, {
            params: { schemeId: schemeFilter || undefined }
          }),
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/schemes`)
        ]);
        
        // Handle pagination response vs plain array
        if (showcaseRes.data.data) {
          setProjects(showcaseRes.data.data);
        } else {
          setProjects(showcaseRes.data);
        }
        
        setSchemes(schemesRes.data);
      } catch (error) {
        console.error('Failed to fetch data', error);
      } finally {
        setLoading(false);
      }
    };
    fetchShowcaseAndSchemes();
  }, [schemeFilter]);

  const handleUpvote = async (id: string) => {
    try {
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/showcase/${id}/upvote`);
      setProjects(prev => prev.map(p => p.id === id ? { ...p, upvotes: p.upvotes + 1 } : p));
    } catch (error) {
      console.error(error);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">{t('common.loading')}</div>;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Public Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <h1 className="text-xl font-bold text-purple-600 dark:text-purple-400">{t('showcase.title')}</h1>
            <div className="flex space-x-4 items-center">
              <LanguageSwitcher />
              <Link to="/login" className="text-gray-500 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white px-3 py-2 rounded-md text-sm font-medium">{t('auth.loginLink')}</Link>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
            {t('showcase.subtitle')}
          </h2>
          <p className="mt-4 max-w-2xl text-xl text-gray-500 dark:text-gray-400 mx-auto">
            {t('showcase.description')}
          </p>
        </div>

        {/* Filters */}
        <div className="mb-12 flex justify-center">
          <div className="w-full max-w-xs">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 text-center">Government Scheme Impact</label>
            <select
              value={schemeFilter}
              onChange={(e) => setSchemeFilter(e.target.value)}
              className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm rounded-md dark:bg-gray-800 dark:border-gray-700 dark:text-white"
            >
              <option value="">All Schemes</option>
              {schemes.map(s => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Spotlight Section */}
        {projects.filter(p => p.institutionTier === 'Tier 2' || p.institutionTier === 'Tier 3').length > 0 && (
          <div className="mb-20">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 border-b-2 border-purple-200 dark:border-purple-800 pb-2 inline-block">
              Spotlight: Innovation Beyond the Metros
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {projects.filter(p => p.institutionTier === 'Tier 2' || p.institutionTier === 'Tier 3').map(project => (
                <ProjectCard key={project.id} project={project} handleUpvote={handleUpvote} t={t} />
              ))}
            </div>
          </div>
        )}

        {/* General Showcase */}
        <div>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">General Showcase</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {projects.filter(p => p.institutionTier !== 'Tier 2' && p.institutionTier !== 'Tier 3').map(project => (
              <ProjectCard key={project.id} project={project} handleUpvote={handleUpvote} t={t} />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

// Extracted ProjectCard component for reuse
const ProjectCard = ({ project, handleUpvote, t }: { project: any, handleUpvote: (id: string) => void, t: any }) => {
  let avgRating = 0;
  if (project.evaluations?.length > 0) {
    const total = project.evaluations.reduce((sum: number, ev: any) => sum + ev.innovationScore + ev.technicalScore + ev.applicabilityScore, 0);
    avgRating = total / project.evaluations.length;
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden hover:shadow-lg transition flex flex-col border border-gray-100 dark:border-gray-700">
      <div className="p-6 flex-1">
        <div className="flex justify-between items-start mb-2">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
            {project.problem?.domain}
          </span>
          <span className="flex items-center text-yellow-500 font-bold text-sm">
            ★ {avgRating.toFixed(1)}/15
          </span>
        </div>
        {project.institutionTier && project.institutionTier !== 'Tier 1' && (
           <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200 mb-2">
             {project.institutionTier} Institution
           </span>
        )}
        <h3 className="mt-2 text-xl font-bold text-gray-900 dark:text-white mb-2">
          <TranslateBlock text={project.problem?.title || ''} />
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 line-clamp-3">
          {t('showcase.teamLead')}: {project.application?.proposer?.email}
        </p>
        
        {project.demoVideoUrl && (
          <a href={project.demoVideoUrl} target="_blank" rel="noreferrer" className="text-purple-600 hover:text-purple-500 text-sm font-medium flex items-center mb-4">
            <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" /></svg>
            {t('showcase.watchDemo')}
          </a>
        )}

        <div className="mt-auto pt-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center">
          <button onClick={() => handleUpvote(project.id)} className="flex items-center text-gray-500 hover:text-purple-600 dark:text-gray-400 dark:hover:text-purple-400">
            <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" /></svg>
            {project.upvotes}
          </button>
          {project.impactRecords?.length > 0 && (
            <span className="text-xs text-green-600 font-medium">{t('showcase.verifiedImpact')}</span>
          )}
        </div>
      </div>
    </div>
  );
};


export default Showcase;
