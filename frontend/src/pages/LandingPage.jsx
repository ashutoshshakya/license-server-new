import React from 'react';
import { Link } from 'react-router-dom';
import { Shield, Zap, Users, CheckCircle, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Navbar from '../components/Navbar';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <Navbar />
      
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#197560]/5 to-transparent"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-24 relative">
          <div className="text-center max-w-4xl mx-auto animate-fade-in">
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-gray-900 mb-6 leading-tight" data-testid="hero-title">
              Modern License
              <span className="block mt-2" style={{ color: '#197560' }}>Management System</span>
            </h1>
            <p className="text-lg sm:text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
              Streamline your software licensing with our powerful platform. Manage licenses, track usage, and scale with confidence.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/register">
                <Button size="lg" className="bg-[#197560] hover:bg-[#145a4a] text-lg px-8 py-6" data-testid="hero-get-started-btn">
                  Get Started Free
                  <ArrowRight className="ml-2" size={20} />
                </Button>
              </Link>
              <Link to="/pricing">
                <Button size="lg" variant="outline" className="text-lg px-8 py-6 border-[#197560] text-[#197560] hover:bg-[#197560] hover:text-white" data-testid="hero-view-pricing-btn">
                  View Pricing
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Why Choose LicenseFlow?</h2>
            <p className="text-lg text-gray-600">Everything you need to manage your software licenses efficiently</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="glass-card p-8 hover-lift" data-testid="feature-secure">
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#197560] to-[#1a9276] flex items-center justify-center mb-6">
                <Shield className="text-white" size={28} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Secure & Reliable</h3>
              <p className="text-gray-600">
                Enterprise-grade security with JWT authentication, encrypted data storage, and secure device binding.
              </p>
            </div>

            <div className="glass-card p-8 hover-lift" data-testid="feature-fast">
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#197560] to-[#1a9276] flex items-center justify-center mb-6">
                <Zap className="text-white" size={28} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Lightning Fast</h3>
              <p className="text-gray-600">
                Real-time license activation and validation. Get your licenses activated in milliseconds.
              </p>
            </div>

            <div className="glass-card p-8 hover-lift" data-testid="feature-scalable">
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#197560] to-[#1a9276] flex items-center justify-center mb-6">
                <Users className="text-white" size={28} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Scalable Solution</h3>
              <p className="text-gray-600">
                From startups to enterprises, our platform scales with your business needs seamlessly.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold text-gray-900 mb-6">Complete License Management</h2>
              <p className="text-lg text-gray-600 mb-8">
                Our platform provides all the tools you need to manage your software licenses efficiently and effectively.
              </p>
              <div className="space-y-4">
                {[
                  'Multi-tier licensing plans',
                  'Device binding & activation tracking',
                  'Free trial management',
                  'Automated renewals & notifications',
                  'Comprehensive admin dashboard',
                  'Real-time analytics & reporting'
                ].map((benefit, index) => (
                  <div key={index} className="flex items-start space-x-3" data-testid={`benefit-${index}`}>
                    <CheckCircle className="text-[#197560] flex-shrink-0 mt-1" size={20} />
                    <span className="text-gray-700">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="glass-card p-8">
              <div className="aspect-video bg-gradient-to-br from-[#197560]/10 to-[#1a9276]/10 rounded-lg flex items-center justify-center">
                <div className="text-center">
                  <Shield className="text-[#197560] mx-auto mb-4" size={64} />
                  <p className="text-gray-600 font-medium">Trusted by thousands of businesses</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-br from-[#197560] to-[#1a9276]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">Ready to Get Started?</h2>
          <p className="text-xl text-white/90 mb-8">
            Join thousands of businesses using LicenseFlow to manage their software licenses.
          </p>
          <Link to="/register">
            <Button size="lg" className="bg-white text-[#197560] hover:bg-gray-100 text-lg px-8 py-6" data-testid="cta-get-started-btn">
              Start Your Free Trial
              <ArrowRight className="ml-2" size={20} />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-gray-400">&copy; 2025 LicenseFlow. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
