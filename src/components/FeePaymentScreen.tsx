import React, { useState } from 'react';
import { Shield, Copy, Check, Upload, AlertCircle, LogOut } from 'lucide-react';
import { Settings, UserProfile } from '../types';
import { formatCurrency, compressImage } from '../utils/helpers';
import { db, storage, auth } from '../firebase';
import { collection, addDoc } from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { signOut } from 'firebase/auth';

interface FeePaymentScreenProps {
  user: UserProfile;
  settings: Settings;
  onSubmitted: () => void;
}

export const FeePaymentScreen: React.FC<FeePaymentScreenProps> = ({ user, settings, onSubmitted }) => {
  const [transactionId, setTransactionId] = useState('');
  const [screenshotFile, setScreenshotFile] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const feeAmount = settings.membershipFee || 50000;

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
        const compressed = await compressImage(file, 800, 0.7);
        setScreenshotFile(compressed);
        setError(null);
      } catch (err) {
        setError('Failed to process image');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transactionId.trim()) {
      setError('Please enter the Airtel transaction ID.');
      return;
    }
    if (!screenshotFile) {
      setError('Please upload your payment receipt screenshot.');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      let proofUrl = screenshotFile;
      try {
        const storageRef = ref(storage, `payment_proofs/${user.id}_fee_${Date.now()}.jpg`);
        await uploadString(storageRef, screenshotFile, 'data_url');
        proofUrl = await getDownloadURL(storageRef);
      } catch (storageErr) {
        console.warn('Storage upload fallback used:', storageErr);
        proofUrl = screenshotFile;
      }

      await addDoc(collection(db, 'payments'), {
        userId: user.id,
        userName: user.fullName,
        type: 'membership_fee',
        amount: feeAmount,
        transactionId: transactionId.trim(),
        proofUrl,
        status: 'pending',
        createdAt: Date.now(),
      });

      onSubmitted();
    } catch (err: any) {
      setError(err.message || 'Failed to submit payment fee.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F5FA] py-12 px-4 flex flex-col justify-center items-center">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-6 sm:p-8 border border-blue-50">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#0033A0] rounded-xl flex items-center justify-center text-white">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#0B1F44]">Pay Membership Fee</h2>
              <p className="text-xs text-gray-500">Required to activate your account</p>
            </div>
          </div>
          <button onClick={() => signOut(auth)} className="text-gray-400 hover:text-gray-600">
            <LogOut className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-6">
          <span className="text-xs text-[#0033A0] uppercase font-semibold block mb-1">Fee Amount</span>
          <span className="text-2xl font-extrabold text-[#0B1F44]">{formatCurrency(feeAmount)}</span>
        </div>

        {/* Airtel Merchant Code */}
        <div className="bg-[#F2F5FA] border border-blue-100 rounded-xl p-4 mb-6 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-[#0033A0] uppercase tracking-wider block mb-1">
              Airtel Merchant Code
            </span>
            <span className="text-lg font-mono font-bold text-[#0B1F44]">
              {settings.airtelMerchantCode || '*185*9#'}
            </span>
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
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-xl text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Airtel Transaction ID</label>
            <input
              type="text"
              placeholder="e.g. TID987654321"
              value={transactionId}
              onChange={(e) => setTransactionId(e.target.value)}
              className="w-full border border-gray-300 rounded-xl px-3 py-2.5 text-sm uppercase font-mono focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Upload Payment Receipt</label>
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
                  <span className="text-xs">Click to browse screenshot</span>
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0033A0] hover:bg-[#002270] text-white font-semibold py-3 rounded-xl shadow-md transition disabled:opacity-50"
          >
            {loading ? 'Submitting...' : 'Submit Fee Payment Proof'}
          </button>
        </form>
      </div>
    </div>
  );
};
