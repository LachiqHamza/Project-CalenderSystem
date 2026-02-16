import React, { useState, useEffect } from 'react';
import authService from '../services/authService';
import type { UserRole } from '../services/authService';
import { useNavigate } from 'react-router-dom';


const LoginPage: React.FC = () => {
  const [usernames, setUsernames] = useState<string[]>([]);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingUsernames, setIsLoadingUsernames] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUsernames = async () => {
      try {
        setIsLoadingUsernames(true);
        const list = await authService.getUsernames();
        setUsernames(list);
        setError('');
      } catch (err) {
        console.error('Error loading usernames:', err);
        setError('Failed to load usernames. Using demo list.');
        setUsernames([
          "[T0160_SG_PRO] Afaf EL KHOUFAIRI",
          "[T0160_SG_PRO] Augris Franck",
          "Mohammed EL FOUIRI",
          "Admin User",
          "Test User"
        ]);
      } finally {
        setIsLoadingUsernames(false);
      }
    };
    fetchUsernames();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    if (!username || !password) {
      setError('Please select a username and enter password');
      setIsLoading(false);
      return;
    }

    try {
      const result = await authService.login(username, password);

      if (result.success) {
        const role: UserRole = authService.getRole() || 'UNKNOWN';

        
        switch (role) {
          case 'SUPERVISEUR':
            navigate('/supervisor');
            break;
          case 'ENQUETEUR':
            navigate('/enqueteur');
            break;
          case 'ADMIN':
            navigate('/admin');
            break;
          default:
            navigate('/unauthorized');
        }
      } else {
        setError(result.error || 'Login failed');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const truncateUsername = (name: string) =>
    name.length > 35 ? `${name.substring(0, 32)}...` : name;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-32 w-80 h-80 bg-purple-500/20 rounded-full blur-3xl animate-float"></div>
        <div className="absolute -bottom-40 -left-32 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl animate-float animation-delay-2000"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl animate-pulse"></div>
      </div>

      {/* Login form */}
      <div className="relative w-full max-w-md">
        <div className="bg-white/5 backdrop-blur-2xl rounded-3xl shadow-2xl border border-white/10 overflow-hidden">
          <div className="p-8 pb-6 text-center">
            <div className="w-64 h-32 mx-auto mb-4 flex items-center justify-center">
              <img src="/logoterrain360.png" alt="Logo" className="w-full h-full p-2" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">Welcome to Terrain360</h1>
          </div>

          <div className="p-8 pt-4">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Username */}
              <div>
                <label className="block text-sm font-semibold text-gray-300 mb-3">Username</label>
                <select
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white"
                  required
                  disabled={isLoading || isLoadingUsernames}
                >
                  <option value="">
                    {isLoadingUsernames ? 'Loading usernames...' : 'Select your username'}
                  </option>
                  {usernames.map((u) => (
                    <option key={u} value={u} className="bg-slate-800 py-2 truncate" title={u}>
                      {truncateUsername(u)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Password */}
              <div>
                <label className="block text-sm font-semibold text-gray-300 mb-3">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3.5 bg-white/5 border border-white/10 rounded-xl text-white"
                  placeholder="Enter your password"
                  required
                  disabled={isLoading}
                />
              </div>

              {/* Error */}
              {error && (
                <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                  <span className="text-red-300 text-sm font-medium">{error}</span>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={isLoading || isLoadingUsernames || usernames.length === 0}
                className="w-full bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 text-white py-3.5 px-4 rounded-xl font-semibold shadow-lg disabled:opacity-50"
              >
                {isLoading ? 'Signing in...' : 'Sign in to Terrain360'}
              </button>
            </form>
          </div>
        </div>

        <div className="text-center mt-6">
          <p className="text-sm text-gray-400">© 2025 Terrain360 • Secure Authentication</p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
