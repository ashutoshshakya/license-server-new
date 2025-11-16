import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, Copy, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { API } from '../../App';
import Navbar from '../../components/Navbar';
import { format, differenceInDays } from 'date-fns';

const LicenseDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [license, setLicense] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadLicense();
  }, [id]);

  const loadLicense = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await axios.get(`${API}/licenses/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLicense(response.data);
    } catch (error) {
      toast.error('Failed to load license details');
      navigate('/licenses');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(license.license_key);
    setCopied(true);
    toast.success('License key copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadLicense = () => {
    const licenseData = {
      license_key: license.license_key,
      plan: license.plan_name,
      status: license.status,
      start_date: license.start_date,
      end_date: license.end_date,
      max_devices: license.max_devices
    };
    
    const blob = new Blob([JSON.stringify(licenseData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `license-${license.license_key}.json`;
    a.click();
    toast.success('License file downloaded!');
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center h-96">
          <p className="text-gray-600">Loading license details...</p>
        </div>
      </div>
    );
  }

  if (!license) {
    return null;
  }

  const daysRemaining = license.end_date ? differenceInDays(new Date(license.end_date), new Date()) : null;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Button
          variant="ghost"
          onClick={() => navigate('/licenses')}
          className="mb-6"
          data-testid="back-to-licenses-btn"
        >
          <ArrowLeft className="mr-2" size={18} />
          Back to Licenses
        </Button>

        <div className="glass-card p-8">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2" data-testid="license-details-title">{license.plan_name} Plan</h1>
              <div className="flex items-center space-x-2">
                <span className={getStatusBadge(license.status)}>{license.status}</span>
                {license.is_trial && <span className="badge badge-info">Trial</span>}
              </div>
            </div>
            <Button
              onClick={downloadLicense}
              variant="outline"
              className="border-[#197560] text-[#197560] hover:bg-[#197560] hover:text-white"
              data-testid="download-license-btn"
            >
              <Download className="mr-2" size={18} />
              Download
            </Button>
          </div>

          {/* License Key */}
          <div className="mb-6 p-4 bg-gradient-to-r from-[#197560]/5 to-[#1a9276]/5 rounded-lg border border-[#197560]/20">
            <p className="text-sm text-gray-600 mb-2 font-semibold">License Key</p>
            <div className="flex items-center justify-between">
              <p className="text-xl font-mono font-bold" style={{ color: '#197560' }} data-testid="license-key">{license.license_key}</p>
              <Button
                onClick={copyToClipboard}
                size="sm"
                variant="ghost"
                data-testid="copy-license-key-btn"
              >
                {copied ? <CheckCircle size={18} className="text-green-600" /> : <Copy size={18} />}
              </Button>
            </div>
          </div>

          {/* Trial Warning */}
          {license.is_trial && license.status === 'trial' && daysRemaining !== null && daysRemaining <= 3 && (
            <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-lg" data-testid="trial-warning">
              <p className="text-orange-800 font-semibold">Your trial expires in {daysRemaining} days!</p>
              <p className="text-sm text-orange-700 mt-1">Upgrade now to continue using this license.</p>
              <Button
                onClick={() => navigate('/pricing')}
                size="sm"
                className="mt-2 bg-orange-600 hover:bg-orange-700"
              >
                Upgrade Now
              </Button>
            </div>
          )}

          {/* Rejection Reason */}
          {license.rejection_reason && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg" data-testid="rejection-reason">
              <p className="text-red-800 font-semibold">Rejection Reason:</p>
              <p className="text-sm text-red-700 mt-1">{license.rejection_reason}</p>
            </div>
          )}

          {/* License Details Grid */}
          <div className="grid md:grid-cols-2 gap-6 mb-6">
            <div className="p-4 bg-white rounded-lg border border-gray-200">
              <p className="text-sm text-gray-500 mb-1">Billing Cycle</p>
              <p className="text-lg font-semibold text-gray-900 capitalize">{license.billing_cycle}</p>
            </div>
            
            <div className="p-4 bg-white rounded-lg border border-gray-200">
              <p className="text-sm text-gray-500 mb-1">Auto Renew</p>
              <p className="text-lg font-semibold text-gray-900">{license.auto_renew ? 'Enabled' : 'Disabled'}</p>
            </div>

            {license.start_date && (
              <div className="p-4 bg-white rounded-lg border border-gray-200">
                <p className="text-sm text-gray-500 mb-1">Start Date</p>
                <p className="text-lg font-semibold text-gray-900">{format(new Date(license.start_date), 'MMM dd, yyyy')}</p>
              </div>
            )}

            {license.end_date && (
              <div className="p-4 bg-white rounded-lg border border-gray-200">
                <p className="text-sm text-gray-500 mb-1">End Date</p>
                <p className="text-lg font-semibold text-gray-900">{format(new Date(license.end_date), 'MMM dd, yyyy')}</p>
                {daysRemaining !== null && daysRemaining > 0 && (
                  <p className="text-sm text-gray-600 mt-1">{daysRemaining} days remaining</p>
                )}
              </div>
            )}

            <div className="p-4 bg-white rounded-lg border border-gray-200">
              <p className="text-sm text-gray-500 mb-1">Devices Active</p>
              <p className="text-lg font-semibold text-gray-900">{license.devices_count} / {license.max_devices}</p>
              <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                <div
                  className="h-2 rounded-full bg-gradient-to-r from-[#197560] to-[#1a9276]"
                  style={{ width: `${(license.devices_count / license.max_devices) * 100}%` }}
                ></div>
              </div>
            </div>

            <div className="p-4 bg-white rounded-lg border border-gray-200">
              <p className="text-sm text-gray-500 mb-1">Created On</p>
              <p className="text-lg font-semibold text-gray-900">{format(new Date(license.created_at), 'MMM dd, yyyy')}</p>
            </div>
          </div>

          {/* Notes */}
          {license.notes && (
            <div className="p-4 bg-white rounded-lg border border-gray-200">
              <p className="text-sm text-gray-500 mb-2">Notes</p>
              <p className="text-gray-700">{license.notes}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LicenseDetails;
