import React, { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, onSnapshot, collection, setDoc } from 'firebase/firestore';
import {
  UserProfile,
  Settings,
  Payment,
  Saving,
  Loan,
  Emergency,
  NotificationItem,
  AuditLog,
} from './types';
import { LoginScreen } from './components/LoginScreen';
import { RegisterScreen } from './components/RegisterScreen';
import { PendingScreen } from './components/PendingScreen';
import { FeePaymentScreen } from './components/FeePaymentScreen';
import { PaymentModal } from './components/PaymentModal';

import { HomeTab } from './components/member/HomeTab';
import { SavingsTab } from './components/member/SavingsTab';
import { LoansTab } from './components/member/LoansTab';
import { SupportTab } from './components/member/SupportTab';
import { ProfileTab } from './components/member/ProfileTab';

import { AdminDashboard } from './components/admin/AdminDashboard';
import { AdminMembers } from './components/admin/AdminMembers';
import { AdminPayments } from './components/admin/AdminPayments';
import { AdminLoans } from './components/admin/AdminLoans';
import { AdminInterest } from './components/admin/AdminInterest';
import { AdminEmergencies } from './components/admin/AdminEmergencies';
import { AdminSettings } from './components/admin/AdminSettings';

import {
  Home,
  PiggyBank,
  Landmark,
  HeartHandshake,
  User as UserIcon,
  LayoutDashboard,
  Users,
  CreditCard,
  TrendingUp,
  Settings as SettingsIcon,
  Shield,
  Menu,
  X,
  Bell,
  LogOut,
} from 'lucide-react';

