import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-hot-toast';

interface CreditRule {
  id: string;
  category: string;
  value: number;
  qualifyingCriteria: string;
}

const CreditFramework: React.FC = () => {
  const { token } = useAuth();
  const [rules, setRules] = useState<CreditRule[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [category, setCategory] = useState('SEC');
  const [value, setValue] = useState(2);
  const [qualifyingCriteria, setQualifyingCriteria] = useState('');

  const fetchRules = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/credits/rules`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRules(res.data);
    } catch (error) {
      console.error('Failed to fetch credit rules', error);
      toast.error('Failed to load credit rules');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/credits/rules`, 
        { category, value, qualifyingCriteria },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Credit rule created successfully');
      setQualifyingCriteria('');
      fetchRules();
    } catch (error) {
      toast.error('Failed to create credit rule');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this rule?')) return;
    try {
      await axios.delete(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/credits/rules/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Rule deleted');
      fetchRules();
    } catch (error) {
      toast.error('Failed to delete rule');
    }
  };

  if (loading) return <div>Loading framework...</div>;

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Add Credit Rule</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Category</label>
              <select 
                value={category} 
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
              >
                <option value="SEC">Skill Enhancement Course (SEC)</option>
                <option value="AEC">Ability Enhancement Course (AEC)</option>
                <option value="VAC">Value Addition Course (VAC)</option>
                <option value="MDC">Multidisciplinary Course (MDC)</option>
                <option value="INT">Internship / Apprenticeship</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Credit Value</label>
              <input 
                type="number" 
                min="1" max="10" 
                value={value} 
                onChange={(e) => setValue(Number(e.target.value))}
                className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Qualifying Criteria Description</label>
            <input 
              type="text" 
              value={qualifyingCriteria} 
              onChange={(e) => setQualifyingCriteria(e.target.value)}
              placeholder="e.g. Completing a Level-2 project with a passing evaluation"
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-purple-500 focus:ring-purple-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white sm:text-sm"
              required
            />
          </div>
          <button type="submit" className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 text-sm font-medium shadow-sm">
            Add Rule
          </button>
        </form>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">Active Credit Rules</h3>
        </div>
        <ul className="divide-y divide-gray-200 dark:divide-gray-700">
          {rules.length === 0 ? (
            <li className="px-6 py-4 text-gray-500 dark:text-gray-400">No rules defined for your institution.</li>
          ) : rules.map(rule => (
            <li key={rule.id} className="px-6 py-4 flex justify-between items-center">
              <div>
                <p className="font-medium text-gray-900 dark:text-white">{rule.category} — {rule.value} Credits</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{rule.qualifyingCriteria}</p>
              </div>
              <button onClick={() => handleDelete(rule.id)} className="text-red-600 hover:text-red-900 text-sm font-medium">Delete</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default CreditFramework;
