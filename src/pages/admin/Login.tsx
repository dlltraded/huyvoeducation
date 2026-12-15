import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, getRememberLogin, setRememberLogin } from '../../lib/supabase';
import { Mail, Lock, Loader2, AlertCircle } from 'lucide-react';

export const Login = () => {
  const SAVED_EMAIL_KEY = 'hve-login-email';
  const [remember, setRemember] = useState<boolean>(() => getRememberLogin());
  const [email, setEmail] = useState(() => {
    try { return getRememberLogin() ? localStorage.getItem(SAVED_EMAIL_KEY) || '' : ''; } catch { return ''; }
  });
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    // Must be set before sign-in so the new session is written to the right storage.
    setRememberLogin(remember);
    try {
      if (remember) localStorage.setItem(SAVED_EMAIL_KEY, email);
      else localStorage.removeItem(SAVED_EMAIL_KEY);
    } catch { /* storage unavailable */ }

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      navigate('/admin/news');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md bg-white rounded-[2rem] shadow-2xl p-8 border border-gray-100">
        <div className="text-center mb-8">
          <img src="/favicon.svg" alt="Huy Võ Education" className="w-16 h-16 mx-auto mb-4" />
          <h1 className="text-3xl font-heading font-bold text-gray-900">Quản trị Website</h1>
          <p className="text-gray-500 mt-2">Đăng nhập để vào trang quản lý</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-700 rounded-xl flex items-center gap-3 text-sm">
            <AlertCircle size={18} className="shrink-0" />
            <p>{error === 'Invalid login credentials' ? 'Sai email hoặc mật khẩu.' : error}</p>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all bg-gray-50 focus:bg-white"
                placeholder="ten@huyvoeducation.vn"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Mật khẩu</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all bg-gray-50 focus:bg-white"
                placeholder="••••••••"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="w-5 h-5 rounded border-gray-300 accent-brand-blue focus:ring-brand-blue"
            />
            <span className="text-sm text-gray-700">
              Ghi nhớ đăng nhập
              <span className="block text-xs text-gray-500">Bỏ chọn nếu dùng máy chung: tự đăng xuất khi đóng trình duyệt.</span>
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-brand-blue hover:bg-brand-blue-dark text-white font-heading font-bold text-lg py-4 rounded-xl shadow-lg hover:shadow-xl transition-all disabled:opacity-70"
          >
            {loading ? <Loader2 className="animate-spin" size={24} /> : 'Đăng nhập'}
          </button>
        </form>
      </div>
    </div>
  );
};
