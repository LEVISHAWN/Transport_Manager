import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Shield, Lock, ArrowLeft, Mail, Key, User } from 'lucide-react';
import { toast } from 'sonner';

export default function AdminLogin() {
  const { signInWithGoogle, signUpWithEmail, signInWithEmail, user, role } = useAuth();
  const navigate = useNavigate();
  
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [securityKey, setSecurityKey] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // If already logged in as admin, redirect
  if (user && role?.role === 'admin') {
    navigate('/admin');
    return null;
  }

  const handleAdminAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!securityKey) {
      toast.error('Please enter the security key.');
      return;
    }

    // In a real app, this would be validated securely on the backend.
    // For this prototype, we use a hardcoded key.
    if (securityKey !== 'SECURE_ADMIN_2026') {
      toast.error('Invalid security key.');
      return;
    }

    setIsAuthenticating(true);
    try {
      if (authMode === 'signup') {
        await signUpWithEmail(email, password, fullName, undefined, securityKey);
        toast.success('Admin account created successfully.');
      } else {
        // For signin, we just sign in. The role is already admin in DB.
        // But we can pass the security key to upgrade them if they weren't admin.
        sessionStorage.setItem('adminCode', securityKey);
        await signInWithEmail(email, password);
        toast.success('Admin authentication successful.');
      }
      navigate('/admin');
    } catch (error: any) {
      if (error.code === 'auth/email-already-in-use' || error.message?.includes('auth/email-already-in-use')) {
        toast.error('This email is already registered. Please sign in instead.');
        setAuthMode('signin');
      } else if (error.code === 'auth/invalid-credential' || error.message?.includes('auth/invalid-credential')) {
        toast.error('Invalid email or password. Please check your credentials and try again.');
      } else {
        console.error('Admin auth error:', error);
        toast.error(error.message || 'Authentication failed.');
      }
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleGoogleAuth = async () => {
    if (!securityKey) {
      toast.error('Please enter the security key first.');
      return;
    }
    if (securityKey !== 'SECURE_ADMIN_2026') {
      toast.error('Invalid security key.');
      return;
    }
    setIsAuthenticating(true);
    try {
      await signInWithGoogle(undefined, securityKey);
      toast.success('Admin authentication successful.');
      navigate('/admin');
    } catch (error) {
      console.error('Admin auth error:', error);
      toast.error('Authentication failed.');
      setIsAuthenticating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-gray-800 rounded-2xl shadow-2xl border border-gray-700 p-8">
        <button 
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-8"
        >
          <ArrowLeft size={16} /> Back to Hub
        </button>

        <div className="w-16 h-16 bg-purple-500/20 text-purple-400 rounded-full flex items-center justify-center mx-auto mb-6">
          <Shield size={32} />
        </div>
        
        <h1 className="text-2xl font-bold text-white text-center mb-2">Admin Portal</h1>
        <p className="text-gray-400 text-center mb-8">
          {authMode === 'signup' ? 'Create a high-security admin account.' : 'High-security access for system administrators.'}
        </p>
        
        <form onSubmit={handleAdminAuth} className="space-y-4 mb-6">
          {authMode === 'signup' && (
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Full Name</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User size={18} className="text-gray-500" />
                </div>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-600 text-white rounded-lg pl-10 p-2.5 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
                  placeholder="Admin Name"
                  required
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Email Address</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail size={18} className="text-gray-500" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-gray-900 border border-gray-600 text-white rounded-lg pl-10 p-2.5 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
                placeholder="admin@example.com"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Key size={18} className="text-gray-500" />
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-gray-900 border border-gray-600 text-white rounded-lg pl-10 p-2.5 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Admin Security Key</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock size={18} className="text-gray-500" />
              </div>
              <input
                type="password"
                value={securityKey}
                onChange={(e) => setSecurityKey(e.target.value)}
                placeholder="Enter security key"
                className="w-full bg-gray-900 border border-gray-600 text-white rounded-lg pl-10 p-2.5 focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all"
                required
              />
            </div>
            <p className="text-xs text-gray-500 mt-2">Hint: SECURE_ADMIN_2026</p>
          </div>

          <button
            type="submit"
            disabled={isAuthenticating}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
          >
            {isAuthenticating ? 'Authenticating...' : (authMode === 'signup' ? 'Create Admin Account' : 'Sign In as Admin')}
          </button>
        </form>

        <div className="relative mb-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-700"></div>
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="px-2 bg-gray-800 text-gray-400">Or continue with</span>
          </div>
        </div>

        <button
          onClick={handleGoogleAuth}
          disabled={isAuthenticating}
          className="w-full bg-gray-900 border border-gray-700 hover:bg-gray-700 text-white font-medium py-2.5 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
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
            <p className="text-gray-400">
              Already have an admin account?{' '}
              <button onClick={() => setAuthMode('signin')} className="text-purple-400 font-medium hover:underline">
                Sign In
              </button>
            </p>
          ) : (
            <p className="text-gray-400">
              Need a new admin account?{' '}
              <button onClick={() => setAuthMode('signup')} className="text-purple-400 font-medium hover:underline">
                Sign Up
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
