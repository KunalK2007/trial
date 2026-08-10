import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-hot-toast';

interface PostProblemModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const PostProblemModal: React.FC<PostProblemModalProps> = ({ isOpen, onClose }) => {
  const { token, user } = useAuth();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [domain, setDomain] = useState('');
  const [difficulty, setDifficulty] = useState('Beginner');
  const [participationType, setParticipationType] = useState('TEAM');
  const [deadline, setDeadline] = useState('');
  
  // CSR Fields
  const [isCsrEligible, setIsCsrEligible] = useState(false);
  const [csrCategory, setCsrCategory] = useState('');
  const [csrBudget, setCsrBudget] = useState('');

  const [programs, setPrograms] = useState<any[]>([]);
  const [selectedPrograms, setSelectedPrograms] = useState<string[]>([]);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/pipeline/programs`, {
        headers: { Authorization: `Bearer ${token}` }
      }).then(res => {
        setPrograms(res.data);
      }).catch(console.error);
    }
  }, [isOpen, token]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/problems`, {
        title,
        description,
        domain,
        difficulty,
        participationType,
        deadline,
        requiredSkills: [],
        sdgTags: [],
        attachments: [],
        programIds: selectedPrograms,
        isCsrEligible,
        csrCategory: isCsrEligible ? csrCategory : undefined,
        csrBudget: isCsrEligible ? Number(csrBudget) : undefined
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success('Problem posted successfully!');
      onClose();
      // Optionally reload the page or trigger a refresh
      window.location.reload();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to post problem');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
        <div className="fixed inset-0 transition-opacity bg-gray-500 bg-opacity-75" onClick={onClose} />
        
        <div className="relative inline-block w-full max-w-2xl px-4 pt-5 pb-4 overflow-hidden text-left align-bottom transition-all transform bg-white dark:bg-gray-800 rounded-lg shadow-xl sm:my-8 sm:align-middle sm:p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium leading-6 text-gray-900 dark:text-white">Post a New Problem</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-500">
              <span className="sr-only">Close</span>
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Title</label>
              <input type="text" required value={title} onChange={e => setTitle(e.target.value)} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
              <textarea required rows={4} value={description} onChange={e => setDescription(e.target.value)} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white"></textarea>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Domain</label>
                <input type="text" required value={domain} onChange={e => setDomain(e.target.value)} placeholder="e.g. Fintech, Healthcare" className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Difficulty</label>
                <select value={difficulty} onChange={e => setDifficulty(e.target.value)} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Participation Type</label>
                <select value={participationType} onChange={e => setParticipationType(e.target.value)} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                  <option value="INDIVIDUAL">Individual</option>
                  <option value="TEAM">Team</option>
                  <option value="CROSS_INSTITUTION">Cross-Institution Team</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Deadline</label>
                <input type="date" required value={deadline} onChange={e => setDeadline(e.target.value)} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white" />
              </div>
            </div>
            
            <div className="mt-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">National Program Alignment (Optional)</label>
              <div className="grid grid-cols-2 gap-2">
                {programs.map(prog => (
                  <label key={prog.id} className="flex items-center space-x-2 text-sm text-gray-700 dark:text-gray-300">
                    <input
                      type="checkbox"
                      checked={selectedPrograms.includes(prog.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedPrograms([...selectedPrograms, prog.id]);
                        } else {
                          setSelectedPrograms(selectedPrograms.filter(id => id !== prog.id));
                        }
                      }}
                      className="h-4 w-4 text-purple-600 border-gray-300 rounded"
                    />
                    <span>{prog.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {user?.role === 'INDUSTRY' && (
              <div className="mt-6 border-t border-gray-200 dark:border-gray-700 pt-4">
                <div className="flex items-center mb-4">
                  <input
                    id="csrEligible"
                    type="checkbox"
                    checked={isCsrEligible}
                    onChange={e => setIsCsrEligible(e.target.checked)}
                    className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
                  />
                  <label htmlFor="csrEligible" className="ml-2 block text-sm text-gray-900 dark:text-white font-medium">
                    This problem is CSR-Eligible
                  </label>
                </div>
                
                {isCsrEligible && (
                  <div className="grid grid-cols-2 gap-4 bg-gray-50 dark:bg-gray-900 p-4 rounded-md border border-gray-200 dark:border-gray-700">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">CSR Category</label>
                      <select required={isCsrEligible} value={csrCategory} onChange={e => setCsrCategory(e.target.value)} className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                        <option value="">Select Category</option>
                        <option value="Education">Education</option>
                        <option value="Environment">Environment</option>
                        <option value="Health">Health</option>
                        <option value="Rural Development">Rural Development</option>
                        <option value="Women Empowerment">Women Empowerment</option>
                        <option value="Arts and Culture">Arts and Culture</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">CSR Budget (INR)</label>
                      <input type="number" min="0" required={isCsrEligible} value={csrBudget} onChange={e => setCsrBudget(e.target.value)} placeholder="e.g. 500000" className="mt-1 block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white" />
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="mt-5 sm:mt-6 sm:flex sm:flex-row-reverse">
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-purple-600 text-base font-medium text-white hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 sm:ml-3 sm:w-auto sm:text-sm"
              >
                {loading ? 'Posting...' : 'Post Problem'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm dark:bg-gray-700 dark:text-gray-200 dark:border-gray-600 dark:hover:bg-gray-600"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default PostProblemModal;
