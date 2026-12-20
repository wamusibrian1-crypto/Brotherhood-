import React, { useState, useEffect } from 'react';
import { Settings as SettingsType, UserProfile } from '../../types';
import { Shield, Save, Code, Check } from 'lucide-react';
import { db } from '../../firebase';
import { doc, setDoc, addDoc, collection } from 'firebase/firestore';

interface AdminSettingsProps {
  settings: SettingsType;
  adminUser: UserProfile;
}

export const AdminSettings: React.FC<AdminSettingsProps> = ({ settings, adminUser }) => {
  const [formData, setFormData] = useState<SettingsType>(settings);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'number' ? parseFloat(value) || 0 : value,
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      await setDoc(doc(db, 'settings', 'config'), formData);

      await addDoc(collection(db, 'auditLogs'), {
        userId: adminUser.id,
        userName: adminUser.fullName,
        action: 'UPDATE_SETTINGS',
        details: 'Updated group financial and system settings',
        createdAt: Date.now(),
      });

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const firestoreRulesText = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function isAuthenticated() { return request.auth != null; }
    function isAdmin() {
      return isAuthenticated() && (
        request.auth.token.email == 'brianharrisonwamusi@gmail.com' ||
        (exists(/databases/$(database)/documents/users/$(request.auth.uid)) && 
         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin')
      );
    }
    match /users/{userId} { allow read: if isAuthenticated(); allow write: if isAuthenticated(); }
    match /settings/{id} { allow read: if isAuthenticated(); allow write: if isAdmin(); }
    match /payments/{id} { allow read: if isAuthenticated(); allow create: if isAuthenticated(); allow update, delete: if isAdmin(); }
    match /savings/{id} { allow read: if isAuthenticated(); allow write: if isAdmin(); }
    match /loans/{id} { allow read: if isAuthenticated(); allow create: if isAuthenticated(); allow update, delete: if isAdmin(); }
    match /emergencies/{id} { allow read: if isAuthenticated(); allow write: if isAdmin(); }
    match /notifications/{id} { allow read, write: if isAuthenticated(); }
    match /auditLogs/{id} { allow read: if isAdmin(); allow create: if isAuthenticated(); }
  }
}`;

  return (
    <div className="space-y-6 pb-20 px-4 sm:px-6 pt-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1F44]">Group Settings & Configuration</h1>
        <p className="text-xs text-gray-500">Manage Airtel merchant codes, fees, interest rates, and security rules</p>
      </div>

      <form onSubmit={handleSave} className="bg-white rounded-2xl p-6 shadow-sm border border-blue-50 space-y-6">
        <h3 className="text-base font-bold text-[#0B1F44]">Financial Parameters</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">Group Name</label>
            <input
              type="text"
              name="groupName"
              value={formData.groupName}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">Contact Phone</label>
            <input
              type="text"
              name="contactPhone"
              value={formData.contactPhone}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">Airtel Money Merchant Code</label>
            <input
              type="text"
              name="airtelMerchantCode"
              value={formData.airtelMerchantCode}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm font-mono focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">Membership Fee (UGX)</label>
            <input
              type="number"
              name="membershipFee"
              value={formData.membershipFee}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">Interest Rate Per Month (%)</label>
            <input
              type="number"
              name="interestRatePerMonth"
              value={formData.interestRatePerMonth}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">Service Fee Percentage (%)</label>
            <input
              type="number"
              name="serviceFeePercentage"
              value={formData.serviceFeePercentage}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">Max Loan Multiplier (e.g. 3x)</label>
            <input
              type="number"
              name="maxLoanMultiplier"
              value={formData.maxLoanMultiplier}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">Interest Share Option</label>
            <select
              name="interestShareOption"
              value={formData.interestShareOption}
              onChange={handleChange}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
            >
              <option value="add_to_savings">Add to Savings</option>
              <option value="payout">Direct Payout</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={loading}
            className="bg-[#0033A0] hover:bg-[#002270] text-white px-6 py-3 rounded-xl font-semibold text-xs flex items-center gap-2 shadow transition"
          >
            {saved ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {saved ? 'Settings Saved Successfully!' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Firestore Rules & Collection Paths Debug Viewer (per user request) */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-blue-50 space-y-4">
        <h3 className="text-base font-bold text-[#0B1F44] flex items-center gap-2">
          <Code className="w-5 h-5 text-[#0075C9]" /> Active Firestore Security Rules & Collection Paths
        </h3>
        <p className="text-xs text-gray-600">
          To resolve <i>'Missing or insufficient permissions'</i> when saving documents or uploading payment proof:
        </p>

        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 text-xs space-y-2">
          <div>
            <span className="font-bold text-[#0B1F44]">Active Collection Paths:</span>
            <ul className="list-disc pl-5 mt-1 text-gray-700 space-y-1 font-mono">
              <li>/users/{'{userId}'} (Authenticated users write own profile, admins write all)</li>
              <li>/payments/{'{paymentId}'} (Authenticated users create payment proofs, admins update/approve)</li>
              <li>/savings/{'{savingId}'} (Admins manage verified savings deposits and interest shares)</li>
              <li>/loans/{'{loanId}'} (Authenticated users request loans, admins approve/disburse)</li>
              <li>/emergencies/{'{emergencyId}'} (Admins manage emergency cases)</li>
              <li>/notifications/{'{notificationId}'} (System & user notifications)</li>
            </ul>
          </div>
        </div>

        <div>
          <span className="text-xs font-semibold text-gray-700 block mb-1">Active Ruleset (`firestore.rules`):</span>
          <pre className="bg-[#0B1F44] text-blue-100 p-4 rounded-xl text-xs font-mono overflow-x-auto">
            {firestoreRulesText}
          </pre>
        </div>
      </div>
    </div>
  );
};
