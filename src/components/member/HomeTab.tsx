import React, { useState } from 'react';
import { Eye, EyeOff, PlusCircle, ArrowDownLeft, Landmark, CreditCard, HeartHandshake, FileText, CheckCircle2, Clock, XCircle, ArrowUpRight } from 'lucide-react';
import { UserProfile, Saving, Loan, Payment, Settings } from '../../types';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { generateStatementPDF } from '../../utils/pdf';

interface HomeTabProps {
  user: UserProfile;
  savings: Saving[];
  loans: Loan[];
  payments: Payment[];
  settings: Settings;
  onOpenPaymentModal: (type?: any) => void;
  onNavigateTab: (tab: string) => void;
}

export const HomeTab: React.FC<HomeTabProps> = ({
  user,
  savings,
  loans,
  payments,
  settings,
  onOpenPaymentModal,
  onNavigateTab,
}) => {
  const [showBalance, setShowBalance] = useState(true);

  const totalSavings = savings.reduce((acc, s) => acc + s.amount, 0);
  const activeLoan = loans.find((l) => l.status === 'active' || l.status === 'overdue');
  const userPayments = payments.filter((p) => p.userId === user.id).slice(0, 5);

  const getStatusChip = (status: string) => {
    switch (status) {
      case 'approved':
      case 'active':
      case 'cleared':
        return (
          <span className="bg-green-100 text-green-800 text-xs px-2.5 py-1 rounded-full font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Approved
          </span>
        );
      case 'pending':
        return (
          <span className="bg-amber-100 text-amber-800 text-xs px-2.5 py-1 rounded-full font-medium flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Pending
          </span>
        );
      case 'rejected':
      case 'overdue':
        return (
          <span className="bg-red-100 text-red-800 text-xs px-2.5 py-1 rounded-full font-medium flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5" /> {status === 'overdue' ? 'Overdue' : 'Rejected'}
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="bg-[#0033A0] text-white p-6 rounded-b-3xl shadow-lg">
        <div className="flex justify-between items-center mb-6">
          <div>
            <span className="text-xs text-blue-200 uppercase font-semibold">Welcome back,</span>
            <h1 className="text-2xl font-bold">{user.fullName}</h1>
            <span className="text-xs text-blue-100 block mt-0.5">{user.school}</span>
          </div>
          <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center font-bold text-lg">
            {user.fullName.charAt(0)}
          </div>
        </div>

        {/* Balance Card */}
        <div className="bg-gradient-to-r from-[#0075C9] to-[#005fa3] rounded-2xl p-5 shadow-xl text-white relative overflow-hidden">
          <div className="absolute -right-6 -bottom-6 w-32 h-32 bg-white/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs uppercase font-medium text-blue-100 tracking-wider">Total Savings Balance</span>
            <button
              onClick={() => setShowBalance(!showBalance)}
              className="text-white/80 hover:text-white p-1"
            >
              {showBalance ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          <div className="text-3xl font-extrabold tracking-tight mb-4">
            {showBalance ? formatCurrency(totalSavings) : '••••••••'}
          </div>

          <div className="flex gap-4 pt-3 border-t border-white/20 text-xs">
            <div>
              <span className="text-blue-100 block">Active Loan</span>
              <span className="font-bold">{activeLoan ? formatCurrency(activeLoan.balance) : 'No Loan'}</span>
            </div>
            <div>
              <span className="text-blue-100 block">Membership Status</span>
              <span className="font-bold uppercase text-green-300">Active</span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 space-y-6">
        {/* Quick Action Grid */}
        <div>
          <h3 className="text-sm font-bold text-[#0B1F44] uppercase tracking-wider mb-3">Quick Actions</h3>
          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={() => onOpenPaymentModal('membership_fee')}
              className="bg-white hover:bg-gray-50 border border-blue-50 p-4 rounded-2xl shadow-sm flex flex-col items-center justify-center gap-2 transition group"
            >
              <div className="w-12 h-12 bg-blue-50 text-[#0033A0] rounded-xl flex items-center justify-center group-hover:scale-105 transition">
                <CreditCard className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold text-[#0B1F44] text-center">Pay Fee</span>
            </button>

            <button
              onClick={() => onOpenPaymentModal('savings_deposit')}
              className="bg-white hover:bg-gray-50 border border-blue-50 p-4 rounded-2xl shadow-sm flex flex-col items-center justify-center gap-2 transition group"
            >
              <div className="w-12 h-12 bg-green-50 text-green-700 rounded-xl flex items-center justify-center group-hover:scale-105 transition">
                <PlusCircle className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold text-[#0B1F44] text-center">Save</span>
            </button>

            <button
              onClick={() => onNavigateTab('loans')}
              className="bg-white hover:bg-gray-50 border border-blue-50 p-4 rounded-2xl shadow-sm flex flex-col items-center justify-center gap-2 transition group"
            >
              <div className="w-12 h-12 bg-purple-50 text-purple-700 rounded-xl flex items-center justify-center group-hover:scale-105 transition">
                <Landmark className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold text-[#0B1F44] text-center">Borrow</span>
            </button>

            <button
              onClick={() => onOpenPaymentModal('loan_repayment')}
              className="bg-white hover:bg-gray-50 border border-blue-50 p-4 rounded-2xl shadow-sm flex flex-col items-center justify-center gap-2 transition group"
            >
              <div className="w-12 h-12 bg-amber-50 text-amber-700 rounded-xl flex items-center justify-center group-hover:scale-105 transition">
                <ArrowDownLeft className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold text-[#0B1F44] text-center">Repay</span>
            </button>

            <button
              onClick={() => onNavigateTab('support')}
              className="bg-white hover:bg-gray-50 border border-blue-50 p-4 rounded-2xl shadow-sm flex flex-col items-center justify-center gap-2 transition group"
            >
              <div className="w-12 h-12 bg-red-50 text-red-700 rounded-xl flex items-center justify-center group-hover:scale-105 transition">
                <HeartHandshake className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold text-[#0B1F44] text-center">Emergency</span>
            </button>

            <button
              onClick={() => generateStatementPDF(user, savings, loans, payments, settings)}
              className="bg-white hover:bg-gray-50 border border-blue-50 p-4 rounded-2xl shadow-sm flex flex-col items-center justify-center gap-2 transition group"
            >
              <div className="w-12 h-12 bg-blue-50 text-[#0075C9] rounded-xl flex items-center justify-center group-hover:scale-105 transition">
                <FileText className="w-6 h-6" />
              </div>
              <span className="text-xs font-semibold text-[#0B1F44] text-center">Statement</span>
            </button>
          </div>
        </div>

        {/* Recent Transactions */}
        <div>
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-sm font-bold text-[#0B1F44] uppercase tracking-wider">Recent Transactions</h3>
            <button
              onClick={() => generateStatementPDF(user, savings, loans, payments, settings)}
              className="text-xs font-semibold text-[#0075C9] hover:underline"
            >
              Download PDF
            </button>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-blue-50 divide-y divide-gray-100 overflow-hidden">
            {userPayments.length === 0 ? (
              <div className="p-8 text-center text-gray-500 text-sm">
                No recent payment transactions found.
              </div>
            ) : (
              userPayments.map((p) => (
                <div key={p.id} className="p-4 flex items-center justify-between hover:bg-gray-50 transition">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0033A0] flex items-center justify-center font-bold">
                      <ArrowUpRight className="w-5 h-5" />
                    </div>
                    <div>
                      <span className="text-sm font-bold text-[#0B1F44] block capitalize">
                        {p.type.replace('_', ' ')}
                      </span>
                      <span className="text-xs text-gray-500">
                        {formatDate(p.createdAt)} • Tx: {p.transactionId}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-sm font-extrabold text-[#0B1F44] block">
                      {formatCurrency(p.amount)}
                    </span>
                    <div className="mt-1">{getStatusChip(p.status)}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