const DEFAULT_SETTINGS: Settings = {
  airtelMerchantCode: '*185*9# (Brotherhood Savings)',
  membershipFee: 50000,
  interestRatePerMonth: 10,
  serviceFeePercentage: 10,
  maxLoanMultiplier: 3,
  interestShareOption: 'add_to_savings',
  groupName: 'Brotherhood Teachers Savings Group',
  contactPhone: '+256 700 123456',
};

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');

  const [activeTab, setActiveTab] = useState('home');
  const [adminTab, setAdminTab] = useState('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // App state data
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [savings, setSavings] = useState<Saving[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [emergencies, setEmergencies] = useState<Emergency[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  // Payment Modal state
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentModalType, setPaymentModalType] = useState<any>('savings_deposit');
  const [paymentModalRefId, setPaymentModalRefId] = useState<string | undefined>();

  // Auth observer
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        try {
          const userDocRef = doc(db, 'users', fbUser.uid);
          const userDoc = await getDoc(userDocRef);
          if (userDoc.exists()) {
            setUserProfile(userDoc.data() as UserProfile);
          } else if (fbUser.email === 'brianharrisonwamusi@gmail.com') {
            // Bootstrap admin user profile if missing
            const adminProfile: UserProfile = {
              id: fbUser.uid,
              email: fbUser.email,
              fullName: 'Admin Brian',
              phone: '+256700000000',
              idNumber: 'CM00000000A',
              school: 'Brotherhood HQ',
              nextOfKinName: 'Kin',
              nextOfKinPhone: '+256700000001',
              role: 'admin',
              status: 'active',
              createdAt: Date.now(),
            };
            await setDoc(userDocRef, adminProfile);
            setUserProfile(adminProfile);
          } else {
            setUserProfile(null);
          }
        } catch (err) {
          console.error('Error fetching user profile:', err);
        }
      } else {
        setUserProfile(null);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Real-time Firestore listeners
  useEffect(() => {
    if (!firebaseUser) return;

    const unsubSettings = onSnapshot(doc(db, 'settings', 'config'), (docSnap) => {
      if (docSnap.exists()) {
        setSettings({ ...DEFAULT_SETTINGS, ...docSnap.data() } as Settings);
      }
    }, (err) => console.error('Settings snapshot error:', err));

    const unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      const list = snapshot.docs.map((d) => d.data() as UserProfile);
      setUsersList(list);
      const current = list.find((u) => u.id === firebaseUser.uid);
      if (current) setUserProfile(current);
    }, (err) => console.error('Users snapshot error:', err));

    const unsubPayments = onSnapshot(collection(db, 'payments'), (snapshot) => {
      setPayments(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Payment)));
    }, (err) => console.error('Payments snapshot error:', err));

    const unsubSavings = onSnapshot(collection(db, 'savings'), (snapshot) => {
      setSavings(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Saving)));
    }, (err) => console.error('Savings snapshot error:', err));

    const unsubLoans = onSnapshot(collection(db, 'loans'), (snapshot) => {
      setLoans(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Loan)));
    }, (err) => console.error('Loans snapshot error:', err));

    const unsubEmergencies = onSnapshot(collection(db, 'emergencies'), (snapshot) => {
      setEmergencies(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Emergency)));
    }, (err) => console.error('Emergencies snapshot error:', err));

    const unsubNotifs = onSnapshot(collection(db, 'notifications'), (snapshot) => {
      setNotifications(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as NotificationItem)));
    }, (err) => console.error('Notifications snapshot error:', err));

    const unsubAudit = onSnapshot(collection(db, 'auditLogs'), (snapshot) => {
      setAuditLogs(snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as AuditLog)));
    }, (err) => console.error('Audit logs snapshot error:', err));

    return () => {
      unsubSettings();
      unsubUsers();
      unsubPayments();
      unsubSavings();
      unsubLoans();
      unsubEmergencies();
      unsubNotifs();
      unsubAudit();
    };
  }, [firebaseUser]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F2F5FA] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#0033A0]" />
      </div>
    );
  }

  if (!firebaseUser || !userProfile) {
    if (authMode === 'register') {
      return <RegisterScreen onBackToLogin={() => setAuthMode('login')} />;
    }
    return <LoginScreen onSwitchToRegister={() => setAuthMode('register')} />;
  }

  // Pending approval screen
  if (userProfile.status === 'pending' || userProfile.status === 'rejected') {
    return <PendingScreen user={userProfile} />;
  }

  // Check if member needs to pay membership fee (active member without membership saving)
  const hasPaidFee = savings.some((s) => s.userId === userProfile.id && s.type === 'membership');
  const membershipFeePending = payments.some(
    (p) => p.userId === userProfile.id && p.type === 'membership_fee' && p.status === 'pending'
  );

  if (userProfile.role === 'member' && !hasPaidFee && !membershipFeePending) {
    return (
      <FeePaymentScreen
        user={userProfile}
        settings={settings}
        onSubmitted={() => {
          // trigger reload or state update
        }}
      />
    );
  }

  if (userProfile.role === 'member' && membershipFeePending) {
    return (
      <div className="min-h-screen bg-[#F2F5FA] flex flex-col items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-8 text-center space-y-4">
          <div className="w-16 h-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto">
            <CreditCard className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-[#0B1F44]">Membership Fee Pending</h2>
          <p className="text-sm text-gray-600">
            Your membership fee payment is currently under review by admin. Once approved, your account will be fully unlocked.
          </p>
          <button
            onClick={() => auth.signOut()}
            className="w-full bg-[#0033A0] text-white py-3 rounded-xl font-semibold text-sm shadow"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  const openPayment = (type = 'savings_deposit', refId?: string) => {
    setPaymentModalType(type);
    setPaymentModalRefId(refId);
    setPaymentModalOpen(true);
  };

  // ADMIN APP
  if (userProfile.role === 'admin') {
    return (
      <div className="min-h-screen bg-[#F2F5FA] flex flex-col md:flex-row">
        {/* Desktop Sidebar */}
        <div className="hidden md:flex flex-col w-64 bg-[#0033A0] text-white p-6 justify-between shadow-xl">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold">Brotherhood</h2>
                <span className="text-xs text-blue-200">Admin Portal</span>
              </div>
            </div>

            <nav className="space-y-1">
              {[
                { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
                { id: 'members', label: 'Members', icon: Users },
                { id: 'payments', label: 'Payments', icon: CreditCard },
                { id: 'loans', label: 'Loans', icon: Landmark },
                { id: 'interest', label: 'Interest Share', icon: TrendingUp },
                { id: 'emergencies', label: 'Emergencies', icon: HeartHandshake },
                { id: 'settings', label: 'Settings & Rules', icon: SettingsIcon },
              ].map((item) => {
                const Icon = item.icon;
                const active = adminTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setAdminTab(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold transition ${
                      active ? 'bg-[#0075C9] text-white shadow' : 'text-blue-100 hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="pt-6 border-t border-white/20 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold block">{userProfile.fullName}</span>
              <span className="text-[10px] text-blue-200">Administrator</span>
            </div>
            <button onClick={() => auth.signOut()} className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Header */}
        <div className="md:hidden bg-[#0033A0] text-white p-4 flex justify-between items-center shadow-md">
          <div className="flex items-center gap-2">
            <Shield className="w-6 h-6" />
            <span className="font-bold text-lg">Brotherhood Admin</span>
          </div>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2">
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#0033A0] text-white p-4 space-y-2 shadow-xl border-t border-white/10">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'members', label: 'Members', icon: Users },
              { id: 'payments', label: 'Payments', icon: CreditCard },
              { id: 'loans', label: 'Loans', icon: Landmark },
              { id: 'interest', label: 'Interest Share', icon: TrendingUp },
              { id: 'emergencies', label: 'Emergencies', icon: HeartHandshake },
              { id: 'settings', label: 'Settings & Rules', icon: SettingsIcon },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setAdminTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold ${
                  adminTab === item.id ? 'bg-[#0075C9]' : 'hover:bg-white/10'
                }`}
              >
                <item.icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            ))}
            <button
              onClick={() => auth.signOut()}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-semibold text-red-300 hover:bg-red-900/20"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        )}

        {/* Main Admin Content Area */}
        <div className="flex-1 overflow-y-auto">
          {adminTab === 'dashboard' && (
            <AdminDashboard
              users={usersList}
              payments={payments}
              loans={loans}
              savings={savings}
              settings={settings}
              auditLogs={auditLogs}
              adminUser={userProfile}
            />
          )}
          {adminTab === 'members' && <AdminMembers users={usersList} savings={savings} loans={loans} />}
          {adminTab === 'payments' && <AdminPayments payments={payments} loans={loans} adminUser={userProfile} />}
          {adminTab === 'loans' && <AdminLoans loans={loans} settings={settings} adminUser={userProfile} />}
          {adminTab === 'interest' && (
            <AdminInterest
              users={usersList}
              savings={savings}
              payments={payments}
              settings={settings}
              adminUser={userProfile}
            />
          )}
          {adminTab === 'emergencies' && <AdminEmergencies emergencies={emergencies} adminUser={userProfile} />}
          {adminTab === 'settings' && <AdminSettings settings={settings} adminUser={userProfile} />}
        </div>
      </div>
    );
  }

  // MEMBER APP (Bottom Nav with 5 tabs)
  return (
    <div className="min-h-screen bg-[#F2F5FA] max-w-md mx-auto relative shadow-2xl overflow-hidden flex flex-col justify-between">
      {/* Content Area */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'home' && (
          <HomeTab
            user={userProfile}
            savings={savings}
            loans={loans}
            payments={payments}
            settings={settings}
            onOpenPaymentModal={openPayment}
            onNavigateTab={setActiveTab}
          />
        )}
        {activeTab === 'savings' && (
          <SavingsTab user={userProfile} savings={savings} onOpenPaymentModal={openPayment} onNavigateTab={setActiveTab} />
        )}
        {activeTab === 'loans' && (
          <LoansTab
            user={userProfile}
            loans={loans}
            savings={savings}
            settings={settings}
            onOpenPaymentModal={openPayment}
            onNavigateTab={setActiveTab}
          />
        )}
        {activeTab === 'support' && (
          <SupportTab
            user={userProfile}
            emergencies={emergencies}
            settings={settings}
            onOpenPaymentModal={openPayment}
            onNavigateTab={setActiveTab}
          />
        )}
        {activeTab === 'profile' && (
          <ProfileTab
            user={userProfile}
            notifications={notifications}
            savings={savings}
            loans={loans}
            payments={payments}
            settings={settings}
            onNavigateTab={setActiveTab}
          />
        )}
      </div>

      {/* Bottom Navigation Bar */}
      <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2 flex justify-between items-center shadow-lg">
        {[
          { id: 'home', label: 'Home', icon: Home },
          { id: 'savings', label: 'Savings', icon: PiggyBank },
          { id: 'loans', label: 'Loans', icon: Landmark },
          { id: 'support', label: 'Support', icon: HeartHandshake },
          { id: 'profile', label: 'Profile', icon: UserIcon },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-xl transition ${
                isActive ? 'text-[#0033A0] font-bold' : 'text-gray-400 hover:text-gray-600'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-[#0075C9]' : ''}`} />
              <span className="text-[10px]">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Payment Modal */}
      <PaymentModal
        isOpen={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        user={userProfile}
        settings={settings}
        defaultType={paymentModalType}
        referenceId={paymentModalRefId}
        onSuccess={() => {
          // Success callback
        }}
      />
    </div>
  );
}
