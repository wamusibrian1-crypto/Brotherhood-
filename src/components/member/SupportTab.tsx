import React from 'react';
import { HeartHandshake, Phone, Shield, PlusCircle, CheckCircle2, ArrowLeft } from 'lucide-react';
import { UserProfile, Emergency, Settings } from '../../types';
import { formatCurrency } from '../../utils/helpers';

interface SupportTabProps {
  user: UserProfile;
  emergencies: Emergency[];
  settings: Settings;
  onOpenPaymentModal: (type: any, refId?: string) => void;
  onNavigateTab: (tab: string) => void;
}

export const SupportTab: React.FC<SupportTabProps> = ({
  user,
  emergencies,
  settings,
  onOpenPaymentModal,
  onNavigateTab,
}) => {
  return (
    <div className="space-y-6 pb-20 px-4 pt-6">
      <div>
        <button
          onClick={() => onNavigateTab('home')}
          className="flex items-center gap-1.5 text-xs font-semibold text-[#0033A0] bg-blue-50 px-3 py-2 rounded-xl hover:bg-blue-100 transition mb-3"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-2xl font-bold text-[#0B1F44]">Support & Emergency</h1>
        <p className="text-xs text-gray-500">Brotherhood support for bereavement and emergencies</p>
      </div>

      {/* Executive Contact Card */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-blue-50 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-blue-50 text-[#0033A0] rounded-xl flex items-center justify-center">
            <Phone className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-gray-500 uppercase block">Group Helpline</span>
            <span className="text-base font-bold text-[#0B1F44]">{settings.contactPhone || '+256 700 000000'}</span>
          </div>
        </div>
        <a
          href={`tel:${settings.contactPhone || '+256700000000'}`}
          className="bg-[#0075C9] hover:bg-[#005fa3] text-white px-4 py-2 rounded-xl text-xs font-semibold shadow transition"
        >
          Call Help
        </a>
      </div>

      {/* Emergency Cases List */}
      <div>
        <h3 className="text-sm font-bold text-[#0B1F44] uppercase tracking-wider mb-3">Active Emergency Cases</h3>
        <div className="space-y-4">
          {emergencies.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center text-gray-500 text-sm shadow-sm border border-blue-50">
              No active emergency or bereavement cases at the moment.
            </div>
          ) : (
            emergencies.map((e) => {
              const progress = Math.min(100, Math.round((e.raisedAmount / e.targetAmount) * 100));
              return (
                <div key={e.id} className="bg-white rounded-2xl p-5 shadow-sm border border-blue-50 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-xs font-semibold text-red-600 uppercase tracking-wider block mb-1">
                        Emergency Support Case
                      </span>
                      <h4 className="text-lg font-bold text-[#0B1F44]">{e.title}</h4>
                      <span className="text-xs text-gray-600 block mt-0.5">Beneficiary: <b>{e.beneficiary}</b></span>
                    </div>
                    <span className="bg-red-100 text-red-800 text-xs px-2.5 py-1 rounded-full font-medium capitalize">
                      {e.status}
                    </span>
                  </div>

                  <p className="text-sm text-gray-700">{e.description}</p>

                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-[#0B1F44]">Raised: {formatCurrency(e.raisedAmount)}</span>
                      <span className="text-gray-500">Target: {formatCurrency(e.targetAmount)} ({progress}%)</span>
                    </div>
                    <div className="w-full bg-gray-200 h-2.5 rounded-full overflow-hidden">
                      <div
                        className="bg-[#0033A0] h-full rounded-full transition-all duration-500"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  {e.status === 'open' && (
                    <div className="flex justify-end pt-2">
                      <button
                        onClick={() => onOpenPaymentModal('emergency_contribution', e.id)}
                        className="bg-[#0033A0] hover:bg-[#002270] text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow transition"
                      >
                        <HeartHandshake className="w-4 h-4" /> Contribute Now
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
