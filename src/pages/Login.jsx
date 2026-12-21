import { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { Lock, Mail, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { signInAdmin } from '../lib/adminAuth';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogin = async (event) => {
    event.preventDefault(); setError(''); setIsSubmitting(true);
    try {
      await signInAdmin(email, password);
      navigate(location.state?.from?.pathname || '/admin', { replace: true });
    } catch (loginError) {
      console.error('Admin sign-in failed:', loginError);
      setError(loginError.message || 'Unable to sign in. Check your email and password.');
    } finally { setIsSubmitting(false); }
  };

  return <div className="min-h-screen bg-slate-900 flex items-center justify-center px-4">
    <div className="max-w-md w-full bg-slate-950 border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
      <div className="mb-6"><Link to="/home" className="inline-flex items-center text-xs font-bold text-teal-400 hover:text-teal-300"><ArrowLeft className="w-4 h-4 mr-1" /> Back to Website</Link></div>
      <div className="text-center mb-8"><div className="w-16 h-16 bg-teal-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-teal-500/20"><Lock className="w-8 h-8 text-teal-400" /></div><h2 className="text-2xl font-bold font-serif text-white">Admin Portal Login</h2><p className="text-xs text-slate-400 mt-1">Captain Ashfaq Shaheed Degree College, Tank</p></div>
      {error && <div role="alert" className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs text-center font-semibold">{error}</div>}
      <form onSubmit={handleLogin} className="space-y-5" autoComplete="on">
        <div><label htmlFor="admin-email" className="block text-xs font-semibold text-slate-300 mb-1">Email</label><div className="relative"><span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500"><Mail className="w-4 h-4" /></span><input id="admin-email" type="email" name="email" placeholder="muhammadsaadweb10@gmail.com" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" className="w-full pl-10 pr-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-teal-500" required /></div></div>
        <div><label htmlFor="admin-password" className="block text-xs font-semibold text-slate-300 mb-1">Password</label><div className="relative"><span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500"><Lock className="w-4 h-4" /></span><input id="admin-password" type={showPassword ? 'text' : 'password'} name="password" placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" className="w-full pl-10 pr-12 py-3 bg-slate-900 border border-slate-800 rounded-xl text-sm text-white focus:outline-none focus:border-teal-500" required /><button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-white">{showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button></div></div>
        <button type="submit" disabled={isSubmitting} className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-3.5 rounded-xl shadow-lg transition duration-200 text-sm tracking-wide uppercase disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? 'Signing in…' : 'Login to Dashboard'}</button>
      </form>
      <p className="mt-6 text-center text-[11px] text-slate-500">Sign in with your authorized college administrator or staff account.</p>
    </div>
  </div>;
}
