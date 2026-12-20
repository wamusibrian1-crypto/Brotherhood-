import React, { useState } from 'react';
import { TrendingUp, Check, DollarSign, AlertCircle } from 'lucide-react';
import { UserProfile, Saving, Settings, Payment } from '../../types';
import { formatCurrency } from '../../utils/helpers';
import { db } from '../../firebase';
import { addDoc, collection } from 'firebase/firestore';
import confetti from 'canvas-confetti';

interface AdminInterestProps {
  users: UserProfile[];
  savings: Saving[];
  payments: Payment[];
  settings: Settings;
  adminUser: UserProfile;
}

export const AdminInterest: React.FC<AdminInterestProps> = ({
  users,
  savings,
  payments,
  settings,
  adminUser,
}) => {
  const [month, setMonth] = useState('2026-12');
  const [totalInterestPool, setTotalInterestPool] = useState('500000');
  const [distributed, setDistributed] = useState(false);

  const activeMembers = users.filter((u) => u.status === 'active');
  const totalGroupSavings = savings.reduce((acc, s) => acc + s.amount, 0);

  const poolNum = parseInt(totalInterestPool, 10) || 0;
  const serviceFeePercent = settings.serviceFeePercentage || 10;
  const serviceFeeAmount = Math.floor((poolNum * serviceFeePercent) / 100);
  const memberSharePool = poolNum - serviceFeeAmount;

  const distributionPreview = activeMembers.map((member) => {
    const memberSavings = savings.filter((s) => s.userId === member.id).reduce((acc, s) => acc + s.amount, 0);
    const percentage = totalGroupSavings > 0 ? (memberSavings / totalGroupSavings) * 100 : 0;
    const rawShare = totalGroupSavings > 0 ? (memberSavings / totalGroupSavings) * memberSharePool : 0;
    const roundedShare = Math.floor(rawShare); // whole numbers, rounded down

    return {
      memberId: member.id,
      memberName: member.fullName,
      savings: memberSavings,
      percentage: percentage.toFixed(2),
      share: roundedShare,
    };
  });

  const totalDistributedShares = distributionPreview.reduce((acc, d) => acc + d.share, 0);
  const leftoverToServiceFee = memberSharePool - totalDistributedShares;
  const finalServiceFee = serviceFeeAmount + leftoverToServiceFee;

  const handleConfirmDistribution = async () => {
    try {
      for (const item of distributionPreview) {
        if (item.share > 0) {
          if (settings.interestShareOption === 'add_to_savings') {
            await addDoc(collection(db, 'savings'), {
              userId: item.memberId,
              userName: item.memberName,
              amount: item.share,
              type: 'interest_share',
              referenceId: `interest_${month}`,
              createdAt: Date.now(),
            });
          }

          await addDoc(collection(db, 'notifications'), {
            userId: item.memberId,
            title: 'Interest Share Distributed',
            message: `You have received ${formatCurrency(item.share)} as your share of interest for ${month}.`,
            read: false,
            createdAt: Date.now(),
          });
        }
      }

      await addDoc(collection(db, 'auditLogs'), {
        userId: adminUser.id,
        userName: adminUser.fullName,
        action: 'MONTHLY_INTEREST_DISTRIBUTION',
        details: `Distributed ${poolNum} UGX interest pool for ${month}. Service fee earned: ${finalServiceFee}`,
        createdAt: Date.now(),
      });

      setDistributed(true);
      confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 pb-20 px-4 sm:px-6 pt-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1F44]">Monthly Interest Distribution</h1>
        <p className="text-xs text-gray-500">Split interest pool: {serviceFeePercent}% service fee, 90% shared among members</p>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-blue-50 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">Select Month</label>
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">Total Interest Pool Collected (UGX)</label>
          <input
            type="number"
            value={totalInterestPool}
            onChange={(e) => setTotalInterestPool(e.target.value)}
            className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
          />
        </div>
      </div>

      {/* Breakdown Card */}
      <div className="bg-gradient-to-r from-[#0033A0] to-[#0075C9] rounded-2xl p-6 text-white shadow-lg grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <span className="text-xs uppercase text-blue-200 block mb-1">Total Pool</span>
          <span className="text-2xl font-extrabold">{formatCurrency(poolNum)}</span>
        </div>
        <div>
          <span className="text-xs uppercase text-blue-200 block mb-1">Service Fee ({serviceFeePercent}%)</span>
          <span className="text-2xl font-extrabold">{formatCurrency(finalServiceFee)}</span>
        </div>
        <div>
          <span className="text-xs uppercase text-blue-200 block mb-1">Member Share Pool</span>
          <span className="text-2xl font-extrabold">{formatCurrency(memberSharePool)}</span>
        </div>
      </div>

      {/* Preview Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-blue-50 overflow-x-auto space-y-4">
        <div className="p-4 flex justify-between items-center border-b border-gray-100">
          <h3 className="text-base font-bold text-[#0B1F44]">Member Shares Preview ({activeMembers.length} Active Members)</h3>
          <button
            onClick={handleConfirmDistribution}
            disabled={distributed}
            className="bg-[#0033A0] hover:bg-[#002270] text-white px-5 py-2.5 rounded-xl font-semibold text-xs shadow transition disabled:opacity-50"
          >
            {distributed ? 'Distributed Successfully ✓' : 'Confirm & Distribute Interest'}
          </button>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 text-gray-500 uppercase font-semibold">
            <tr>
              <th className="p-4">Member Name</th>
              <th className="p-4">Savings Balance</th>
              <th className="p-4">Share %</th>
              <th className="p-4">Interest Share Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {distributionPreview.map((item) => (
              <tr key={item.memberId} className="hover:bg-gray-50">
                <td className="p-4 font-bold text-[#0B1F44]">{item.memberName}</td>
                <td className="p-4 text-gray-700">{formatCurrency(item.savings)}</td>
                <td className="p-4">{item.percentage}%</td>
                <td className="p-4 font-extrabold text-green-700">{formatCurrency(item.share)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
