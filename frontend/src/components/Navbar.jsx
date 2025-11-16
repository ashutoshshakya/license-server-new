import React, { useState, useContext, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../App';
import { Bell, User, LogOut, LayoutDashboard, CreditCard, FileText, Settings } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import axios from 'axios';
import { API } from '../App';

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (user) {
      loadUnreadCount();
    }
  }, [user]);

  const loadUnreadCount = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await axios.get(`${API}/notifications/unread-count`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUnreadCount(response.data.count);
    } catch (error) {
      console.error('Failed to load unread count:', error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 backdrop-blur-lg bg-white/95">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link to={user ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/'} className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#197560] to-[#1a9276] flex items-center justify-center">
              <span className="text-white font-bold text-lg">L</span>
            </div>
            <span className="text-xl font-bold" style={{ color: '#197560' }}>LicenseFlow</span>
          </Link>

          <div className="flex items-center space-x-6">
            {!user ? (
              <>
                <Link to="/pricing" className={`text-gray-700 hover:text-[#197560] font-medium ${isActive('/pricing') ? 'text-[#197560]' : ''}`}>
                  Pricing
                </Link>
                <Link to="/login">
                  <Button variant="ghost" data-testid="navbar-login-btn">Login</Button>
                </Link>
                <Link to="/register">
                  <Button className="bg-[#197560] hover:bg-[#145a4a]" data-testid="navbar-register-btn">Get Started</Button>
                </Link>
              </>
            ) : (
              <>
                {user.role === 'admin' ? (
                  <>
                    <Link to="/admin" className={`text-gray-700 hover:text-[#197560] font-medium ${isActive('/admin') ? 'text-[#197560]' : ''}`}>
                      Dashboard
                    </Link>
                    <Link to="/admin/users" className={`text-gray-700 hover:text-[#197560] font-medium ${isActive('/admin/users') ? 'text-[#197560]' : ''}`}>
                      Users
                    </Link>
                    <Link to="/admin/licenses" className={`text-gray-700 hover:text-[#197560] font-medium ${isActive('/admin/licenses') ? 'text-[#197560]' : ''}`}>
                      Licenses
                    </Link>
                    <Link to="/admin/plans" className={`text-gray-700 hover:text-[#197560] font-medium ${isActive('/admin/plans') ? 'text-[#197560]' : ''}`}>
                      Plans
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/dashboard" className={`text-gray-700 hover:text-[#197560] font-medium ${isActive('/dashboard') ? 'text-[#197560]' : ''}`}>
                      Dashboard
                    </Link>
                    <Link to="/licenses" className={`text-gray-700 hover:text-[#197560] font-medium ${isActive('/licenses') ? 'text-[#197560]' : ''}`}>
                      My Licenses
                    </Link>
                    <Link to="/pricing" className={`text-gray-700 hover:text-[#197560] font-medium ${isActive('/pricing') ? 'text-[#197560]' : ''}`}>
                      Plans
                    </Link>
                  </>
                )}

                <button
                  onClick={() => navigate('/notifications')}
                  className="relative p-2 text-gray-700 hover:text-[#197560] rounded-lg hover:bg-gray-100"
                  data-testid="notifications-btn"
                >
                  <Bell size={20} />
                  {unreadCount > 0 && (
                    <Badge className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 flex items-center justify-center p-0">
                      {unreadCount}
                    </Badge>
                  )}
                </button>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100" data-testid="user-menu-btn">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#197560] to-[#1a9276] flex items-center justify-center">
                        <span className="text-white text-sm font-semibold">{user.name.charAt(0).toUpperCase()}</span>
                      </div>
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel>
                      <div>
                        <p className="font-semibold">{user.name}</p>
                        <p className="text-xs text-gray-500">{user.email}</p>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {user.role !== 'admin' && (
                      <>
                        <DropdownMenuItem onClick={() => navigate('/dashboard')} data-testid="menu-dashboard">
                          <LayoutDashboard className="mr-2 h-4 w-4" />
                          <span>Dashboard</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate('/licenses')} data-testid="menu-licenses">
                          <FileText className="mr-2 h-4 w-4" />
                          <span>My Licenses</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => navigate('/payments')} data-testid="menu-payments">
                          <CreditCard className="mr-2 h-4 w-4" />
                          <span>Payments</span>
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuItem onClick={() => navigate('/profile')} data-testid="menu-profile">
                      <Settings className="mr-2 h-4 w-4" />
                      <span>Profile</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleLogout} data-testid="menu-logout">
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Logout</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
