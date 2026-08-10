import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import TranslateBlock from '../components/TranslateBlock';

const ProblemDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [problem, setProblem] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { user, token } = useAuth();
  const [applying, setApplying] = useState(false);
  const [proposal, setProposal] = useState('');
  const { t } = useTranslation();
  
  // Skill Gap state
  const [_studentSkills, setStudentSkills] = useState<string[]>([]);
  const [skillGaps, setSkillGaps] = useState<string[]>([]);
  const [_gapAnalysis, _setGapAnalysis] = useState<any>(null);

  useEffect(() => {
    const fetchProblem = async () => {
      try {
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/problems/${id}`);
        setProblem(res.data);
        
        // Mock fetch student profile skills (in real app, use an endpoint)
        if (user?.role === 'STUDENT') {
           // We will just mock it here or you could fetch the real profile
           const mockStudentSkills = ['HTML', 'CSS', 'JavaScript'];
           setStudentSkills(mockStudentSkills);
           
           const reqSkills = res.data.requiredSkills || [];
           const gaps = reqSkills.filter((rs: string) => !mockStudentSkills.some(ss => ss.toLowerCase() === rs.toLowerCase()));
           setSkillGaps(gaps);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchProblem();
  }, [id, user]);

  const handleApply = async () => {
    try {
      setApplying(true);
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/applications/problem/${id}/apply`, 
        { proposal, teamMembers: [] },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('Application submitted successfully!');
    } catch (error) {
      alert('Failed to submit application');
    } finally {
      setApplying(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">{t('common.loading')}</div>;
  if (!problem) return <div className="p-8 text-center text-red-500">{t('common.noData')}</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-8">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              <TranslateBlock text={problem.title} />
            </h1>
            <div className="mt-2 flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
              <span>{t('problems.domain')}: {problem.domain}</span>
              <span>•</span>
              <span>{t('problems.difficulty')}: {problem.difficulty}</span>
              {problem.verifiedBadge && (
                <>
                  <span>•</span>
                  <span className="text-green-600 font-medium">{t('problems.verifiedPoster')}</span>
                </>
              )}
            </div>
          </div>
          {problem.fundingAmount && (
            <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-2 rounded-lg shadow-sm text-center">
              <span className="block text-xs font-semibold uppercase tracking-wider">Sponsored Bounty</span>
              <span className="block text-2xl font-bold">₹{problem.fundingAmount}</span>
            </div>
          )}
        </div>

        <div className="prose dark:prose-invert max-w-none mb-8">
          <h3 className="text-xl font-semibold mb-2 text-gray-800 dark:text-gray-200">{t('problems.description')}</h3>
          <p className="whitespace-pre-wrap text-gray-600 dark:text-gray-300">
            <TranslateBlock text={problem.description} />
          </p>
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8 border-t border-gray-200 dark:border-gray-700 pt-8">
          <div>
            <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">{t('problems.requiredSkills')}</h4>
            <div className="flex flex-wrap gap-2">
              {problem.requiredSkills?.map((skill: string, i: number) => (
                <span key={i} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200">
                  {skill}
                </span>
              ))}
            </div>
            
            {user?.role === 'STUDENT' && skillGaps.length > 0 && (
              <div className="mt-6 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 p-4 rounded-lg">
                <h5 className="text-sm font-semibold text-yellow-800 dark:text-yellow-400 mb-2">{t('problems.skillGapTitle')}</h5>
                <p className="text-xs text-yellow-700 dark:text-yellow-500 mb-3">{t('problems.missingSkills')}</p>
                <ul className="space-y-2">
                  {skillGaps.map((gap, i) => (
                    <li key={i} className="text-xs flex items-center justify-between">
                      <span className="font-medium text-gray-800 dark:text-gray-200">{gap}</span>
                      <a href={`https://www.youtube.com/results?search_query=${gap}+tutorial`} target="_blank" rel="noreferrer" className="text-purple-600 hover:underline">Learn &rarr;</a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            
          </div>
          <div>
            <h4 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-2">{t('problems.sdgTags')}</h4>
            <div className="flex flex-wrap gap-2">
              {problem.sdgTags?.map((tag: string, i: number) => (
                <span key={i} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        {user?.role === 'STUDENT' && (
          <div className="border-t border-gray-200 dark:border-gray-700 pt-8 mt-8">
            <h3 className="text-xl font-semibold mb-4 text-gray-800 dark:text-gray-200">{t('problems.applyTitle')}</h3>
            <textarea
              className="w-full rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500 sm:text-sm px-3 py-2 border dark:bg-gray-700 dark:border-gray-600 dark:text-white mb-4"
              rows={4}
              placeholder={t('problems.applyPlaceholder')}
              value={proposal}
              onChange={(e) => setProposal(e.target.value)}
            ></textarea>
            <button
              onClick={handleApply}
              disabled={applying || !proposal}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50"
            >
              {applying ? t('problems.submitting') : t('problems.submitApp')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default ProblemDetail;
