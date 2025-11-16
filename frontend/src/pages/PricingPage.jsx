import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { API, AuthContext } from '../App';
import Navbar from '../components/Navbar';

const PricingPage = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [billingCycle, setBillingCycle] = useState('monthly');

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

  const handleSelectPlan = (planId) => {
    if (!user) {
      navigate('/register');
      return;
    }
    navigate('/request-license', { state: { planId, billingCycle } });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center h-96">
          <p className="text-gray-600">Loading plans...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4" data-testid="pricing-title">Choose Your Plan</h1>
          <p className="text-xl text-gray-600 mb-8">Select the perfect plan for your business needs</p>
          
          <div className="inline-flex items-center space-x-2 bg-white rounded-full p-1 border border-gray-200">
            <button
              onClick={() => setBillingCycle('monthly')}
              className={`px-6 py-2 rounded-full font-medium transition-all ${billingCycle === 'monthly' ? 'bg-[#197560] text-white' : 'text-gray-600 hover:text-gray-900'}`}
              data-testid="monthly-billing-btn"
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingCycle('yearly')}
              className={`px-6 py-2 rounded-full font-medium transition-all ${billingCycle === 'yearly' ? 'bg-[#197560] text-white' : 'text-gray-600 hover:text-gray-900'}`}
              data-testid="yearly-billing-btn"
            >
              Yearly
              <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">Save 17%</span>
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan, index) => {
            const price = billingCycle === 'monthly' ? plan.price_monthly : plan.price_yearly;
            const isPro = plan.name === 'Pro';
            
            return (
              <div
                key={plan.id}
                className={`glass-card p-8 hover-lift relative ${isPro ? 'border-2 border-[#197560]' : ''}`}
                data-testid={`plan-card-${plan.name.toLowerCase()}`}
              >
                {isPro && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <span className="bg-[#197560] text-white px-4 py-1 rounded-full text-sm font-semibold">Most Popular</span>
                  </div>
                )}
                
                <div className="text-center mb-6">
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                  <p className="text-gray-600 text-sm mb-4">{plan.description}</p>
                  <div className="mb-4">
                    <span className="text-4xl font-bold" style={{ color: '#197560' }}>${price}</span>
                    <span className="text-gray-600">/{billingCycle === 'monthly' ? 'mo' : 'yr'}</span>
                  </div>
                  <Button
                    onClick={() => handleSelectPlan(plan.id)}
                    className={`w-full ${isPro ? 'bg-[#197560] hover:bg-[#145a4a]' : 'bg-gray-800 hover:bg-gray-900'}`}
                    data-testid={`select-plan-${plan.name.toLowerCase()}-btn`}
                  >
                    Get Started
                  </Button>
                </div>

                <div className="space-y-3">
                  {plan.features.map((feature, idx) => (
                    <div key={idx} className="flex items-start space-x-3">
                      <CheckCircle className="text-[#197560] flex-shrink-0 mt-0.5" size={18} />
                      <span className="text-gray-700 text-sm">{feature}</span>
                    </div>
                  ))}
                  <div className="flex items-start space-x-3 pt-3 border-t border-gray-200">
                    <CheckCircle className="text-[#197560] flex-shrink-0 mt-0.5" size={18} />
                    <span className="text-gray-700 text-sm font-semibold">Up to {plan.max_devices} devices</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-center mt-12">
          <p className="text-gray-600">
            All plans include a <span className="font-semibold" style={{ color: '#197560' }}>free trial</span> period
          </p>
        </div>
      </div>
    </div>
  );
};

export default PricingPage;
