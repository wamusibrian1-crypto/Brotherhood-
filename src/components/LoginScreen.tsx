import React, { useState } from 'react';
import { Shield, Mail, Lock, AlertCircle, ArrowRight, Sparkles } from 'lucide-react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { auth, db } from '../firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

interface LoginScreenProps {
  onSwitchToRegister: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onSwitchToRegister }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError(null);
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err: any) {
      setError(err.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string, isAdmin: boolean) => {
    try {
      setLoading(true);
      setError(null);
      const demoPass = 'password123';
      let userCred;
      try {
        userCred = await signInWithEmailAndPassword(auth, demoEmail, demoPass);
      } catch (authErr) {
        // Create if doesn't exist
        userCred = await createUserWithEmailAndPassword(auth, demoEmail, demoPass);
      }

      const uid = userCred.user.uid;
      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);

      if (!userSnap.exists()) {
        await setDoc(userRef, {
          id: uid,
          email: demoEmail,
          fullName: isAdmin ? 'Admin Brian' : 'John Teacher',
          phone: '+256770123456',
          idNumber: isAdmin ? 'CM99999999A' : 'CM12345678B',
          school: isAdmin ? 'Brotherhood HQ' : 'Kampala Primary School',
          nextOfKinName: 'Jane Doe',
          nextOfKinPhone: '+256780000000',
          role: isAdmin ? 'admin' : 'member',
          status: 'active',
          createdAt: Date.now(),
        });

        // Add sample savings if member
        if (!isAdmin) {
          await setDoc(doc(db, 'savings', `${uid}_membership`), {
            userId: uid,
            userName: 'John Teacher',
            amount: 50000,
            type: 'membership',
            createdAt: Date.now(),
          });
          await setDoc(doc(db, 'savings', `${uid}_dep1`), {
            userId: uid,
            userName: 'John Teacher',
            amount: 250000,
            type: 'deposit',
            createdAt: Date.now(),
          });
        }
      }
    } catch (err: any) {
      setError(err.message || 'Demo login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setError('Please enter your email address first to reset password.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setResetSent(true);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to send password reset email.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F5FA] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-[#0033A0] rounded-2xl flex items-center justify-center shadow-xl text-white">
            <Shield className="w-9 h-9" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-[#0B1F44]">
          Brotherhood Savings
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          Teachers' Savings & Investment Group
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow-xl sm:rounded-2xl sm:px-10 border border-blue-50 space-y-6">
          {/* Quick Demo Logins */}
          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 text-center space-y-3">
            <span className="text-xs font-bold text-[#0033A0] uppercase tracking-wider block flex items-center justify-center gap-1">
              <Sparkles className="w-4 h-4 text-[#0075C9]" /> Quick Demo Logins
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleDemoLogin('brianharrisonwamusi@gmail.com', true)}
                disabled={loading}
                className="bg-[#0033A0] hover:bg-[#002270] text-white py-2.5 px-3 rounded-xl text-xs font-semibold shadow transition"
              >
                Login as Admin
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin('teacher.john@school.ug', false)}
                disabled={loading}
                className="bg-[#0075C9] hover:bg-[#005fa3] text-white py-2.5 px-3 rounded-xl text-xs font-semibold shadow transition"
              >
                Login as Member
              </button>
            </div>
          </div>

          <div className="relative flex py-2 items-center">
            <div className="flex-grow border-t border-gray-200"></div>
            <span className="flex-shrink mx-4 text-gray-400 text-xs uppercase">Or sign in with email</span>
            <div className="flex-grow border-t border-gray-200"></div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {resetSent && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl text-sm">
              Password reset email sent! Check your inbox.
            </div>
          )}

          <form className="space-y-4" onSubmit={handleLogin}>
            <div>
              <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">
                Email Address
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Mail className="w-5 h-5" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
                  placeholder="teacher@school.ac.ug"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">
                Password
              </label>
              <div className="relative rounded-xl shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Lock className="w-5 h-5" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <button
                type="button"
                onClick={handleForgotPassword}
                className="font-medium text-[#0075C9] hover:text-[#0033A0]"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center gap-2 py-3 px-4 border border-transparent rounded-xl shadow-md text-sm font-semibold text-white bg-[#0033A0] hover:bg-[#002270] transition disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="text-center pt-2">
            <p className="text-sm text-gray-600">
              Not a member yet?{' '}
              <button
                onClick={onSwitchToRegister}
                className="font-semibold text-[#0075C9] hover:text-[#0033A0]"
              >
                Join the brotherhood
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
