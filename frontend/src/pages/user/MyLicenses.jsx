import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FileText, Search, Filter } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { API } from '../../App';
import Navbar from '../../components/Navbar';
import { format } from 'date-fns';

const MyLicenses = () => {
  const navigate = useNavigate();
  const [licenses, setLicenses] = useState([]);
  const [filteredLicenses, setFilteredLicenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    loadLicenses();
  }, []);

  useEffect(() => {
    filterLicenses();
  }, [licenses, searchTerm, statusFilter]);

  const loadLicenses = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await axios.get(`${API}/licenses/my`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLicenses(response.data);
    } catch (error) {
      toast.error('Failed to load licenses');
    } finally {
      setLoading(false);
    }
  };

  const filterLicenses = () => {
    let filtered = licenses;

    if (searchTerm) {
      filtered = filtered.filter(l =>
        l.license_key.toLowerCase().includes(searchTerm.toLowerCase()) ||
        l.plan_name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(l => l.status === statusFilter);
    }

    setFilteredLicenses(filtered);
  };

  const getStatusBadge = (status) => {
    const styles = {
      active: 'badge-success',
      trial: 'badge-info',
      pending: 'badge-warning',
      expired: 'badge-danger',
      rejected: 'badge-danger',
      cancelled: 'badge-danger',
      trial_expired: 'badge-danger'
    };
    return `badge ${styles[status] || 'badge-info'}`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2" data-testid="my-licenses-title">My Licenses</h1>
          <p className="text-gray-600">View and manage all your licenses</p>
        </div>

        {/* Filters */}
        <div className="glass-card p-6 mb-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <Input
                placeholder="Search by license key or plan name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="search-licenses-input"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Filter className="text-gray-400" size={18} />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#197560]"
                data-testid="status-filter-select"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="trial">Trial</option>
                <option value="pending">Pending</option>
                <option value="expired">Expired</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
        </div>

        {/* Licenses List */}
        <div className="glass-card p-6">
          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-600">Loading licenses...</p>
            </div>
          ) : filteredLicenses.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-600 mb-4">
                {searchTerm || statusFilter !== 'all' ? 'No licenses found matching your filters' : 'No licenses yet'}
              </p>
              {!searchTerm && statusFilter === 'all' && (
                <Button
                  onClick={() => navigate('/request-license')}
                  className="bg-[#197560] hover:bg-[#145a4a]"
                  data-testid="request-first-license-btn"
                >
                  Request Your First License
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredLicenses.map((license) => (
                <div
                  key={license.id}
                  onClick={() => navigate(`/licenses/${license.id}`)}
                  className="p-6 bg-white rounded-lg border border-gray-200 hover:border-[#197560] cursor-pointer transition-all hover:shadow-md"
                  data-testid={`license-card-${license.id}`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-xl font-bold text-gray-900">{license.plan_name} Plan</h3>
                        <span className={getStatusBadge(license.status)}>{license.status}</span>
                        {license.is_trial && <span className="badge badge-info">Trial</span>}
                      </div>
                      <p className="text-sm text-gray-600 font-mono mb-2">{license.license_key}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-900">Billing: {license.billing_cycle}</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4 pt-4 border-t border-gray-200">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Devices</p>
                      <p className="font-semibold text-gray-900">{license.devices_count} / {license.max_devices}</p>
                    </div>
                    {license.start_date && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Start Date</p>
                        <p className="font-semibold text-gray-900">{format(new Date(license.start_date), 'MMM dd, yyyy')}</p>
                      </div>
                    )}
                    {license.end_date && (
                      <div>
                        <p className="text-xs text-gray-500 mb-1">End Date</p>
                        <p className="font-semibold text-gray-900">{format(new Date(license.end_date), 'MMM dd, yyyy')}</p>
                      </div>
                    )}
                  </div>

                  {license.rejection_reason && (
                    <div className="mt-4 p-3 bg-red-50 rounded-lg">
                      <p className="text-sm text-red-800"><strong>Rejection reason:</strong> {license.rejection_reason}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 text-center">
          <p className="text-gray-600 mb-4">Need a new license?</p>
          <Button
            onClick={() => navigate('/request-license')}
            className="bg-[#197560] hover:bg-[#145a4a]"
            data-testid="request-new-license-btn"
          >
            Request New License
          </Button>
        </div>
      </div>
    </div>
  );
};

export default MyLicenses;
