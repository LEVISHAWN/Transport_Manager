import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Bus, User, Shield, Briefcase, LogOut, Settings, Lock, Mail, Key } from 'lucide-react';
import { toast } from 'sonner';

export default function Index() {
  const { user, role, signInWithGoogle, signUpWithEmail, signInWithEmail, logout } = useAuth();
  const navigate = useNavigate();
  
  const [authMode, setAuthMode] = useState<'select' | 'signin' | 'signup'>('select');
  const [selectedRole, setSelectedRole] = useState<string>('');
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRoleSelect = (role: string) => {
    setSelectedRole(role);
    setAuthMode('signup');
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (authMode === 'signup') {
        await signUpWithEmail(email, password, fullName, selectedRole);
        toast.success('Account created successfully!');
      } else {
        await signInWithEmail(email, password);
        toast.success('Signed in successfully!');
      }
    } catch (error: any) {
      if (error.code === 'auth/email-already-in-use' || error.message?.includes('auth/email-already-in-use')) {
        toast.error('This email is already registered. Please sign in instead (use Google if you did not set a password).');
        setAuthMode('signin'); // Switch to sign-in mode automatically
      } else if (error.code === 'auth/invalid-credential' || error.message?.includes('auth/invalid-credential')) {
        toast.error('Invalid email or password. Please check your credentials and try again.');
      } else {
        console.error('Auth error:', error);
        toast.error(error.message || 'Authentication failed');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!user) {
    if (authMode === 'select') {
      return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
          <div className="max-w-4xl w-full">
            <div className="text-center mb-12">
              <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Bus size={32} />
              </div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">Transport Manager</h1>
              <p className="text-gray-500">Select your role to sign up or sign in.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {/* Passenger Card */}
              <div className="bg-white rounded-xl shadow-md p-6 border-t-4 border-blue-500 flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mb-4">
                  <User size={24} />
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">Passenger</h2>
                <p className="text-sm text-gray-500 mb-6 flex-grow">Book tickets, view your trips, and manage payments easily.</p>
                <button
                  onClick={() => handleRoleSelect('passenger')}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors"
                >
                  Continue as Passenger
                </button>
              </div>

              {/* Driver Card */}
              <div className="bg-white rounded-xl shadow-md p-6 border-t-4 border-orange-500 flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-orange-50 text-orange-600 rounded-full flex items-center justify-center mb-4">
                  <Bus size={24} />
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">Driver</h2>
                <p className="text-sm text-gray-500 mb-6 flex-grow">View your assigned trips and update trip statuses in real-time.</p>
                <button
                  onClick={() => handleRoleSelect('driver')}
                  className="w-full bg-orange-600 hover:bg-orange-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors"
                >
                  Continue as Driver
                </button>
              </div>

              {/* Conductor Card */}
              <div className="bg-white rounded-xl shadow-md p-6 border-t-4 border-green-500 flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-green-50 text-green-600 rounded-full flex items-center justify-center mb-4">
                  <Briefcase size={24} />
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">Conductor</h2>
                <p className="text-sm text-gray-500 mb-6 flex-grow">Verify tickets and manage passengers on your assigned trips.</p>
                <button
                  onClick={() => handleRoleSelect('conductor')}
                  className="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors"
                >
                  Continue as Conductor
                </button>
              </div>
            </div>

            <div className="text-center space-y-4">
              <p className="text-gray-600">
                Already have an account?{' '}
                <button onClick={() => setAuthMode('signin')} className="text-blue-600 font-medium hover:underline">
                  Sign In
                </button>
              </p>
              <button
                onClick={() => navigate('/admin-login')}
                className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 transition-colors"
              >
                <Lock size={16} />
                Secure Admin Login
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
          <button 
            onClick={() => setAuthMode('select')}
            className="text-sm text-gray-500 hover:text-gray-900 mb-6"
          >
            &larr; Back to roles
          </button>
          
          <h2 className="text-2xl font-bold text-gray-900 mb-2 text-center">
            {authMode === 'signup' ? `Create ${selectedRole} Account` : 'Welcome Back'}
          </h2>
          <p className="text-gray-500 text-center mb-6">
            {authMode === 'signup' ? 'Sign up with your details below' : 'Sign in to your account'}
          </p>

          <form onSubmit={handleAuthSubmit} className="space-y-4 mb-6">
            {authMode === 'signup' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User size={18} className="text-gray-400" />
                  </div>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-10 p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="John Doe"
                    required
                  />
                </div>
              </div>
            )}
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail size={18} className="text-gray-400" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="you@example.com"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Key size={18} className="text-gray-400" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="••••••••"
                  required
                  minLength={6}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Please wait...' : (authMode === 'signup' ? 'Sign Up' : 'Sign In')}
            </button>
          </form>

          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">Or continue with</span>
            </div>
          </div>

          <button
            onClick={() => signInWithGoogle(authMode === 'signup' ? selectedRole : undefined)}
            className="w-full bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-medium py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
            </svg>
            Google
          </button>

          <div className="mt-6 text-center text-sm">
            {authMode === 'signup' ? (
              <p className="text-gray-600">
                Already have an account?{' '}
                <button onClick={() => setAuthMode('signin')} className="text-blue-600 font-medium hover:underline">
                  Sign In
                </button>
              </p>
            ) : (
              <p className="text-gray-600">
                Don't have an account?{' '}
                <button onClick={() => setAuthMode('select')} className="text-blue-600 font-medium hover:underline">
                  Sign Up
                </button>
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  const handleNavigation = (path: string, allowedRoles: string[]) => {
    if (role?.role === 'admin' || allowedRoles.includes(role?.role || '')) {
      navigate(path);
    } else {
      toast.error('Access Denied. You do not have permission to view this dashboard.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Welcome back</h1>
            <p className="text-gray-500">Select a dashboard to continue</p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('/profile')}
              className="p-2 text-gray-600 hover:bg-gray-200 rounded-full transition-colors"
              title="Profile Settings"
            >
              <Settings size={20} />
            </button>
            <button
              onClick={logout}
              className="flex items-center gap-2 text-red-600 hover:bg-red-50 px-4 py-2 rounded-lg transition-colors"
            >
              <LogOut size={20} />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <DashboardCard
            title="Passenger Dashboard"
            description="Book tickets, view your trips, and manage payments."
            icon={<User size={32} />}
            color="bg-blue-50 text-blue-600 border-blue-200"
            onClick={() => handleNavigation('/passenger', ['passenger'])}
            locked={role?.role !== 'admin' && role?.role !== 'passenger'}
          />
          <DashboardCard
            title="Conductor Dashboard"
            description="Verify tickets and manage passengers on your trips."
            icon={<Briefcase size={32} />}
            color="bg-green-50 text-green-600 border-green-200"
            onClick={() => handleNavigation('/conductor', ['conductor'])}
            locked={role?.role !== 'admin' && role?.role !== 'conductor'}
          />
          <DashboardCard
            title="Driver Dashboard"
            description="View your assigned trips and update trip status."
            icon={<Bus size={32} />}
            color="bg-orange-50 text-orange-600 border-orange-200"
            onClick={() => handleNavigation('/driver', ['driver'])}
            locked={role?.role !== 'admin' && role?.role !== 'driver'}
          />
          <DashboardCard
            title="Admin Dashboard"
            description="Manage SACCOs, vehicles, trips, and user roles."
            icon={<Shield size={32} />}
            color="bg-purple-50 text-purple-600 border-purple-200"
            onClick={() => handleNavigation('/admin', ['admin'])}
            locked={role?.role !== 'admin'}
          />
        </div>
      </div>
    </div>
  );
}

function DashboardCard({ title, description, icon, color, onClick, locked }: any) {
  return (
    <button
      onClick={onClick}
      className={`text-left p-6 rounded-xl border-2 transition-all duration-200 ${
        locked ? 'opacity-50 cursor-not-allowed bg-gray-50 border-gray-200' : `hover:shadow-md bg-white ${color}`
      }`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`p-3 rounded-lg ${locked ? 'bg-gray-200 text-gray-500' : color.split(' ')[0] + ' ' + color.split(' ')[1]}`}>
          {icon}
        </div>
        {locked && <Shield size={20} className="text-gray-400" />}
      </div>
      <h3 className={`text-xl font-semibold mb-2 ${locked ? 'text-gray-700' : 'text-gray-900'}`}>{title}</h3>
      <p className="text-gray-500">{description}</p>
    </button>
  );
}
