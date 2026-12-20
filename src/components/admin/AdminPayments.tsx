import React, { useState } from 'react';
import { Search, CreditCard, Check, X, AlertCircle } from 'lucide-react';
import { Payment, UserProfile, Loan } from '../../types';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { db } from '../../firebase';
import { doc, updateDoc, addDoc, collection } from 'firebase/firestore';

interface AdminPaymentsProps {
  payments: Payment[];
  loans: Loan[];
  adminUser: UserProfile;
}

export const AdminPayments: React.FC<AdminPaymentsProps> = ({ payments, loans, adminUser }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Check for duplicate transaction IDs across approved/pending payments
  const txnCounts = payments.reduce((acc, p) => {
    if (p.transactionId) {
      acc[p.transactionId] = (acc[p.transactionId] || 0) + 1;
    }
    return acc;
  }, {} as Record<string, number>);

  const filteredPayments = payments.filter((p) => {
    const matchesSearch =
      p.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.transactionId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.type.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleApprove = async (payment: Payment) => {
    // Check duplicate txn ID
    if (txnCounts[payment.transactionId] > 1) {
      const confirmDup = window.confirm(`Warning: Transaction ID ${payment.transactionId} appears multiple times in records. Are you sure you want to approve?`);
      if (!confirmDup) return;
    }

    try {
      await updateDoc(doc(db, 'payments', payment.id), {
        status: 'approved',
        approvedBy: adminUser.fullName,
      });

      if (payment.type === 'membership_fee' || payment.type === 'savings_deposit' || payment.type === 'emergency_contribution') {
        await addDoc(collection(db, 'savings'), {
          userId: payment.userId,
          userName: payment.userName,
          amount: payment.amount,
          type: payment.type === 'membership_fee' ? 'membership' : 'deposit',
          referenceId: payment.id,
          createdAt: Date.now(),
        });
      } else if (payment.type === 'loan_repayment' && payment.referenceId) {
        const targetLoan = loans.find((l) => l.id === payment.referenceId);
        if (targetLoan) {
          const newRepaid = targetLoan.amountRepaid + payment.amount;
          const newBalance = Math.max(0, targetLoan.balance - payment.amount);
          const newStatus = newBalance === 0 ? 'cleared' : targetLoan.status;
          await updateDoc(doc(db, 'loans', targetLoan.id), {
            amountRepaid: newRepaid,
            balance: newBalance,
            status: newStatus,
          });
        }
      }

      await addDoc(collection(db, 'notifications'), {
        userId: payment.userId,
        title: 'Payment Approved',
        message: `Your payment of ${formatCurrency(payment.amount)} was approved by admin.`,
        read: false,
        createdAt: Date.now(),
      });

      await addDoc(collection(db, 'auditLogs'), {
        userId: adminUser.id,
        userName: adminUser.fullName,
        action: 'APPROVE_PAYMENT',
        details: `Approved payment of ${payment.amount} UGX (TxId: ${payment.transactionId})`,
        createdAt: Date.now(),
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleReject = async (paymentId: string) => {
    if (!rejectReason.trim()) return;
    try {
      await updateDoc(doc(db, 'payments', paymentId), {
        status: 'rejected',
        rejectionReason: rejectReason.trim(),
      });
      setRejectId(null);
      setRejectReason('');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 pb-20 px-4 sm:px-6 pt-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F44]">Payment Approvals & Proofs</h1>
          <p className="text-xs text-gray-500">Verify Airtel Money receipts and transaction IDs</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Search member, txn ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
          >
            <option value="ALL">All Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-blue-50 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 text-gray-500 uppercase font-semibold">
            <tr>
              <th className="p-4">Date</th>
              <th className="p-4">Member</th>
              <th className="p-4">Type</th>
              <th className="p-4">Amount</th>
              <th className="p-4">Transaction ID</th>
              <th className="p-4">Proof</th>
              <th className="p-4">Status / Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredPayments.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-gray-500">
                  No payments found matching criteria.
                </td>
              </tr>
            ) : (
              filteredPayments.map((p) => {
                const isDuplicate = txnCounts[p.transactionId] > 1;

                return (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="p-4 text-gray-500 whitespace-nowrap">{formatDate(p.createdAt)}</td>
                    <td className="p-4 font-bold text-[#0B1F44]">{p.userName}</td>
                    <td className="p-4 capitalize text-gray-700">{p.type.replace('_', ' ')}</td>
                    <td className="p-4 font-extrabold text-[#0B1F44]">{formatCurrency(p.amount)}</td>
                    <td className="p-4 font-mono font-semibold text-[#0075C9]">
                      {p.transactionId}
                      {isDuplicate && (
                        <span className="block text-[10px] text-red-600 font-bold">⚠️ Duplicate Tx ID</span>
                      )}
                    </td>
                    <td className="p-4">
                      {p.proofUrl ? (
                        <a
                          href={p.proofUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="bg-blue-50 text-[#0075C9] hover:bg-blue-100 px-3 py-1.5 rounded-lg font-semibold inline-block"
                        >
                          View Receipt
                        </a>
                      ) : (
                        <span className="text-gray-400">No Image</span>
                      )}
                    </td>
                    <td className="p-4">
                      {p.status === 'pending' ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleApprove(p)}
                            className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg font-semibold shadow transition flex items-center gap-1"
                          >
                            <Check className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            onClick={() => setRejectId(p.id)}
                            className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg font-semibold shadow transition flex items-center gap-1"
                          >
                            <X className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      ) : (
                        <span
                          className={`px-2.5 py-1 rounded-full font-medium uppercase text-[10px] ${
                            p.status === 'approved'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {p.status}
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

      {rejectId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-[#0B1F44]">Reject Payment Proof</h3>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for rejection (e.g., incorrect amount or invalid transaction ID)..."
              className="w-full border border-gray-300 rounded-xl p-3 text-xs focus:ring-2 focus:ring-[#0075C9] focus:outline-none h-24"
              required
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setRejectId(null)}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-xl font-semibold text-xs transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleReject(rejectId)}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2.5 rounded-xl font-semibold text-xs shadow transition"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
