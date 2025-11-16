import React, { useState, useEffect } from 'react';
import { Package } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { API } from '../../App';
import Navbar from '../../components/Navbar';

const AdminPlans = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      const response = await axios.get(`${API}/plans`);
      setPlans(response.data);
    } catch (error) {
      toast.error('Failed to load plans');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2" data-testid="admin-plans-title">Plan Management</h1>
          <p className="text-gray-600">Configure pricing and features for each plan</p>
        </div>

        <div className="glass-card p-6">
          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-600">Loading plans...</p>
            </div>
          ) : plans.length === 0 ? (
            <div className="text-center py-12">
              <Package className="mx-auto text-gray-400 mb-4" size={48} />
              <p className="text-gray-600">No plans configured</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-3 gap-6">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className="p-6 bg-white rounded-lg border-2 border-gray-200 hover:border-[#197560] transition-all"
                  data-testid={`plan-card-${plan.name.toLowerCase()}`}
                >
                  <div className="mb-6">
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                    <p className="text-gray-600 text-sm mb-4">{plan.description}</p>
                    
                    <div className="space-y-2 mb-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Monthly:</span>
                        <span className="font-semibold" style={{ color: '#197560' }}>${plan.price_monthly}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Yearly:</span>
                        <span className="font-semibold" style={{ color: '#197560' }}>${plan.price_yearly}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-gray-200">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Max Devices:</span>
                      <span className="font-semibold text-gray-900">{plan.max_devices}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Max Seats:</span>
                      <span className="font-semibold text-gray-900">{plan.max_seats}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Trial Days:</span>
                      <span className="font-semibold text-gray-900">{plan.trial_days}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">Status:</span>
                      <span className={`badge ${plan.is_active ? 'badge-success' : 'badge-danger'}`}>
                        {plan.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <p className="text-xs text-gray-600 mb-2 font-semibold">Features:</p>
                    <ul className="space-y-1">
                      {plan.features.map((feature, idx) => (
                        <li key={idx} className="text-xs text-gray-600 flex items-start">
                          <span className="mr-2">•</span>
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 glass-card p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-2">Plan Configuration</h2>
          <p className="text-sm text-gray-600">
            Plans are pre-configured in the system. Contact development team to modify plan details and pricing.
          </p>
        </div>
      </div>
    </div>
  );
};

export default AdminPlans;
