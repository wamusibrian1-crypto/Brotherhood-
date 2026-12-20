import React, { useState } from 'react';
import { Users, CreditCard, Landmark, DollarSign, Clock, CheckCircle2, XCircle, Search, Filter, Eye, X } from 'lucide-react';
import { UserProfile, Payment, Loan, Saving, Settings, AuditLog } from '../../types';
import { formatCurrency, formatDate } from '../../utils/helpers';
import { db } from '../../firebase';
import { doc, updateDoc, addDoc, collection } from 'firebase/firestore';

interface AdminDashboardProps {
  users: UserProfile[];
  payments: Payment[];
  loans: Loan[];
  savings: Saving[];
  settings: Settings;
  auditLogs: AuditLog[];
  adminUser: UserProfile;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  users,
  payments,
  loans,
  savings,
  settings,
  auditLogs,
  adminUser,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [rejectModalId, setRejectModalId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Preview modals
  const [previewMember, setPreviewMember] = useState<UserProfile | null>(null);
  const [previewPayment, setPreviewPayment] = useState<Payment | null>(null);

  const pendingUsers = users.filter((u) => u.status === 'pending');
  const pendingPayments = payments.filter((p) => p.status === 'pending');
  const pendingLoans = loans.filter((l) => l.status === 'pending');
  const totalSavings = savings.reduce((acc, s) => acc + s.amount, 0);
  const outstandingLoans = loans.filter((l) => l.status === 'active' || l.status === 'overdue').reduce((acc, l) => acc + l.balance, 0);

  const interestCollected = payments
    .filter((p) => p.status === 'approved' && p.type === 'loan_repayment')
    .reduce((acc, p) => acc + Math.round(p.amount * 0.2), 0);

  const handleApproveMember = async (userId: string, userName: string) => {
    try {
      await updateDoc(doc(db, 'users', userId), { status: 'active' });
      await addDoc(collection(db, 'notifications'), {
        userId,
        title: 'Membership Approved',
        message: 'Your membership application has been approved! Please pay your membership fee to activate full features.',
        read: false,
        createdAt: Date.now(),
      });
      await addDoc(collection(db, 'auditLogs'), {
        userId: adminUser.id,
        userName: adminUser.fullName,
        action: 'APPROVE_MEMBER',
        details: `Approved member ${userName}`,
        createdAt: Date.now(),
      });
      setPreviewMember(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleRejectMember = async (userId: string) => {
    if (!rejectReason.trim()) return;
    try {
      await updateDoc(doc(db, 'users', userId), {
        status: 'rejected',
        rejectionReason: rejectReason.trim(),
      });
      await addDoc(collection(db, 'notifications'), {
        userId,
        title: 'Membership Rejected',
        message: `Your membership application was rejected. Reason: ${rejectReason}`,
        read: false,
        createdAt: Date.now(),
      });
      setRejectModalId(null);
      setRejectReason('');
      setPreviewMember(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleApprovePayment = async (payment: Payment) => {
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
        message: `Your payment of ${formatCurrency(payment.amount)} (${payment.type}) has been approved.`,
        read: false,
        createdAt: Date.now(),
      });

      await addDoc(collection(db, 'auditLogs'), {
        userId: adminUser.id,
        userName: adminUser.fullName,
        action: 'APPROVE_PAYMENT',
        details: `Approved ${payment.type} of ${payment.amount} for ${payment.userName}`,
        createdAt: Date.now(),
      });
      setPreviewPayment(null);
    } catch (err) {
      console.error(err);
    }
  };

  const filteredLogs = auditLogs.filter((log) => {
    const matchesSearch =
      log.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesAction = actionFilter === 'ALL' || log.action === actionFilter;
    return matchesSearch && matchesAction;
  });

  return (
    <div className="space-y-6 pb-20 px-4 sm:px-6 pt-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0B1F44]">Admin Dashboard</h1>
        <p className="text-xs text-gray-500">Overview of group finances, members, and pending approvals</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-blue-50">
          <div className="flex items-center gap-2 text-[#0033A0] mb-1">
            <Users className="w-4 h-4" />
            <span className="text-xs font-bold uppercase">Total Members</span>
          </div>
          <div className="text-2xl font-extrabold text-[#0B1F44]">{users.length}</div>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-blue-50">
          <div className="flex items-center gap-2 text-amber-600 mb-1">
            <Clock className="w-4 h-4" />
            <span className="text-xs font-bold uppercase">Pending Apps</span>
          </div>
          <div className="text-2xl font-extrabold text-amber-600">{pendingUsers.length}</div>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-blue-50">
          <div className="flex items-center gap-2 text-blue-600 mb-1">
            <CreditCard className="w-4 h-4" />
            <span className="text-xs font-bold uppercase">Pending Pays</span>
          </div>
          <div className="text-2xl font-extrabold text-blue-600">{pendingPayments.length}</div>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-blue-50">
          <div className="flex items-center gap-2 text-green-700 mb-1">
            <DollarSign className="w-4 h-4" />
            <span className="text-xs font-bold uppercase">Total Savings</span>
          </div>
          <div className="text-xl font-extrabold text-green-700">{formatCurrency(totalSavings)}</div>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-blue-50">
          <div className="flex items-center gap-2 text-purple-700 mb-1">
            <Landmark className="w-4 h-4" />
            <span className="text-xs font-bold uppercase">Outstanding Loans</span>
          </div>
          <div className="text-xl font-extrabold text-purple-700">{formatCurrency(outstandingLoans)}</div>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-sm border border-blue-50">
          <div className="flex items-center gap-2 text-[#0075C9] mb-1">
            <DollarSign className="w-4 h-4" />
            <span className="text-xs font-bold uppercase">Interest (Month)</span>
          </div>
          <div className="text-xl font-extrabold text-[#0075C9]">{formatCurrency(interestCollected)}</div>
        </div>
      </div>

      {/* Pending Approvals Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Member Applications */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-blue-50 space-y-4">
          <h3 className="text-base font-bold text-[#0B1F44] flex items-center gap-2">
            <Users className="w-5 h-5 text-[#0075C9]" /> Pending Member Applications ({pendingUsers.length})
          </h3>
          <div className="space-y-3">
            {pendingUsers.length === 0 ? (
              <p className="text-sm text-gray-500 py-4 text-center">No pending member applications.</p>
            ) : (
              pendingUsers.map((u) => (
                <div key={u.id} className="p-4 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-[#0B1F44]">{u.fullName}</h4>
                    <span className="text-xs text-gray-500 block">{u.school} • {u.phone}</span>
                  </div>
                  <div className="flex gap-2 items-center">
                    <button
                      onClick={() => setPreviewMember(u)}
                      className="bg-blue-50 text-[#0075C9] hover:bg-blue-100 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> Preview
                    </button>
                    <button
                      onClick={() => handleApproveMember(u.id, u.fullName)}
                      className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow transition"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => setRejectModalId(u.id)}
                      className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow transition"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Pending Payments */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-blue-50 space-y-4">
          <h3 className="text-base font-bold text-[#0B1F44] flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#0075C9]" /> Pending Payments ({pendingPayments.length})
          </h3>
          <div className="space-y-3">
            {pendingPayments.length === 0 ? (
              <p className="text-sm text-gray-500 py-4 text-center">No pending payments.</p>
            ) : (
              pendingPayments.map((p) => (
                <div key={p.id} className="p-4 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-[#0B1F44]">{p.userName}</h4>
                    <span className="text-xs text-gray-500 block capitalize">
                      {p.type.replace('_', ' ')} • {formatCurrency(p.amount)}
                    </span>
                    <span className="text-xs font-mono text-[#0075C9] block">Tx: {p.transactionId}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {p.proofUrl && (
                      <button
                        onClick={() => setPreviewPayment(p)}
                        className="bg-blue-50 text-[#0075C9] hover:bg-blue-100 px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> Preview
                      </button>
                    )}
                    <button
                      onClick={() => handleApprovePayment(p)}
                      className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg text-xs font-semibold shadow transition"
                    >
                      Approve
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Member Application Preview Modal */}
      {previewMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-2xl relative space-y-4">
            <button
              onClick={() => setPreviewMember(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 bg-gray-100 p-2 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-bold text-[#0B1F44]">Member Application Review</h3>

            <div className="bg-blue-50/50 p-4 rounded-xl space-y-2 text-xs">
              <div><span className="font-semibold text-gray-500">Full Name:</span> <span className="font-bold text-[#0B1F44] text-sm">{previewMember.fullName}</span></div>
              <div><span className="font-semibold text-gray-500">Email:</span> {previewMember.email}</div>
              <div><span className="font-semibold text-gray-500">Phone:</span> {previewMember.phone}</div>
              <div><span className="font-semibold text-gray-500">ID / NIN Number:</span> <span className="font-mono font-bold">{previewMember.idNumber}</span></div>
              <div><span className="font-semibold text-gray-500">School / Workplace:</span> {previewMember.school}</div>
              <div><span className="font-semibold text-gray-500">Next of Kin:</span> {previewMember.nextOfKinName} ({previewMember.nextOfKinPhone})</div>
            </div>

            <div>
              <span className="text-xs font-semibold uppercase text-gray-700 block mb-1">National ID Photo Preview</span>
              {previewMember.idCardUrl ? (
                <img
                  src={previewMember.idCardUrl}
                  alt="National ID Preview"
                  className="w-full h-48 object-cover rounded-xl border border-gray-200 shadow-sm"
                />
              ) : (
                <p className="text-xs text-gray-500 italic">No ID photo uploaded.</p>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setPreviewMember(null);
                  setRejectModalId(previewMember.id);
                }}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl font-semibold text-xs shadow transition"
              >
                Reject Application
              </button>
              <button
                type="button"
                onClick={() => handleApproveMember(previewMember.id, previewMember.fullName)}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-semibold text-xs shadow transition"
              >
                Approve Application
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Receipt Preview Modal */}
      {previewPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 shadow-2xl relative space-y-4">
            <button
              onClick={() => setPreviewPayment(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 bg-gray-100 p-2 rounded-full"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-bold text-[#0B1F44]">Payment Receipt Preview</h3>

            <div className="bg-blue-50/50 p-4 rounded-xl space-y-2 text-xs">
              <div><span className="font-semibold text-gray-500">Member:</span> <span className="font-bold text-[#0B1F44] text-sm">{previewPayment.userName}</span></div>
              <div><span className="font-semibold text-gray-500">Payment Type:</span> <span className="capitalize">{previewPayment.type.replace('_', ' ')}</span></div>
              <div><span className="font-semibold text-gray-500">Amount:</span> <span className="font-extrabold text-green-700 text-sm">{formatCurrency(previewPayment.amount)}</span></div>
              <div><span className="font-semibold text-gray-500">Transaction ID:</span> <span className="font-mono font-bold text-[#0075C9]">{previewPayment.transactionId}</span></div>
            </div>

            <div>
              <span className="text-xs font-semibold uppercase text-gray-700 block mb-1">Receipt Screenshot</span>
              {previewPayment.proofUrl ? (
                <img
                  src={previewPayment.proofUrl}
                  alt="Receipt Preview"
                  className="w-full h-64 object-contain bg-black rounded-xl border border-gray-200 shadow-sm"
                />
              ) : (
                <p className="text-xs text-gray-500 italic">No receipt screenshot available.</p>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPreviewPayment(null)}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-xl font-semibold text-xs transition"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleApprovePayment(previewPayment)}
                className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-semibold text-xs shadow transition"
              >
                Approve Payment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Audit Log Section */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-blue-50 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h3 className="text-base font-bold text-[#0B1F44]">System Audit Log</h3>
          <div className="flex gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                <Search className="w-4 h-4" />
              </div>
              <input
                type="text"
                placeholder="Search audit logs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-xl text-xs focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
              />
            </div>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="border border-gray-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
            >
              <option value="ALL">All Actions</option>
              <option value="APPROVE_MEMBER">Approve Member</option>
              <option value="APPROVE_PAYMENT">Approve Payment</option>
              <option value="REQUEST_LOAN">Request Loan</option>
            </select>
          </div>
        </div>

        <div className="divide-y divide-gray-100 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-500 uppercase font-semibold">
              <tr>
                <th className="p-3">Time</th>
                <th className="p-3">Actor</th>
                <th className="p-3">Action</th>
                <th className="p-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-gray-500">
                    No audit logs found.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="p-3 text-gray-500 whitespace-nowrap">{formatDate(log.createdAt)}</td>
                    <td className="p-3 font-semibold text-[#0B1F44]">{log.userName}</td>
                    <td className="p-3 font-mono text-[#0075C9]">{log.action}</td>
                    <td className="p-3 text-gray-700">{log.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reject Modal */}
      {rejectModalId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-bold text-[#0B1F44]">Reject Membership Application</h3>
            <p className="text-xs text-gray-600">Please provide a reason for rejecting this application:</p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Incomplete school details or invalid ID number..."
              className="w-full border border-gray-300 rounded-xl p-3 text-xs focus:ring-2 focus:ring-[#0075C9] focus:outline-none h-24"
              required
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setRejectModalId(null)}
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-xl font-semibold text-xs transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleRejectMember(rejectModalId)}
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
