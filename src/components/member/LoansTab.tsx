import React, { useState } from 'react';
import { Landmark, PlusCircle, CheckCircle2, Clock, XCircle, AlertCircle, ArrowDownLeft, ArrowLeft } from 'lucide-react';
import { UserProfile, Loan, Saving, Settings } from '../../types';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { db } from '../../firebase';
import { collection, addDoc } from 'firebase/firestore';

interface LoansTabProps {
  user: UserProfile;
  loans: Loan[];
  savings: Saving[];
  settings: Settings;
  onOpenPaymentModal: (type: any, refId?: string) => void;
  onNavigateTab: (tab: string) => void;
}

export const LoansTab: React.FC<LoansTabProps> = ({
  user,
  loans,
  savings,
  settings,
  onOpenPaymentModal,
  onNavigateTab,
}) => {
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [amount, setAmount] = useState('');
  const [purpose, setPurpose] = useState('');
  const [period, setPeriod] = useState('3');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const userSavings = savings.filter((s) => s.userId === user.id).reduce((acc, s) => acc + s.amount, 0);
  const maxLoanLimit = userSavings * (settings.maxLoanMultiplier || 3);
  const userLoans = loans.filter((l) => l.userId === user.id);

  const handleRequestLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseInt(amount, 10);
    const months = parseInt(period, 10);

    if (!numAmount || numAmount <= 0) {
      setError('Please enter a valid loan amount.');
      return;
    }
    if (numAmount > maxLoanLimit) {
      setError(`Loan amount exceeds your maximum limit of ${formatCurrency(maxLoanLimit)} (${settings.maxLoanMultiplier || 3}x your savings).`);
      return;
    }
    if (!purpose.trim()) {
      setError('Please specify the purpose of the loan.');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      await addDoc(collection(db, 'loans'), {
        userId: user.id,
        userName: user.fullName,
        amount: numAmount,
        purpose: purpose.trim(),
        repaymentPeriodMonths: months,
        principal: numAmount,
        interestAccrued: 0,
        amountRepaid: 0,
        balance: numAmount,
        dueDate: Date.now() + months * 30 * 24 * 60 * 60 * 1000,
        status: 'pending',
        createdAt: Date.now(),
      });

      await addDoc(collection(db, 'auditLogs'), {
        userId: user.id,
        userName: user.fullName,
        action: 'REQUEST_LOAN',
        details: `Requested loan of ${numAmount} UGX for ${purpose}`,
        createdAt: Date.now(),
      });

      setShowRequestModal(false);
      setAmount('');
      setPurpose('');
    } catch (err: any) {
      setError(err.message || 'Failed to submit loan request');
    } finally {
      setLoading(false);
    }
  };

  const getStatusChip = (status: string) => {
    switch (status) {
      case 'active':
        return <span className="bg-green-100 text-green-800 text-xs px-2.5 py-1 rounded-full font-medium">Active</span>;
      case 'pending':
        return <span className="bg-amber-100 text-amber-800 text-xs px-2.5 py-1 rounded-full font-medium">Pending</span>;
      case 'cleared':
        return <span className="bg-blue-100 text-blue-800 text-xs px-2.5 py-1 rounded-full font-medium">Cleared</span>;
      case 'overdue':
        return <span className="bg-red-100 text-red-800 text-xs px-2.5 py-1 rounded-full font-medium">Overdue</span>;
      default:
        return null;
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
          onClick={() => setShowRequestModal(true)}
          className="bg-[#0033A0] hover:bg-[#002270] text-white px-4 py-2.5 rounded-xl font-semibold text-xs flex items-center gap-2 shadow transition"
        >
          <PlusCircle className="w-4 h-4" /> Request Loan
        </button>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-[#0B1F44]">Loans & Credit</h1>
        <p className="text-xs text-gray-500">Interest rate: {settings.interestRatePerMonth || 10}% per month</p>
      </div>

      {/* Max Limit Card */}
      <div className="bg-gradient-to-r from-[#0033A0] to-[#0075C9] rounded-2xl p-5 text-white shadow-lg">
        <span className="text-xs uppercase text-blue-200 font-semibold tracking-wider block mb-1">Maximum Loan Limit</span>
        <div className="text-3xl font-extrabold mb-2">{formatCurrency(maxLoanLimit)}</div>
        <span className="text-xs text-blue-100 block">
          Based on {settings.maxLoanMultiplier || 3}x your total savings ({formatCurrency(userSavings)})
        </span>
      </div>

      {/* Loans List */}
      <div>
        <h3 className="text-sm font-bold text-[#0B1F44] uppercase tracking-wider mb-3">Your Loan History</h3>
        <div className="space-y-4">
          {userLoans.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center text-gray-500 text-sm shadow-sm border border-blue-50">
              You have no active or past loans.
            </div>
          ) : (
            userLoans.map((l) => (
              <div key={l.id} className="bg-white rounded-2xl p-5 shadow-sm border border-blue-50 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-sm font-bold text-[#0B1F44] block">{l.purpose}</span>
                    <span className="text-xs text-gray-500">Requested: {formatDate(l.createdAt)}</span>
                  </div>
                  {getStatusChip(l.status)}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-gray-100 text-xs">
                  <div>
                    <span className="text-gray-500 block">Principal</span>
                    <span className="font-bold text-[#0B1F44]">{formatCurrency(l.principal)}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Interest Accrued</span>
                    <span className="font-bold text-amber-700">{formatCurrency(l.interestAccrued)}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Outstanding Balance</span>
                    <span className="font-bold text-red-600">{formatCurrency(l.balance)}</span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Due Date</span>
                    <span className="font-bold">{formatDate(l.dueDate)}</span>
                  </div>
                </div>

                {l.status === 'active' && (
                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={() => onOpenPaymentModal('loan_repayment', l.id)}
                      className="bg-[#0075C9] hover:bg-[#005fa3] text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow"
                    >
                      <ArrowDownLeft className="w-4 h-4" /> Repay Loan
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Request Loan Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <h3 className="text-xl font-bold text-[#0B1F44] mb-2">Request Loan</h3>
            <p className="text-xs text-gray-600 mb-4">
              Maximum allowed: {formatCurrency(maxLoanLimit)} at {settings.interestRatePerMonth || 10}% monthly interest.
            </p>

            {error && (
              <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-xl text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleRequestLoan} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Loan Amount (UGX)</label>
                <input
                  type="number"
                  placeholder="e.g. 500000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Purpose of Loan</label>
                <input
                  type="text"
                  placeholder="e.g. School fees / Emergency medical"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Repayment Period (Months)</label>
                <select
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
                >
                  <option value="1">1 Month</option>
                  <option value="3">3 Months</option>
                  <option value="6">6 Months</option>
                  <option value="12">12 Months</option>
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRequestModal(false)}
                  className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2.5 rounded-xl text-sm transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-[#0033A0] hover:bg-[#002270] text-white font-semibold py-2.5 rounded-xl text-sm shadow transition disabled:opacity-50"
                >
                  {loading ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
