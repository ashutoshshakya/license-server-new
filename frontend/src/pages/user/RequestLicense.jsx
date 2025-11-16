import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { API } from '../../App';
import Navbar from '../../components/Navbar';

const RequestLicense = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    plan_id: location.state?.planId || '',
    billing_cycle: location.state?.billingCycle || 'monthly',
    is_trial: false,
    notes: ''
  });

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      const response = await axios.get(`${API}/plans`);
      setPlans(response.data);
      if (!formData.plan_id && response.data.length > 0) {
        setFormData({ ...formData, plan_id: response.data[0].id });
      }
    } catch (error) {
      toast.error('Failed to load plans');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem('access_token');
      await axios.post(`${API}/licenses/request`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(formData.is_trial ? 'Trial license activated!' : 'License request submitted!');
      navigate('/licenses');
    } catch (error) {
      const message = error.response?.data?.detail || 'Failed to request license';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const selectedPlan = plans.find(p => p.id === formData.plan_id);
  const price = selectedPlan ? (formData.billing_cycle === 'monthly' ? selectedPlan.price_monthly : selectedPlan.price_yearly) : 0;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-6"
          data-testid="back-btn"
        >
          <ArrowLeft className="mr-2" size={18} />
          Back
        </Button>

        <div className="glass-card p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2" data-testid="request-license-title">Request License</h1>
          <p className="text-gray-600 mb-8">Choose your plan and submit your license request</p>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Plan Selection */}
            <div>
              <Label className="text-lg font-semibold mb-3 block">Select Plan</Label>
              <div className="grid md:grid-cols-3 gap-4">
                {plans.map((plan) => (
                  <div
                    key={plan.id}
                    onClick={() => setFormData({ ...formData, plan_id: plan.id })}
                    className={`p-4 border-2 rounded-lg cursor-pointer transition-all ${
                      formData.plan_id === plan.id
                        ? 'border-[#197560] bg-[#197560]/5'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    data-testid={`plan-option-${plan.name.toLowerCase()}`}
                  >
                    <h3 className="font-bold text-gray-900 mb-2">{plan.name}</h3>
                    <p className="text-sm text-gray-600 mb-2">{plan.description}</p>
                    <p className="text-xs text-gray-500">Up to {plan.max_devices} devices</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Billing Cycle */}
            <div>
              <Label className="text-lg font-semibold mb-3 block">Billing Cycle</Label>
              <RadioGroup value={formData.billing_cycle} onValueChange={(value) => setFormData({ ...formData, billing_cycle: value })}>
                <div className="flex items-center space-x-2 p-4 border rounded-lg">
                  <RadioGroupItem value="monthly" id="monthly" data-testid="billing-monthly" />
                  <Label htmlFor="monthly" className="flex-1 cursor-pointer">
                    <div className="flex justify-between">
                      <span>Monthly</span>
                      <span className="font-semibold">${selectedPlan?.price_monthly || 0}/mo</span>
                    </div>
                  </Label>
                </div>
                <div className="flex items-center space-x-2 p-4 border rounded-lg">
                  <RadioGroupItem value="yearly" id="yearly" data-testid="billing-yearly" />
                  <Label htmlFor="yearly" className="flex-1 cursor-pointer">
                    <div className="flex justify-between">
                      <span>Yearly <span className="text-xs text-green-600 font-semibold">(Save 17%)</span></span>
                      <span className="font-semibold">${selectedPlan?.price_yearly || 0}/yr</span>
                    </div>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            {/* Trial Option */}
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <label className="flex items-start space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_trial}
                  onChange={(e) => setFormData({ ...formData, is_trial: e.target.checked })}
                  className="mt-1"
                  data-testid="trial-checkbox"
                />
                <div>
                  <p className="font-semibold text-gray-900">Start with Free Trial</p>
                  <p className="text-sm text-gray-600">
                    Get {selectedPlan?.trial_days || 7} days free trial. No credit card required.
                  </p>
                </div>
              </label>
            </div>

            {/* Notes */}
            <div>
              <Label htmlFor="notes">Additional Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Any special requirements or notes for the admin..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={4}
                className="mt-1"
                data-testid="notes-textarea"
              />
            </div>

            {/* Summary */}
            <div className="p-6 bg-gradient-to-br from-[#197560]/5 to-[#1a9276]/5 rounded-lg">
              <h3 className="font-bold text-gray-900 mb-3">Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Plan:</span>
                  <span className="font-semibold text-gray-900">{selectedPlan?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Billing:</span>
                  <span className="font-semibold text-gray-900 capitalize">{formData.billing_cycle}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Amount:</span>
                  <span className="font-semibold text-gray-900">${formData.is_trial ? '0.00 (Trial)' : price}</span>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full bg-[#197560] hover:bg-[#145a4a] py-6 text-lg"
              disabled={loading}
              data-testid="submit-request-btn"
            >
              {loading ? 'Submitting...' : (formData.is_trial ? 'Start Free Trial' : 'Submit Request')}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default RequestLicense;
