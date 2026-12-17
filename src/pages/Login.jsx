import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Lock, User, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { configureLocalAdmin, isLocalAdminConfigured, signInAdmin } from '../lib/adminAuth';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSetup, setIsSetup] = useState(() => !isLocalAdminConfigured());
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      if (isSetup) {
        if (password !== confirmPassword) throw new Error('The passphrases do not match.');
        await configureLocalAdmin(username, password);
      } else {
        await signInAdmin(username, password);
      }
      navigate(location.state?.from?.pathname || '/admin', { replace: true });
    } catch (loginError) {
      console.error('Admin sign-in failed:', loginError);
      setError(loginError.message || 'Unable to sign in. Check your username and password.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-slate-950 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        
        {/* Back to Home */}
        <div className="mb-6">
          <Link to="/home" className="inline-flex items-center text-xs font-bold text-teal-400 hover:text-teal-300 transition-colors">
            <ArrowLeft className="w-4 h-4 mr-1" /> Back to Website
          </Link>
        </div>

        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-teal-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-teal-500/20">
            <Lock className="w-8 h-8 text-teal-400" />
          </div>
          <h2 className="text-2xl font-bold font-serif text-white">{isSetup ? 'Local Admin Demo Setup' : 'Admin Portal Login'}</h2>
          <p className="text-xs text-slate-400 mt-1">Captain Ashfaq Shaheed Degree College, Tank</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs text-center font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5" autoComplete="off">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Admin Name</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                <User className="w-4 h-4" />
              </span>
              <input 
                type="text"
                name="admin_username"
                placeholder="Choose an admin name"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                className="w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-teal-500"
                required 
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Passphrase</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                <Lock className="w-4 h-4" />
              </span>
              <input 
                type={showPassword ? "text" : "password"}
                name="admin_password_field"
                placeholder={isSetup ? 'Choose at least 12 characters' : 'Enter your passphrase'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={isSetup ? 'new-password' : 'current-password'}
                minLength={isSetup ? 12 : undefined}
                className="w-full pl-10 pr-12 py-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-teal-500"
                required 
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {isSetup && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Confirm passphrase</label>
              <input
                type="password"
                name="admin_password_confirmation"
                placeholder="Enter the passphrase again"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                minLength={12}
                className="w-full px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-teal-500"
                required
              />
            </div>
          )}

          <button 
            type="submit" 
            disabled={isSubmitting}
            className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-3.5 rounded-xl shadow-lg transition duration-200 text-sm tracking-wide uppercase disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Please wait…' : isSetup ? 'Create Local Demo Admin' : 'Login to Dashboard'}
          </button>
        </form>

        <div className="mt-6 text-center text-[11px] leading-relaxed text-slate-500">
          This browser-local demo login is only a convenience barrier. Its password hash is stored in this browser profile; it does not secure data from the device owner or replace server authentication. Clearing site data resets the login and removes browser-local records.
        </div>

      </div>
    </div>
  );
}
