import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-hot-toast';

interface CreditAward {
  id: string;
  category: string;
  value: number;
  academicYear: string;
  semester: string;
  awardedAt: string;
  user: {
    email: string;
    studentProfile: {
      institution: string;
      department: string;
    }
  };
  project: {
    problem: {
      title: string;
    }
  };
}

const CreditReport: React.FC = () => {
  const { token } = useAuth();
  const [awards, setAwards] = useState<CreditAward[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAwards = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/credits/institution`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setAwards(res.data.data ? res.data.data : res.data); // Handle both flat and paginated if any
    } catch (error) {
      console.error('Failed to fetch credit report', error);
      toast.error('Failed to load credit report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAwards();
  }, [token]);

  const exportCSV = () => {
    const headers = ['Student Email', 'Department', 'Project Title', 'Category', 'Credits', 'Academic Year', 'Semester', 'Awarded Date'];
    const rows = awards.map(a => [
      a.user.email,
      a.user.studentProfile.department,
      `"${a.project.problem.title.replace(/"/g, '""')}"`,
      a.category,
      a.value,
      a.academicYear,
      a.semester,
      new Date(a.awardedAt).toLocaleDateString()
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(e => e.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'Credit_Report.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) return <div>Loading report...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Institution Credit Awards</h2>
        <button 
          onClick={exportCSV} 
          disabled={awards.length === 0}
          className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 text-sm font-medium shadow-sm"
        >
          Export CSV
        </button>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-700">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Student</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Project</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Category</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Credits</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Term</th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {awards.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-4 text-center text-gray-500 dark:text-gray-400">No credits awarded yet.</td>
              </tr>
            ) : awards.map(award => (
              <tr key={award.id}>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                  <div>{award.user.email}</div>
                  <div className="text-xs text-gray-500">{award.user.studentProfile.department}</div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400 line-clamp-2 max-w-xs">{award.project.problem.title}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">{award.category}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600 dark:text-green-400">+{award.value}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">{award.semester} {award.academicYear}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default CreditReport;
