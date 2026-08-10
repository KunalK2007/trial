import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const AdminOutreachDashboard: React.FC = () => {
  const { token, user } = useAuth();
  const [stats, setStats] = useState<Record<string, any>>({});
  const [schemeStats, setSchemeStats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [outreachRes, schemeRes] = await Promise.all([
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/outreach-stats`, {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/scheme-stats`, {
            headers: { Authorization: `Bearer ${token}` }
          })
        ]);
        setStats(outreachRes.data);
        setSchemeStats(schemeRes.data);
      } catch (error) {
        console.error('Failed to fetch stats', error);
      } finally {
        setLoading(false);
      }
    };

    if (user?.role === 'ADMIN') {
      fetchStats();
    } else {
      setLoading(false);
    }
  }, [token, user]);

  if (user?.role !== 'ADMIN') {
    return <div className="p-8 text-center text-red-500">Access Denied. Admin only.</div>;
  }

  if (loading) return <div className="p-8 text-center text-gray-500">Loading stats...</div>;

  const tiers = ['Tier 1', 'Tier 2', 'Tier 3', 'Unknown'];
  const maxSignups = Math.max(...tiers.map(t => stats[t]?.signups || 0), 1);
  const maxProjects = Math.max(...tiers.map(t => stats[t]?.completedProjects || 0), 1);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Institution Outreach Dashboard</h1>
        <button onClick={() => window.print()} className="bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 px-4 py-2 rounded-md hover:bg-gray-50 text-sm font-medium shadow-sm">
          Export Report
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Signups Chart */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Total Signups by Tier</h2>
          <div className="space-y-4">
            {tiers.map(tier => (
              <div key={tier}>
                <div className="flex justify-between text-sm font-medium mb-1 dark:text-gray-300">
                  <span>{tier}</span>
                  <span>{stats[tier]?.signups || 0} users</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                  <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: `${((stats[tier]?.signups || 0) / maxSignups) * 100}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Projects Chart */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow border border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Completed Projects by Tier</h2>
          <div className="space-y-4">
            {tiers.map(tier => (
              <div key={tier}>
                <div className="flex justify-between text-sm font-medium mb-1 dark:text-gray-300">
                  <span>{tier}</span>
                  <span>{stats[tier]?.completedProjects || 0} projects</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                  <div className="bg-green-500 h-2.5 rounded-full" style={{ width: `${((stats[tier]?.completedProjects || 0) / maxProjects) * 100}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Summary Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden border border-gray-200 dark:border-gray-700">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">Detailed Participation Metrics</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Institution Tier</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Signups (Students & Faculty)</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Applications Submitted</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Projects Completed</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {tiers.map(tier => (
                <tr key={tier}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                    {tier}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {stats[tier]?.signups || 0}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {stats[tier]?.applications || 0}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                    {stats[tier]?.completedProjects || 0}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Scheme Analytics Section */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden border border-gray-200 dark:border-gray-700 mt-12">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
          <h3 className="text-lg font-medium text-gray-900 dark:text-white">Government Scheme Impact Analytics</h3>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {schemeStats.map(scheme => (
              <div key={scheme.id} className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
                <h4 className="font-semibold text-gray-900 dark:text-white mb-3 truncate">{scheme.name}</h4>
                <div className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
                  <div className="flex justify-between">
                    <span>Total Problems:</span>
                    <span className="font-medium text-gray-900 dark:text-white">{scheme.problemsCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Active Projects:</span>
                    <span className="font-medium text-gray-900 dark:text-white">{scheme.activeProjects}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Completed Projects:</span>
                    <span className="font-medium text-green-600 dark:text-green-400">{scheme.completedProjects}</span>
                  </div>
                </div>
              </div>
            ))}
            {schemeStats.length === 0 && (
              <p className="text-gray-500 text-sm">No scheme data available yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminOutreachDashboard;
