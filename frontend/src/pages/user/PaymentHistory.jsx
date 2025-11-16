import React, { useState, useEffect } from 'react';
import { CreditCard, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import axios from 'axios';
import { API } from '../../App';
import Navbar from '../../components/Navbar';
import { format } from 'date-fns';

const PaymentHistory = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPayments();
  }, []);

  const loadPayments = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await axios.get(`${API}/payments/my`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPayments(response.data);
    } catch (error) {
      toast.error('Failed to load payment history');
    } finally {
      setLoading(false);
    }
  };

  const downloadInvoice = (payment) => {
    const invoice = `
LicenseFlow Invoice
==================

Payment ID: ${payment.provider_payment_id}
Amount: $${payment.amount} ${payment.currency}
Date: ${format(new Date(payment.created_at), 'MMM dd, yyyy')}
Status: ${payment.status}
Provider: ${payment.provider}
    `;
    
    const blob = new Blob([invoice], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoice-${payment.provider_payment_id}.txt`;
    a.click();
    toast.success('Invoice downloaded!');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2" data-testid="payment-history-title">Payment History</h1>
          <p className="text-gray-600">View all your transactions and download invoices</p>
        </div>

        <div className="glass-card p-6">
          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-600">Loading payments...</p>
            </div>
          ) : payments.length === 0 ? (
            <div className="text-center py-12">
              <CreditCard className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-600">No payment history yet</p>
            </div>
          ) : (
            <div className="space-y-4">
              {payments.map((payment) => (
                <div
                  key={payment.id}
                  className="p-6 bg-white rounded-lg border border-gray-200 hover:border-[#197560] transition-all"
                  data-testid={`payment-item-${payment.id}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#197560] to-[#1a9276] flex items-center justify-center">
                          <CreditCard className="text-white" size={20} />
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-900">Payment #{payment.provider_payment_id}</h3>
                          <p className="text-sm text-gray-600">{format(new Date(payment.created_at), 'MMM dd, yyyy - hh:mm a')}</p>
                        </div>
                      </div>
                      
                      <div className="grid md:grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-200">
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Amount</p>
                          <p className="font-semibold text-gray-900">${payment.amount} {payment.currency}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Provider</p>
                          <p className="font-semibold text-gray-900">{payment.provider}</p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-500 mb-1">Status</p>
                          <span className={`badge ${payment.status === 'success' ? 'badge-success' : 'badge-danger'}`}>
                            {payment.status}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <Button
                      onClick={() => downloadInvoice(payment)}
                      variant="outline"
                      size="sm"
                      className="ml-4 border-[#197560] text-[#197560] hover:bg-[#197560] hover:text-white"
                      data-testid={`download-invoice-${payment.id}-btn`}
                    >
                      <Download className="mr-2" size={16} />
                      Invoice
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentHistory;
