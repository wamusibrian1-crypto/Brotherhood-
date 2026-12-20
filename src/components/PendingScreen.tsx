import React from 'react';
import { Clock, AlertCircle, LogOut } from 'lucide-react';
import { UserProfile } from '../types';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';

interface PendingScreenProps {
  user: UserProfile;
}

export const PendingScreen: React.FC<PendingScreenProps> = ({ user }) => {
  const isRejected = user.status === 'rejected';

  return (
    <div className="min-h-screen bg-[#F2F5FA] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-8 text-center border border-blue-50">
        <div className="flex justify-center mb-4">
          {isRejected ? (
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center shadow-md">
              <AlertCircle className="w-8 h-8" />
            </div>
          ) : (
            <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center shadow-md animate-pulse">
              <Clock className="w-8 h-8" />
            </div>
          )}
        </div>

        <h2 className="text-2xl font-bold text-[#0B1F44] mb-2">
          {isRejected ? 'Application Rejected' : 'Waiting for Approval'}
        </h2>

        {isRejected ? (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm mb-6 text-left">
            <span className="font-semibold block mb-1">Reason for rejection:</span>
            {user.rejectionReason || 'No reason provided by admin.'}
          </div>
        ) : (
          <p className="text-gray-600 text-sm mb-6">
            Thank you for registering with Brotherhood Savings, <span className="font-semibold">{user.fullName}</span>. Your membership application is currently under review by our executive committee. You will be notified once approved.
          </p>
        )}

        <button
          onClick={() => signOut(auth)}
          className="w-full flex items-center justify-center gap-2 bg-[#0033A0] hover:bg-[#002270] text-white font-semibold py-3 rounded-xl shadow transition"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </div>
  );
};
