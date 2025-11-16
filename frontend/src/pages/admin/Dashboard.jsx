import React, { useState, useEffect } from 'react';
import { Users, FileText, Clock, DollarSign, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { API } from '../../App';
import Navbar from '../../components/Navbar';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await axios.get(`${API}/admin/dashboard`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStats(response.data);
    } catch (error) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center h-96">
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2" data-testid="admin-dashboard-title">Admin Dashboard</h1>
          <p className="text-gray-600">Overview of your license management system</p>
        </div>

        {/* Stats Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="glass-card p-6 hover-lift" data-testid="stat-total-users">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
                <Users className="text-white" size={24} />
              </div>
              <span className="text-3xl font-bold text-blue-600">{stats?.total_users || 0}</span>
            </div>
            <h3 className="text-gray-900 font-semibold mb-1">Total Users</h3>
            <p className="text-sm text-gray-600">Registered accounts</p>
          </div>

          <div className="glass-card p-6 hover-lift" data-testid="stat-active-licenses">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-[#197560] to-[#1a9276] flex items-center justify-center">
                <FileText className="text-white" size={24} />
              </div>
              <span className="text-3xl font-bold" style={{ color: '#197560' }}>{stats?.active_licenses || 0}</span>
            </div>
            <h3 className="text-gray-900 font-semibold mb-1">Active Licenses</h3>
            <p className="text-sm text-gray-600">Currently active</p>
          </div>

          <div className="glass-card p-6 hover-lift" data-testid="stat-active-trials">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center">
                <Clock className="text-white" size={24} />
              </div>
              <span className="text-3xl font-bold text-purple-600">{stats?.active_trials || 0}</span>
            </div>
            <h3 className="text-gray-900 font-semibold mb-1">Active Trials</h3>
            <p className="text-sm text-gray-600">Trial period users</p>
          </div>

          <div className="glass-card p-6 hover-lift" data-testid="stat-revenue">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center">
                <DollarSign className="text-white" size={24} />
              </div>
              <span className="text-3xl font-bold text-green-600">${stats?.monthly_revenue || 0}</span>
            </div>
            <h3 className="text-gray-900 font-semibold mb-1">Total Revenue</h3>
            <p className="text-sm text-gray-600">Mock calculation</p>
          </div>
        </div>

        {/* Additional Stats */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="glass-card p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">License Status Overview</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200">
                <div>
                  <p className="text-sm text-gray-600">Active Licenses</p>
                  <p className="text-2xl font-bold" style={{ color: '#197560' }}>{stats?.active_licenses || 0}</p>
                </div>
                <TrendingUp className="text-[#197560]" size={24} />
              </div>
              <div className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200">
                <div>
                  <p className="text-sm text-gray-600">Expired Licenses</p>
                  <p className="text-2xl font-bold text-red-600">{stats?.expired_licenses || 0}</p>
                </div>
                <TrendingUp className="text-red-600 transform rotate-180" size={24} />
              </div>
            </div>
          </div>

          <div className="glass-card p-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Quick Actions</h2>
            <div className="space-y-3">
              <a href="/admin/users" className="block p-4 bg-white rounded-lg border border-gray-200 hover:border-[#197560] transition-all">
                <h3 className="font-semibold text-gray-900 mb-1">Manage Users</h3>
                <p className="text-sm text-gray-600">View and manage all user accounts</p>
              </a>
              <a href="/admin/licenses" className="block p-4 bg-white rounded-lg border border-gray-200 hover:border-[#197560] transition-all">
                <h3 className="font-semibold text-gray-900 mb-1">Manage Licenses</h3>
                <p className="text-sm text-gray-600">Approve, reject, and manage licenses</p>
              </a>
              <a href="/admin/plans" className="block p-4 bg-white rounded-lg border border-gray-200 hover:border-[#197560] transition-all">
                <h3 className="font-semibold text-gray-900 mb-1">Configure Plans</h3>
                <p className="text-sm text-gray-600">Update pricing and plan features</p>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
