import React from 'react';
import { Landmark, Check, X, AlertCircle } from 'lucide-react';
import { Loan, UserProfile, Settings } from '../../types';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { db } from '../../firebase';
import { doc, updateDoc, addDoc, collection } from 'firebase/firestore';

interface AdminLoansProps {
  loans: Loan[];
  settings: Settings;
  adminUser: UserProfile;
}

export const AdminLoans: React.FC<AdminLoansProps> = ({ loans, settings, adminUser }) => {
  const totalLent = loans.filter((l) => l.status === 'active' || l.status === 'overdue' || l.status === 'cleared').reduce((acc, l) => acc + l.principal, 0);
  const totalInterestCollected = loans.reduce((acc, l) => acc + (l.amountRepaid > l.principal ? l.amountRepaid - l.principal : 0), 0);

  const handleApproveLoan = async (loan: Loan) => {
    try {
      await updateDoc(doc(db, 'loans', loan.id), {
        status: 'active',
        disbursementDate: Date.now(),
        approvedBy: adminUser.fullName,
      });

      await addDoc(collection(db, 'notifications'), {
        userId: loan.userId,
        title: 'Loan Approved & Disbursed',
        message: `Your loan request of ${formatCurrency(loan.amount)} has been approved and disbursed.`,
        read: false,
        createdAt: Date.now(),
      });

      await addDoc(collection(db, 'auditLogs'), {
        userId: adminUser.id,
        userName: adminUser.fullName,
        action: 'APPROVE_LOAN',
        details: `Disbursed loan of ${loan.amount} UGX to ${loan.userName}`,
        createdAt: Date.now(),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleRejectLoan = async (loanId: string) => {
    try {
      await updateDoc(doc(db, 'loans', loanId), { status: 'rejected' });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 pb-20 px-4 sm:px-6 pt-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1F44]">Loan Management Dashboard</h1>
        <p className="text-xs text-gray-500">Interest rate: {settings.interestRatePerMonth || 10}% per month</p>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-blue-50">
          <span className="text-xs font-bold uppercase text-gray-500 block mb-1">Total Lent Out</span>
          <div className="text-3xl font-extrabold text-[#0B1F44]">{formatCurrency(totalLent)}</div>
        </div>
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-blue-50">
          <span className="text-xs font-bold uppercase text-gray-500 block mb-1">Total Interest Collected</span>
          <div className="text-3xl font-extrabold text-green-700">{formatCurrency(totalInterestCollected)}</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-blue-50 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 text-gray-500 uppercase font-semibold">
            <tr>
              <th className="p-4">Borrower</th>
              <th className="p-4">Purpose</th>
              <th className="p-4">Principal</th>
              <th className="p-4">Balance</th>
              <th className="p-4">Due Date</th>
              <th className="p-4">Status / Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loans.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-gray-500">
                  No loan applications or records found.
                </td>
              </tr>
            ) : (
              loans.map((l) => {
                const isOverdue = l.status === 'overdue' || (l.status === 'active' && Date.now() > l.dueDate);

                return (
                  <tr key={l.id} className={`hover:bg-gray-50 ${isOverdue ? 'bg-red-50/50' : ''}`}>
                    <td className="p-4 font-bold text-[#0B1F44]">{l.userName}</td>
                    <td className="p-4 text-gray-700">{l.purpose}</td>
                    <td className="p-4 font-extrabold">{formatCurrency(l.principal)}</td>
                    <td className="p-4 font-extrabold text-red-600">{formatCurrency(l.balance)}</td>
                    <td className="p-4 text-gray-500">{formatDate(l.dueDate)}</td>
                    <td className="p-4">
                      {l.status === 'pending' ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleApproveLoan(l)}
                            className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg font-semibold shadow transition flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            onClick={() => handleRejectLoan(l.id)}
                            className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg font-semibold shadow transition flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`px-2.5 py-1 rounded-full font-medium uppercase text-[10px] ${
                            l.status === 'active'
                              ? 'bg-green-100 text-green-800'
                              : l.status === 'overdue' || isOverdue
                              ? 'bg-red-100 text-red-800 font-bold animate-pulse'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {isOverdue && l.status === 'active' ? 'Overdue' : l.status}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
