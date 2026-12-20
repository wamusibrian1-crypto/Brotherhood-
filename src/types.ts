export type UserRole = 'admin' | 'member';
export type UserStatus = 'pending' | 'active' | 'rejected';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  idNumber: string;
  school: string;
  nextOfKinName: string;
  nextOfKinPhone: string;
  role: UserRole;
  status: UserStatus;
  rejectionReason?: string;
  idCardUrl?: string;
  createdAt: number;
}

export interface Settings {
  airtelMerchantCode: string;
  membershipFee: number;
  interestRatePerMonth: number;
  serviceFeePercentage: number;
  maxLoanMultiplier: number;
  interestShareOption: 'add_to_savings' | 'payout';
  groupName: string;
  contactPhone: string;
}

export type PaymentType = 'membership_fee' | 'savings_deposit' | 'loan_repayment' | 'emergency_contribution';
export type PaymentStatus = 'pending' | 'approved' | 'rejected';

export interface Payment {
  id: string;
  userId: string;
  userName: string;
  type: PaymentType;
  amount: number;
  transactionId: string;
  proofUrl: string;
  status: PaymentStatus;
  rejectionReason?: string;
  createdAt: number;
  approvedBy?: string;
  referenceId?: string; // loanId or emergencyId if applicable
}

export type SavingType = 'deposit' | 'interest_share' | 'membership';

export interface Saving {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  type: SavingType;
  referenceId?: string;
  createdAt: number;
}

export type LoanStatus = 'pending' | 'active' | 'cleared' | 'overdue';

export interface Loan {
  id: string;
  userId: string;
  userName: string;
  amount: number;
  purpose: string;
  repaymentPeriodMonths: number;
  principal: number;
  interestAccrued: number;
  amountRepaid: number;
  balance: number;
  dueDate: number;
  disbursementDate?: number;
  status: LoanStatus;
  createdAt: number;
  approvedBy?: string;
}

export type EmergencyStatus = 'open' | 'funded' | 'closed';

export interface Emergency {
  id: string;
  title: string;
  beneficiary: string;
  description: string;
  targetAmount: number;
  raisedAmount: number;
  status: EmergencyStatus;
  payoutRecorded: boolean;
  createdAt: number;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: number;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  createdAt: number;
}
