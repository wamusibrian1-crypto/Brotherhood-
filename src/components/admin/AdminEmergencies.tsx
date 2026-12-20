import React, { useState } from 'react';
import { HeartHandshake, PlusCircle, Check, AlertCircle } from 'lucide-react';
import { Emergency, UserProfile } from '../../types';
import { formatCurrency } from '../../utils/helpers';
import { db } from '../../firebase';
import { collection, addDoc, updateDoc, doc } from 'firebase/firestore';

interface AdminEmergenciesProps {
  emergencies: Emergency[];
  adminUser: UserProfile;
}

export const AdminEmergencies: React.FC<AdminEmergenciesProps> = ({ emergencies, adminUser }) => {
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [beneficiary, setBeneficiary] = useState('');
  const [description, setDescription] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseInt(targetAmount, 10);
    if (!target || target <= 0) return;

    try {
      setLoading(true);
      await addDoc(collection(db, 'emergencies'), {
        title: title.trim(),
        beneficiary: beneficiary.trim(),
        description: description.trim(),
        targetAmount: target,
        raisedAmount: 0,
        status: 'open',
        payoutRecorded: false,
        createdAt: Date.now(),
      });

      await addDoc(collection(db, 'auditLogs'), {
        userId: adminUser.id,
        userName: adminUser.fullName,
        action: 'CREATE_EMERGENCY',
        details: `Opened emergency case: ${title} (Target: ${target})`,
        createdAt: Date.now(),
      });

      setShowModal(false);
      setTitle('');
      setBeneficiary('');
      setDescription('');
      setTargetAmount('');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleRecordPayout = async (emergencyId: string) => {
    try {
      await updateDoc(doc(db, 'emergencies', emergencyId), {
        status: 'closed',
        payoutRecorded: true,
      });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 pb-20 px-4 sm:px-6 pt-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F44]">Emergency & Bereavement Cases</h1>
          <p className="text-xs text-gray-500">Manage support contributions and payouts</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="bg-[#0033A0] hover:bg-[#002270] text-white px-4 py-2.5 rounded-xl font-semibold text-xs flex items-center gap-2 shadow transition"
        >
          <PlusCircle className="w-4 h-4" /> Open Emergency Case
        </button>
      </div>

      <div className="space-y-4">
        {emergencies.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-gray-500 text-sm shadow-sm border border-blue-50">
            No emergency cases created yet.
          </div>
        ) : (
          emergencies.map((e) => {
            const progress = Math.min(100, Math.round((e.raisedAmount / e.targetAmount) * 100));

            return (
              <div key={e.id} className="bg-white rounded-2xl p-6 shadow-sm border border-blue-50 space-y-4">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-bold text-[#0B1F44]">{e.title}</h3>
                    <span className="text-xs text-gray-500">Beneficiary: <b>{e.beneficiary}</b></span>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-medium uppercase ${
                      e.status === 'open' ? 'bg-amber-100 text-amber-800' : 'bg-green-100 text-green-800'
                    }`}
                  >
                    {e.status}
                  </span>
                </div>

                <p className="text-sm text-gray-700">{e.description}</p>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1">
                    <span>Raised: {formatCurrency(e.raisedAmount)}</span>
                    <span>Target: {formatCurrency(e.targetAmount)} ({progress}%)</span>
                  </div>
                  <div className="w-full bg-gray-200 h-2.5 rounded-full overflow-hidden">
                    <div className="bg-[#0033A0] h-full rounded-full" style={{ width: `${progress}%` }} />
                  </div>
                </div>

                {e.status === 'open' && (
                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={() => handleRecordPayout(e.id)}
                      className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow transition"
                    >
                      Record Payout to Beneficiary
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="text-xl font-bold text-[#0B1F44]">Open Emergency Case</h3>
            <form onSubmit={handleCreateCase} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Case Title</label>
                <input
                  type="text"
                  placeholder="e.g. Bereavement Support for Colleague"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Beneficiary Name</label>
                <input
                  type="text"
                  placeholder="e.g. Family of Late John"
                  value={beneficiary}
                  onChange={(e) => setBeneficiary(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Details regarding the emergency case..."
                  className="w-full border border-gray-300 rounded-xl p-3 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none h-24"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Target Amount (UGX)</label>
                <input
                  type="number"
                  placeholder="e.g. 2000000"
                  value={targetAmount}
                  onChange={(e) => setTargetAmount(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
                  required
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-xl font-semibold text-xs transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-[#0033A0] hover:bg-[#002270] text-white py-2.5 rounded-xl font-semibold text-xs shadow transition"
                >
                  Create Case
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
