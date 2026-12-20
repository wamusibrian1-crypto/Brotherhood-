import React from 'react';
import { PlusCircle, PiggyBank, TrendingUp, CheckCircle2, ArrowLeft } from 'lucide-react';
import { UserProfile, Saving } from '../../types';
import { formatCurrency, formatDate } from '../../utils/helpers';

interface SavingsTabProps {
  user: UserProfile;
  savings: Saving[];
  onOpenPaymentModal: (type: any) => void;
  onNavigateTab: (tab: string) => void;
}

export const SavingsTab: React.FC<SavingsTabProps> = ({ user, savings, onOpenPaymentModal, onNavigateTab }) => {
  const userSavings = savings.filter((s) => s.userId === user.id);
  const totalSavings = userSavings.reduce((acc, s) => acc + s.amount, 0);
  const totalInterestEarned = userSavings
    .filter((s) => s.type === 'interest_share')
    .reduce((acc, s) => acc + s.amount, 0);

  return (
    <div className="space-y-6 pb-20 px-4 pt-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => onNavigateTab('home')}
          className="flex items-center gap-1.5 text-xs font-semibold text-[#0033A0] bg-blue-50 px-3 py-2 rounded-xl hover:bg-blue-100 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button
          onClick={() => onOpenPaymentModal('savings_deposit')}
          className="bg-[#0033A0] hover:bg-[#002270] text-white px-4 py-2.5 rounded-xl font-semibold text-xs flex items-center gap-2 shadow transition"
        >
          <PlusCircle className="w-4 h-4" /> Deposit Savings
        </button>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-[#0B1F44]">My Savings</h1>
        <p className="text-xs text-gray-500">Track your savings and interest shares</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-blue-50">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-blue-50 text-[#0033A0] rounded-xl flex items-center justify-center">
              <PiggyBank className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Total Savings</span>
          </div>
          <div className="text-3xl font-extrabold text-[#0B1F44]">{formatCurrency(totalSavings)}</div>
        </div>

        <div className="bg-white rounded-2xl p-5 shadow-sm border border-blue-50">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-green-50 text-green-700 rounded-xl flex items-center justify-center">
              <TrendingUp className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Interest Earned</span>
          </div>
          <div className="text-3xl font-extrabold text-green-700">{formatCurrency(totalInterestEarned)}</div>
        </div>
      </div>

      {/* Savings History */}
      <div>
        <h3 className="text-sm font-bold text-[#0B1F44] uppercase tracking-wider mb-3">Deposit & Interest History</h3>
        <div className="bg-white rounded-2xl shadow-sm border border-blue-50 divide-y divide-gray-100 overflow-hidden">
          {userSavings.length === 0 ? (
            <div className="p-8 text-center text-gray-500 text-sm">
              No savings records found yet. Click deposit to add savings.
            </div>
          ) : (
            userSavings.map((s) => (
              <div key={s.id} className="p-4 flex items-center justify-between hover:bg-gray-50 transition">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0033A0] flex items-center justify-center font-bold">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-sm font-bold text-[#0B1F44] block capitalize">
                      {s.type.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-gray-500">{formatDate(s.createdAt)}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-sm font-extrabold text-[#0B1F44] block">
                    +{formatCurrency(s.amount)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
