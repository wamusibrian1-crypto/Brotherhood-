import React, { useState } from 'react';
import { Search, Users, Phone, Building, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { UserProfile, Saving, Loan } from '../../types';
import { formatCurrency } from '../../utils/helpers';

interface AdminMembersProps {
  users: UserProfile[];
  savings: Saving[];
  loans: Loan[];
}

export const AdminMembers: React.FC<AdminMembersProps> = ({ users, savings, loans }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.school.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.phone.includes(searchTerm);
    const matchesStatus = statusFilter === 'ALL' || u.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6 pb-20 px-4 sm:px-6 pt-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F44]">Group Members Directory</h1>
          <p className="text-xs text-gray-500">Total registered members: {users.length}</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Search by name, school, email..."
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
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Members Grid / Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-blue-50 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-gray-50 text-gray-500 uppercase font-semibold">
            <tr>
              <th className="p-4">Member Name</th>
              <th className="p-4">School / Workplace</th>
              <th className="p-4">Phone / Email</th>
              <th className="p-4">Total Savings</th>
              <th className="p-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-gray-500">
                  No members found matching your search.
                </td>
              </tr>
            ) : (
              filteredUsers.map((u) => {
                const userSavings = savings
                  .filter((s) => s.userId === u.id)
                  .reduce((acc, s) => acc + s.amount, 0);

                return (
                  <tr key={u.id} className="hover:bg-gray-50">
                    <td className="p-4">
                      <div className="font-bold text-[#0B1F44]">{u.fullName}</div>
                      <span className="text-gray-400 text-[10px]">ID: {u.idNumber}</span>
                    </td>
                    <td className="p-4 text-gray-700">{u.school}</td>
                    <td className="p-4">
                      <div className="text-gray-800">{u.phone}</div>
                      <span className="text-gray-400 text-[10px]">{u.email}</span>
                    </td>
                    <td className="p-4 font-extrabold text-green-700">{formatCurrency(userSavings)}</td>
                    <td className="p-4">
                      {u.status === 'active' && (
                        <span className="bg-green-100 text-green-800 px-2.5 py-1 rounded-full font-medium flex items-center gap-1 w-max">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Active
                        </span>
                      )}
                      {u.status === 'pending' && (
                        <span className="bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full font-medium flex items-center gap-1 w-max">
                          <Clock className="w-3.5 h-3.5" /> Pending
                        </span>
                      )}
                      {u.status === 'rejected' && (
                        <span className="bg-red-100 text-red-800 px-2.5 py-1 rounded-full font-medium flex items-center gap-1 w-max">
                          <XCircle className="w-3.5 h-3.5" /> Rejected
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
