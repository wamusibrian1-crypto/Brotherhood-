import React, { useState } from 'react';
import { X, Copy, Check, Upload, AlertCircle } from 'lucide-react';
import { PaymentType, Settings, UserProfile } from '../types';
import { formatCurrency, compressImage } from '../utils/helpers';
import { db, storage } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  settings: Settings;
  defaultType?: PaymentType;
  referenceId?: string;
  onSuccess: () => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  user,
  settings,
  defaultType = 'savings_deposit',
  referenceId,
  onSuccess,
}) => {
  const [type, setType] = useState<PaymentType>(defaultType);
  const [amount, setAmount] = useState<string>('');
  const [transactionId, setTransactionId] = useState<string>('');
  const [screenshotFile, setScreenshotFile] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(settings.airtelMerchantCode || '*185*9# (Brotherhood)');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        setLoading(true);
        const compressedDataUrl = await compressImage(file, 800, 0.7);
        setScreenshotFile(compressedDataUrl);
        setError(null);
      } catch (err) {
        setError('Failed to process image screenshot');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseInt(amount, 10);
    if (!numAmount || numAmount <= 0) {
      setError('Please enter a valid whole amount.');
      return;
    }
    if (!transactionId.trim()) {
      setError('Please enter the Airtel transaction ID.');
      return;
    }
    if (!screenshotFile) {
      setError('Please upload a screenshot of your payment.');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      let proofUrl = screenshotFile;
      try {
        const storageRef = ref(storage, `payment_proofs/${user.id}_${Date.now()}.jpg`);
        await uploadString(storageRef, screenshotFile, 'data_url');
        proofUrl = await getDownloadURL(storageRef);
      } catch (storageErr) {
        console.warn('Storage upload fallback used:', storageErr);
        proofUrl = screenshotFile;
      }

      await addDoc(collection(db, 'payments'), {
        userId: user.id,
        userName: user.fullName,
        type,
        amount: numAmount,
        transactionId: transactionId.trim(),
        proofUrl,
        status: 'pending',
        createdAt: Date.now(),
        referenceId: referenceId || null,
      });

      await addDoc(collection(db, 'auditLogs'), {
        userId: user.id,
        userName: user.fullName,
        action: 'SUBMIT_PAYMENT',
        details: `Submitted ${type} of ${numAmount} UGX (TxId: ${transactionId})`,
        createdAt: Date.now(),
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to submit payment. Check permissions.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl relative animate-in fade-in zoom-in duration-200">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 bg-gray-100 p-2 rounded-full"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-xl font-bold text-[#0B1F44] mb-2">Submit Payment Proof</h3>
        <p className="text-sm text-gray-600 mb-4">
          Pay via Airtel Money to the merchant code below, then submit your transaction details & screenshot.
        </p>

        {/* Airtel Merchant Code Card */}
        <div className="bg-[#F2F5FA] border border-blue-100 rounded-xl p-4 mb-4 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-[#0033A0] uppercase tracking-wider block mb-1">
              Airtel Money Merchant Code
            </span>
            <span className="text-lg font-mono font-bold text-[#0B1F44]">
              {settings.airtelMerchantCode || '*185*9# (Brotherhood)'}
            </span>
            <span className="text-xs text-gray-500 block mt-0.5">Group: {settings.groupName}</span>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="bg-[#0075C9] text-white px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 hover:bg-[#005fa3] transition"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Payment Purpose</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as PaymentType)}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
            >
              <option value="membership_fee">Membership Fee</option>
              <option value="savings_deposit">Savings Deposit</option>
              <option value="loan_repayment">Loan Repayment</option>
              <option value="emergency_contribution">Emergency Contribution</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Amount (UGX)</label>
            <input
              type="number"
              placeholder="e.g. 50000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Airtel Transaction ID</label>
            <input
              type="text"
              placeholder="e.g. TID123456789"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none uppercase font-mono"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Upload Payment Screenshot</label>
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition cursor-pointer relative">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="absolute inset-0 opacity-0 cursor-pointer"
                required={!screenshotFile}
              />
              {screenshotFile ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-2 text-green-600 font-medium text-sm">
                    <Check className="w-5 h-5" /> Screenshot Attached
                  </div>
                  <img
                    src={screenshotFile}
                    alt="Receipt Thumbnail"
                    className="w-full h-32 object-cover rounded-xl border border-gray-200 shadow-sm"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1 text-gray-500">
                  <Upload className="w-6 h-6 text-[#0075C9]" />
                  <span className="text-xs">Click to browse or drag receipt screenshot</span>
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0033A0] hover:bg-[#002270] text-white font-semibold py-3 rounded-xl shadow-md transition disabled:opacity-50"
          >
            {loading ? 'Submitting...' : 'Submit Payment for Approval'}
          </button>
        </form>
      </div>
    </div>
  );
};
