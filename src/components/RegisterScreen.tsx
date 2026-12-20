import React, { useState } from 'react';
import { Shield, User, Phone, Mail, CreditCard, Building, Users, Lock, AlertCircle, ArrowLeft, Upload, Check } from 'lucide-react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, db, storage } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';
import { ref, uploadString, getDownloadURL } from 'firebase/storage';
import { compressImage } from '../utils/helpers';

interface RegisterScreenProps {
  onBackToLogin: () => void;
}

export const RegisterScreen: React.FC<RegisterScreenProps> = ({ onBackToLogin }) => {
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    idNumber: '',
    school: '',
    nextOfKinName: '',
    nextOfKinPhone: '',
    password: '',
  });
  const [idCardFile, setIdCardFile] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleIdCardChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        setLoading(true);
        const compressed = await compressImage(file, 900, 0.7);
        setIdCardFile(compressed);
        setError(null);
      } catch (err) {
        setError('Failed to process ID card image.');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idCardFile) {
      setError('Please upload a photo of your National ID / NIN card.');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Create Firebase Auth user
      const userCred = await createUserWithEmailAndPassword(
        auth,
        formData.email.trim(),
        formData.password
      );

      const userId = userCred.user.uid;

      let idCardUrl = idCardFile;
      try {
        const storageRef = ref(storage, `id_cards/${userId}_${Date.now()}.jpg`);
        await uploadString(storageRef, idCardFile, 'data_url');
        idCardUrl = await getDownloadURL(storageRef);
      } catch (storageErr) {
        console.warn('Storage upload fallback used:', storageErr);
        idCardUrl = idCardFile;
      }

      // Create user profile in Firestore with pending status
      await setDoc(doc(db, 'users', userId), {
        id: userId,
        email: formData.email.trim(),
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim(),
        idNumber: formData.idNumber.trim(),
        school: formData.school.trim(),
        nextOfKinName: formData.nextOfKinName.trim(),
        nextOfKinPhone: formData.nextOfKinPhone.trim(),
        role: 'member',
        status: 'pending',
        idCardUrl,
        createdAt: Date.now(),
      });

      // Also create audit log
      await setDoc(doc(db, 'auditLogs', `${userId}_reg`), {
        id: `${userId}_reg`,
        userId,
        userName: formData.fullName.trim(),
        action: 'REGISTER_MEMBER',
        details: `Member registered application for school: ${formData.school} with ID card attached`,
        createdAt: Date.now(),
      });

    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F5FA] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-lg mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-blue-50 p-6 sm:p-8">
        <button
          onClick={onBackToLogin}
          className="flex items-center gap-1.5 text-sm font-semibold text-[#0033A0] hover:text-[#0075C9] mb-6 bg-blue-50 px-3 py-2 rounded-xl w-max transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Sign In
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-[#0033A0] rounded-xl flex items-center justify-center text-white shadow-md">
            <Shield className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-[#0B1F44]">Join Brotherhood Savings</h2>
            <p className="text-xs text-gray-500">Teachers Savings & Investment Group</p>
          </div>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">Full Name</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                <User className="w-4 h-4" />
              </div>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="John Doe"
                className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">Phone Number</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Phone className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="0770000000"
                  className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="teacher@school.ug"
                  className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
                  required
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">ID / NIN Number</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <CreditCard className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  name="idNumber"
                  value={formData.idNumber}
                  onChange={handleChange}
                  placeholder="CM00000000A"
                  className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">School / Workplace</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Building className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  name="school"
                  value={formData.school}
                  onChange={handleChange}
                  placeholder="Kampala High School"
                  className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
                  required
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">Next of Kin Name</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Users className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  name="nextOfKinName"
                  value={formData.nextOfKinName}
                  onChange={handleChange}
                  placeholder="Jane Doe"
                  className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">Next of Kin Phone</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Phone className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  name="nextOfKinPhone"
                  value={formData.nextOfKinPhone}
                  onChange={handleChange}
                  placeholder="0780000000"
                  className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
                  required
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">National ID Photo (NIN Card)</label>
            <div className="border-2 border-dashed border-gray-300 rounded-xl p-4 text-center hover:bg-gray-50 transition cursor-pointer relative">
              <input
                type="file"
                accept="image/*"
                onChange={handleIdCardChange}
                className="absolute inset-0 opacity-0 cursor-pointer"
                required={!idCardFile}
              />
              {idCardFile ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-center gap-2 text-green-600 font-medium text-sm">
                    <Check className="w-5 h-5" /> National ID Photo Attached
                  </div>
                  <img
                    src={idCardFile}
                    alt="ID Card Thumbnail"
                    className="w-full h-32 object-cover rounded-xl border border-gray-200 shadow-sm"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1 text-gray-500">
                  <Upload className="w-6 h-6 text-[#0075C9]" />
                  <span className="text-xs">Click to upload photo of National ID / NIN Card</span>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-gray-700 mb-1">Password</label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="••••••••"
                className="w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-[#0075C9] focus:outline-none"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-4 bg-[#0033A0] hover:bg-[#002270] text-white font-semibold rounded-xl shadow-md transition disabled:opacity-50 mt-4"
          >
            {loading ? 'Submitting Application...' : 'Submit Membership Application'}
          </button>
        </form>
      </div>
    </div>
  );
};
