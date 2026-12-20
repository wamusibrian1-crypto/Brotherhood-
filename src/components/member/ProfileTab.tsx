import React from 'react';
import { User, Phone, Mail, CreditCard, Building, Users, FileText, Bell, LogOut, Check, ArrowLeft } from 'lucide-react';
import { UserProfile, NotificationItem, Saving, Loan, Payment, Settings } from '../../types';
import { generateStatementPDF } from '../../utils/pdf';
import { signOut } from 'firebase/auth';
import { auth, db } from '../../firebase';
import { doc, updateDoc } from 'firebase/firestore';

interface ProfileTabProps {
  user: UserProfile;
  notifications: NotificationItem[];
  savings: Saving[];
  loans: Loan[];
  payments: Payment[];
  settings: Settings;
  onNavigateTab: (tab: string) => void;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({
  user,
  notifications,
  savings,
  loans,
  payments,
  settings,
  onNavigateTab,
}) => {
  const userNotifications = notifications.filter((n) => n.userId === user.id);

  const markAsRead = async (notifId: string) => {
    try {
      await updateDoc(doc(db, 'notifications', notifId), { read: true });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 pb-20 px-4 pt-6">
      <div className="flex justify-between items-center">
        <button
          onClick={() => onNavigateTab('home')}
          className="flex items-center gap-1.5 text-xs font-semibold text-[#0033A0] bg-blue-50 px-3 py-2 rounded-xl hover:bg-blue-100 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button
          onClick={() => signOut(auth)}
          className="bg-red-50 text-red-600 hover:bg-red-100 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-[#0B1F44]">My Profile</h1>
        <p className="text-xs text-gray-500">Manage your account and notifications</p>
      </div>

      {/* User Card */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-blue-50 space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-[#0033A0] text-white rounded-2xl flex items-center justify-center text-2xl font-bold shadow-md">
            {user.fullName.charAt(0)}
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#0B1F44]">{user.fullName}</h2>
            <span className="text-xs text-gray-500 block">{user.email}</span>
            <span className="inline-block mt-1 bg-green-100 text-green-800 text-xs px-2.5 py-0.5 rounded-full font-medium uppercase">
              {user.status} Member
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-gray-100 text-xs">
          <div className="flex items-center gap-2.5 text-gray-700">
            <Phone className="w-4 h-4 text-[#0075C9]" />
            <span>{user.phone}</span>
          </div>
          <div className="flex items-center gap-2.5 text-gray-700">
            <CreditCard className="w-4 h-4 text-[#0075C9]" />
            <span>NIN: {user.idNumber}</span>
          </div>
          <div className="flex items-center gap-2.5 text-gray-700">
            <Building className="w-4 h-4 text-[#0075C9]" />
            <span>{user.school}</span>
          </div>
          <div className="flex items-center gap-2.5 text-gray-700">
            <Users className="w-4 h-4 text-[#0075C9]" />
            <span>Next of Kin: {user.nextOfKinName} ({user.nextOfKinPhone})</span>
          </div>
        </div>

        <div className="pt-2">
          <button
            onClick={() => generateStatementPDF(user, savings, loans, payments, settings)}
            className="w-full bg-[#0033A0] hover:bg-[#002270] text-white py-2.5 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 shadow transition"
          >
            <FileText className="w-4 h-4" /> Download Official Statement (PDF)
          </button>
        </div>
      </div>

      {/* Notifications */}
      <div>
        <h3 className="text-sm font-bold text-[#0B1F44] uppercase tracking-wider mb-3 flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#0075C9]" /> Notifications
        </h3>
        <div className="space-y-3">
          {userNotifications.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center text-gray-500 text-sm shadow-sm border border-blue-50">
              No notifications yet.
            </div>
          ) : (
            userNotifications.map((n) => (
              <div
                key={n.id}
                className={`bg-white rounded-2xl p-4 shadow-sm border ${
                  n.read ? 'border-gray-100 opacity-80' : 'border-blue-200 bg-blue-50/30'
                } flex items-start justify-between`}
              >
                <div>
                  <h4 className="text-sm font-bold text-[#0B1F44] mb-1">{n.title}</h4>
                  <p className="text-xs text-gray-600">{n.message}</p>
                </div>
                {!n.read && (
                  <button
                    onClick={() => markAsRead(n.id)}
                    className="text-xs text-[#0075C9] font-semibold hover:underline flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Mark read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
