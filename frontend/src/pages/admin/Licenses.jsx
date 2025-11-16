import React, { useState, useEffect } from 'react';
import { FileText, Search, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { toast } from 'sonner';
import axios from 'axios';
import { API } from '../../App';
import Navbar from '../../components/Navbar';
import { format } from 'date-fns';

const AdminLicenses = () => {
  const [licenses, setLicenses] = useState([]);
  const [filteredLicenses, setFilteredLicenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [selectedLicense, setSelectedLicense] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');

  useEffect(() => {
    loadLicenses();
  }, []);

  useEffect(() => {
    filterLicenses();
  }, [licenses, searchTerm, statusFilter]);

  const loadLicenses = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await axios.get(`${API}/admin/licenses`, {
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

  const approveLicense = async (licenseId) => {
    try {
      const token = localStorage.getItem('access_token');
      await axios.put(`${API}/admin/licenses/${licenseId}/approve`, null, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('License approved successfully!');
      loadLicenses();
    } catch (error) {
      toast.error('Failed to approve license');
    }
  };

  const openRejectDialog = (license) => {
    setSelectedLicense(license);
    setRejectDialogOpen(true);
  };

  const rejectLicense = async () => {
    if (!rejectionReason.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }

    try {
      const token = localStorage.getItem('access_token');
      await axios.put(`${API}/admin/licenses/${selectedLicense.id}/reject?reason=${encodeURIComponent(rejectionReason)}`, null, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('License rejected');
      setRejectDialogOpen(false);
      setRejectionReason('');
      loadLicenses();
    } catch (error) {
      toast.error('Failed to reject license');
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      active: 'badge-success',
      trial: 'badge-info',
      pending: 'badge-warning',
      expired: 'badge-danger',
      rejected: 'badge-danger',
      cancelled: 'badge-danger'
    };
    return `badge ${styles[status] || 'badge-info'}`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2" data-testid="admin-licenses-title">License Management</h1>
          <p className="text-gray-600">Approve, reject, and manage all licenses</p>
        </div>

        {/* Filters */}
        <div className="glass-card p-6 mb-6">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <Input
                placeholder="Search by license key or plan..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
                data-testid="search-licenses-input"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#197560]"
              data-testid="status-filter-select"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="active">Active</option>
              <option value="trial">Trial</option>
              <option value="expired">Expired</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
        </div>

        {/* Licenses Table */}
        <div className="glass-card p-6">
          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-600">Loading licenses...</p>
            </div>
          ) : filteredLicenses.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-600">No licenses found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredLicenses.map((license) => (
                <div
                  key={license.id}
                  className="p-6 bg-white rounded-lg border border-gray-200 hover:border-[#197560] transition-all"
                  data-testid={`license-row-${license.id}`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <h3 className="text-xl font-bold text-gray-900">{license.plan_name} Plan</h3>
                        <span className={getStatusBadge(license.status)}>{license.status}</span>
                        {license.is_trial && <span className="badge badge-info">Trial</span>}
                      </div>
                      <p className="text-sm text-gray-600 font-mono mb-2">{license.license_key}</p>
                      <p className="text-sm text-gray-600">User ID: {license.user_id}</p>
                    </div>
                    {license.status === 'pending' && (
                      <div className="flex space-x-2">
                        <Button
                          onClick={() => approveLicense(license.id)}
                          size="sm"
                          className="bg-green-600 hover:bg-green-700"
                          data-testid={`approve-license-${license.id}-btn`}
                        >
                          <CheckCircle size={16} className="mr-1" />
                          Approve
                        </Button>
                        <Button
                          onClick={() => openRejectDialog(license)}
                          size="sm"
                          variant="outline"
                          className="border-red-500 text-red-600 hover:bg-red-50"
                          data-testid={`reject-license-${license.id}-btn`}
                        >
                          <XCircle size={16} className="mr-1" />
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>

                  <div className="grid md:grid-cols-4 gap-4 pt-4 border-t border-gray-200">
                    <div>
                      <p className="text-xs text-gray-500 mb-1">Billing</p>
                      <p className="font-semibold text-gray-900 capitalize">{license.billing_cycle}</p>
                    </div>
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

                  {license.notes && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm text-blue-800"><strong>User notes:</strong> {license.notes}</p>
                    </div>
                  )}
                  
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
      </div>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject License Request</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-sm text-gray-600 mb-4">
              Please provide a reason for rejecting this license request. The user will be notified.
            </p>
            <Textarea
              placeholder="Reason for rejection..."
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={4}
              data-testid="rejection-reason-textarea"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
            <Button onClick={rejectLicense} className="bg-red-600 hover:bg-red-700" data-testid="confirm-reject-btn">
              Reject License
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminLicenses;
