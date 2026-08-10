import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import MyCredits from '../components/MyCredits';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import PostProblemModal from '../components/PostProblemModal';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'overview' | 'credits' | 'certificates'>('overview');
  const [abcId, setAbcId] = useState('');
  const [profile, setProfile] = useState<any>(null);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [isPostProblemOpen, setIsPostProblemOpen] = useState(false);
  const [csrYear, setCsrYear] = useState('');
  
  const [inclusionProfile, setInclusionProfile] = useState<any>(null);
  const [savingInclusion, setSavingInclusion] = useState(false);

  useEffect(() => {
    if (location.state?.digilockerCallback) {
      if (location.state.digilockerCallback === 'SUCCESS') {
        toast.success('Successfully connected to DigiLocker!');
      } else if (location.state.digilockerCallback === 'DENIED') {
        toast.error('DigiLocker connection cancelled.');
      } else if (location.state.digilockerCallback === 'FAILED') {
        toast.error(location.state.message || 'Simulated failure: Failed to connect to DigiLocker.');
      }
      
      // Clear state so it doesn't toast again on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  React.useEffect(() => {
    if (user?.role === 'STUDENT') {
      import('axios').then(axios => {
        axios.default.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/profile`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }).then(res => {
          setProfile(res.data);
        }).catch(err => console.error('Failed to fetch profile', err));

        axios.default.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/inclusion/profile`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }).then(res => {
          setInclusionProfile(res.data);
        }).catch(err => console.error('Failed to fetch inclusion profile', err));
      });
    }
  }, [user]);

  React.useEffect(() => {
    if (activeTab === 'certificates' && user?.role === 'STUDENT') {
      import('axios').then(axios => {
        axios.default.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/certificates`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        }).then(res => {
          setCertificates(res.data);
        }).catch(err => console.error('Failed to fetch certificates', err));
      });
    }
  }, [activeTab, user]);

  const handleLinkAbcId = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const axios = (await import('axios')).default;
      const res = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/profile/abc-id`, 
        { abcId },
        { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }
      );
      setProfile(res.data.profile);
      setAbcId('');
      alert('ABC ID linked successfully!');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to link ABC ID');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900 dark:text-white">Dashboard</h1>
        {['INDUSTRY', 'GOVERNMENT', 'FACULTY'].includes(user?.role || '') && (
          <button 
            onClick={() => setIsPostProblemOpen(true)}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md font-medium text-sm shadow-sm transition-colors"
          >
            Post a Problem
          </button>
        )}
      </div>

      <PostProblemModal isOpen={isPostProblemOpen} onClose={() => setIsPostProblemOpen(false)} />

      {user?.role === 'STUDENT' && (
        <div className="border-b border-gray-200 dark:border-gray-700">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('overview')}
              className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'overview'
                  ? 'border-purple-500 text-purple-600 dark:text-purple-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              {t('common.overview')}
            </button>
            <button
              onClick={() => setActiveTab('credits')}
              className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'credits'
                  ? 'border-purple-500 text-purple-600 dark:text-purple-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              {t('common.credits')}
            </button>
            <button
              onClick={() => setActiveTab('certificates')}
              className={`whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'certificates'
                  ? 'border-purple-500 text-purple-600 dark:text-purple-400'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
              }`}
            >
              {t('common.certificates')}
            </button>
          </nav>
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{t('common.welcome')}, {user?.email}</h2>
            <div className="flex items-center space-x-4 mt-4">
              <span className="px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200">
                {t(`auth.${user?.role?.toLowerCase()}`)}
              </span>
              <span className="text-gray-600 dark:text-gray-300 font-medium">
                ⭐ {user?.points || 0} {t('common.points')}
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <p className="text-gray-600 dark:text-gray-300">
              {t('common.loginAs')} <strong>{user?.role}</strong>. {t('common.status')}: <strong>{user?.status}</strong>.
            </p>
            {user?.status === 'PENDING' && (
              <div className="mt-4 p-4 bg-yellow-50 border-l-4 border-yellow-400 text-yellow-700">
                <p>{t('common.pendingApproval')}</p>
              </div>
            )}
          </div>

          {user?.role === 'INDUSTRY' && (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">CSR Compliance Summary</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                Generate and download a CSV report of your CSR-eligible problems and funding across the selected financial year.
                <br />
                <span className="italic text-xs mt-1 block">* Disclaimer: For reference only. Please consult your compliance team for official CSR filing.</span>
              </p>
              
              <div className="flex items-end gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Financial Year</label>
                  <select 
                    value={csrYear} 
                    onChange={e => setCsrYear(e.target.value)}
                    className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="">Current FY</option>
                    <option value="2026">2026-27</option>
                    <option value="2025">2025-26</option>
                    <option value="2024">2024-25</option>
                  </select>
                </div>
                <button
                  onClick={async () => {
                    try {
                      const axios = (await import('axios')).default;
                      const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/csr/report`, {
                        params: { year: csrYear || undefined },
                        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
                        responseType: 'blob'
                      });
                      
                      const url = window.URL.createObjectURL(new Blob([res.data]));
                      const link = document.createElement('a');
                      link.href = url;
                      link.setAttribute('download', `CSR_Compliance_Report_${csrYear || 'Current'}.csv`);
                      document.body.appendChild(link);
                      link.click();
                      link.remove();
                    } catch (error: any) {
                      toast.error('Failed to generate report. Make sure you have CSR-eligible problems posted.');
                    }
                  }}
                  className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-md font-medium text-sm shadow-sm transition-colors"
                >
                  Download Report (CSV)
                </button>
              </div>
            </div>
          )}

          {user?.role === 'STUDENT' && profile && (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
              <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Academic Bank of Credits</h2>
              {!profile.abcIdVerified ? (
                <form onSubmit={handleLinkAbcId} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Enter 12-digit ABC ID"
                    value={abcId}
                    onChange={(e) => setAbcId(e.target.value.replace(/\D/g, '').slice(0, 12))}
                    className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    disabled={abcId.length !== 12}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    {t('common.linkAbcId')}
                  </button>
                </form>
              ) : (
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {t('common.abcId')} linked: <strong className="text-gray-900 dark:text-white">{profile.abcId.replace(/(\d{4})(\d{4})(\d{4})/, '$1-$2-$3')}</strong>
                  </p>
                </div>
              )}
            </div>
          )}

          {user?.role === 'STUDENT' && inclusionProfile && (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 mt-6">
              <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Inclusion Profile (Voluntary)</h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                <strong>Privacy Note:</strong> This data is entirely voluntary and is used <em>strictly for aggregate reporting</em>. It is completely hidden from problem-posters and reviewers, and will never be attached to your individual profile during the application process.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Gender</label>
                  <select 
                    value={inclusionProfile.gender}
                    onChange={(e) => setInclusionProfile({ ...inclusionProfile, gender: e.target.value })}
                    className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Background</label>
                  <select 
                    value={inclusionProfile.ruralBackground}
                    onChange={(e) => setInclusionProfile({ ...inclusionProfile, ruralBackground: e.target.value })}
                    className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                    <option value="RURAL">Rural</option>
                    <option value="URBAN">Urban</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
                  <select 
                    value={inclusionProfile.category}
                    onChange={(e) => setInclusionProfile({ ...inclusionProfile, category: e.target.value })}
                    className="block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-purple-500 focus:border-purple-500 sm:text-sm rounded-md dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                  >
                    <option value="PREFER_NOT_TO_SAY">Prefer not to say</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                    <option value="OBC">OBC</option>
                    <option value="EWS">EWS</option>
                    <option value="GENERAL">General</option>
                  </select>
                </div>
              </div>
              <div className="mt-6 flex justify-end">
                <button
                  disabled={savingInclusion}
                  onClick={async () => {
                    setSavingInclusion(true);
                    try {
                      const axios = (await import('axios')).default;
                      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/inclusion/profile`, inclusionProfile, {
                        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
                      });
                      toast.success('Inclusion profile updated anonymously.');
                    } catch (error) {
                      toast.error('Failed to update inclusion profile.');
                    } finally {
                      setSavingInclusion(false);
                    }
                  }}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md font-medium text-sm shadow-sm transition-colors disabled:opacity-50"
                >
                  {savingInclusion ? 'Saving...' : 'Save Demographics'}
                </button>
              </div>
            </div>
          )}

          {user?.role === 'STUDENT' && profile && (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-medium text-gray-900 dark:text-white">{t('common.digilocker')}</h2>
                {profile.digilockerStatus === 'CONNECTED' && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                    {t('common.connected')}
                  </span>
                )}
                {profile.digilockerStatus === 'EXPIRED' && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
                    {t('common.expired')}
                  </span>
                )}
                {profile.digilockerStatus === 'NOT_CONNECTED' && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200">
                    {t('common.notConnected')}
                  </span>
                )}
              </div>
              
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                {t('common.digilockerDesc')}
              </p>

              {profile.digilockerStatus !== 'CONNECTED' ? (
                <button
                  onClick={async () => {
                    try {
                      const axios = (await import('axios')).default;
                      const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/digilocker/connect`, {
                        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
                      });
                      window.location.href = res.data.url;
                    } catch (error) {
                      import('react-hot-toast').then(({ toast }) => toast.error('Failed to initiate connection'));
                    }
                  }}
                  className="inline-flex justify-center rounded-md border border-transparent bg-blue-600 py-2 px-4 text-sm font-medium text-white shadow-sm hover:bg-blue-700"
                >
                  {profile.digilockerStatus === 'EXPIRED' ? t('common.reconnectDigilocker') : t('common.connectDigilocker')}
                </button>
              ) : (
                <div className="space-y-4">
                  <p className="text-sm text-gray-600 dark:text-gray-300">{t('common.digilockerSuccess')}</p>
                  <button
                    onClick={async () => {
                      try {
                        const axios = (await import('axios')).default;
                        const { toast } = await import('react-hot-toast');
                        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/digilocker/documents`, {
                          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
                        });
                        console.log('Fetched documents:', res.data);
                        toast.success(`Fetched ${res.data.length} documents from DigiLocker! (See console)`);
                      } catch (error) {
                        import('react-hot-toast').then(({ toast }) => toast.error('Failed to pull documents'));
                      }
                    }}
                    className="inline-flex justify-center rounded-md border border-gray-300 bg-white dark:bg-gray-700 py-2 px-4 text-sm font-medium text-gray-700 dark:text-gray-200 shadow-sm hover:bg-gray-50 dark:hover:bg-gray-600"
                  >
                    {t('common.pullDocs')}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'credits' && user?.role === 'STUDENT' && (
        <MyCredits />
      )}

      {activeTab === 'certificates' && user?.role === 'STUDENT' && (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
          <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-6">{t('common.certificates')}</h2>
          {certificates.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400">{t('common.noData')}</p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {certificates.map(cert => (
                <div key={cert.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-5 flex flex-col justify-between">
                  <div>
                    <h3 className="text-md font-bold text-gray-900 dark:text-white mb-1">{cert.project?.problem?.title || 'Unknown Project'}</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Issued: {new Date(cert.issuedAt).toLocaleDateString()}</p>
                    <p className="text-xs text-gray-400 dark:text-gray-500 break-all mb-4">Hash: {cert.verificationHash}</p>
                  </div>
                  
                  <div className="flex items-center justify-between border-t border-gray-100 dark:border-gray-700 pt-4 mt-auto">
                    {cert.digilockerStatus === 'PUSHED' ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                        <svg className="-ml-0.5 mr-1.5 h-3 w-3 text-green-600 dark:text-green-400" fill="currentColor" viewBox="0 0 8 8">
                          <circle cx="4" cy="4" r="3" />
                        </svg>
                        {t('common.pushedToDigilocker')}
                      </span>
                    ) : (
                      <button
                        onClick={async () => {
                          if (profile?.digilockerStatus !== 'CONNECTED') {
                            toast.error('Connect DigiLocker first!');
                            return;
                          }
                          try {
                            const axios = (await import('axios')).default;
                            await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/digilocker/certificates/${cert.id}/push`, {}, {
                              headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
                            });
                            toast.success('Certificate pushed to DigiLocker!');
                            setCertificates(prev => prev.map(c => c.id === cert.id ? { ...c, digilockerStatus: 'PUSHED' } : c));
                          } catch (error: any) {
                            toast.error(error.response?.data?.message || 'Failed to push certificate');
                            setCertificates(prev => prev.map(c => c.id === cert.id ? { ...c, digilockerStatus: 'FAILED' } : c));
                          }
                        }}
                        className="inline-flex items-center px-3 py-1.5 border border-transparent text-xs font-medium rounded text-blue-700 bg-blue-100 hover:bg-blue-200 dark:bg-blue-900 dark:text-blue-200 dark:hover:bg-blue-800"
                      >
                        {t('common.pushToDigilocker')}
                      </button>
                    )}
                    {cert.digilockerStatus === 'FAILED' && (
                      <span className="text-xs text-red-600 ml-2">{t('common.pushFailed')}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
