import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../../App';
import { Button } from '@/components/ui/button';
import { FileText, Clock, AlertCircle, Plus } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { API } from '../../App';
import Navbar from '../../components/Navbar';
import { format, differenceInDays } from 'date-fns';

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [licenses, setLicenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [trialLicense, setTrialLicense] = useState(null);

  useEffect(() => {
    loadLicenses();
  }, []);

  const loadLicenses = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await axios.get(`${API}/licenses/my`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLicenses(response.data);
      
      // Find active trial
      const trial = response.data.find(l => l.status === 'trial' && l.is_trial);
      setTrialLicense(trial);
    } catch (error) {
      toast.error('Failed to load licenses');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      active: 'badge-success',
      trial: 'badge-info',
      pending: 'badge-warning',
      expired: 'badge-danger',
      rejected: 'badge-danger'
    };
    return `badge ${styles[status] || 'badge-info'}`;
  };

  const activeLicenses = licenses.filter(l => l.status === 'active' || l.status === 'trial');
  const pendingLicenses = licenses.filter(l => l.status === 'pending');

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2" data-testid="dashboard-title">Welcome back, {user?.name}!</h1>
          <p className="text-gray-600">Manage your licenses and monitor your usage</p>
        </div>

        {/* Trial Banner */}
        {trialLicense && (
          <div className="glass-card p-6 mb-8 border-2 border-[#197560] animate-fade-in" data-testid="trial-banner">
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-4">
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-[#197560] to-[#1a9276] flex items-center justify-center">
                  <Clock className="text-white" size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900 mb-1">Free Trial Active</h3>
                  <p className="text-gray-600 mb-2">
                    Your {trialLicense.plan_name} trial ends on {format(new Date(trialLicense.end_date), 'MMM dd, yyyy')}
                  </p>
                  <p className="text-sm font-semibold" style={{ color: '#197560' }}>
                    {differenceInDays(new Date(trialLicense.end_date), new Date())} days remaining
                  </p>
                </div>
              </div>
              <Button
                onClick={() => navigate('/pricing')}
                className="bg-[#197560] hover:bg-[#145a4a]"
                data-testid="upgrade-now-btn"
              >
                Upgrade Now
              </Button>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <div className="glass-card p-6 hover-lift" data-testid="stat-active-licenses">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-[#197560] to-[#1a9276] flex items-center justify-center">
                <FileText className="text-white" size={24} />
              </div>
              <span className="text-3xl font-bold" style={{ color: '#197560' }}>{activeLicenses.length}</span>
            </div>
            <h3 className="text-gray-900 font-semibold mb-1">Active Licenses</h3>
            <p className="text-sm text-gray-600">Currently active and working</p>
          </div>

          <div className="glass-card p-6 hover-lift" data-testid="stat-pending-licenses">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center">
                <Clock className="text-white" size={24} />
              </div>
              <span className="text-3xl font-bold text-orange-600">{pendingLicenses.length}</span>
            </div>
            <h3 className="text-gray-900 font-semibold mb-1">Pending Approval</h3>
            <p className="text-sm text-gray-600">Awaiting admin approval</p>
          </div>

          <div className="glass-card p-6 hover-lift" data-testid="stat-total-licenses">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                <AlertCircle className="text-white" size={24} />
              </div>
              <span className="text-3xl font-bold text-blue-600">{licenses.length}</span>
            </div>
            <h3 className="text-gray-900 font-semibold mb-1">Total Licenses</h3>
            <p className="text-sm text-gray-600">All time license requests</p>
          </div>
        </div>

        {/* Recent Licenses */}
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Recent Licenses</h2>
            <Button
              onClick={() => navigate('/request-license')}
              className="bg-[#197560] hover:bg-[#145a4a]"
              data-testid="request-new-license-btn"
            >
              <Plus className="mr-2" size={18} />
              Request New License
            </Button>
          </div>

          {loading ? (
            <div className="text-center py-8">
              <p className="text-gray-600">Loading licenses...</p>
            </div>
          ) : licenses.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-600 mb-4">No licenses yet</p>
              <Button
                onClick={() => navigate('/request-license')}
                className="bg-[#197560] hover:bg-[#145a4a]"
              >
                Request Your First License
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {licenses.slice(0, 5).map((license) => (
                <div
                  key={license.id}
                  onClick={() => navigate(`/licenses/${license.id}`)}
                  className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200 hover:border-[#197560] cursor-pointer transition-all hover:shadow-md"
                  data-testid={`license-item-${license.id}`}
                >
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="font-semibold text-gray-900">{license.plan_name} Plan</h3>
                      <span className={getStatusBadge(license.status)}>{license.status}</span>
                    </div>
                    <p className="text-sm text-gray-600 font-mono">{license.license_key}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Devices: {license.devices_count} / {license.max_devices}
                    </p>
                  </div>
                  <div className="text-right">
                    {license.end_date && (
                      <p className="text-sm text-gray-600">Expires: {format(new Date(license.end_date), 'MMM dd, yyyy')}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {licenses.length > 5 && (
            <div className="mt-4 text-center">
              <Button
                variant="outline"
                onClick={() => navigate('/licenses')}
                className="border-[#197560] text-[#197560] hover:bg-[#197560] hover:text-white"
              >
                View All Licenses
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
