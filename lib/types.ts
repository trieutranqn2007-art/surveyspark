export type Gender = 'nam' | 'nu' | 'khac';
export type Region = 'bac' | 'trung' | 'nam';

export interface Strike {
  at: number;
  reason: string;
  responseId?: string;
  revoked?: boolean;
}

export interface User {
  id: string;
  screened?: Record<string, boolean>; // kết quả câu hỏi sàng lọc theo từng khảo sát
  consentAt?: number; // thời điểm đồng ý Chính sách bảo mật
  consentVersion?: string;
  deletedAt?: number; // đã xoá tài khoản (ẩn danh hoá)
  email: string;
  passHash: string;
  name: string;
  school: string;
  major: string;
  year: string; // '1'..'6' | 'sau-dh'
  gender: Gender;
  region: Region;
  birthYear: number;
  role: 'user' | 'admin';
  createdAt: number;
  points: number;
  reputation: number;
  strikes: Strike[];
  lockedUntil?: number;
  lockCount: number;
  banned?: boolean;
  banReason?: string;
  premiumUntil?: number;
  deviceIds: string[];
  ipHash: string;
  approvedCount: number;
  rejectedCount: number;
  avatarHue: number;
  emailVerified?: boolean;
  welcomePending?: boolean; // điểm chào mừng chờ xác nhận email
  lastVerifyMailAt?: number;
  lastResetMailAt?: number; // lần cuối gửi email đặt lại mật khẩu (chống spam)
  refCode?: string; // mã mời bạn bè
  referredBy?: string; // userId người mời
  referralRewarded?: boolean; // người mời đã được thưởng chưa
  redeemProgress?: number; // số phiếu hợp lệ tích luỹ để chuộc 1 cảnh cáo
}

export interface CheckQuestion {
  question: string;
  options: string[];
  answer: number;
}

export interface SurveyFilters {
  schools: string[];
  majors: string[];
  years: string[];
  genders: Gender[];
  regions: Region[];
  minReputation: number;
}

export type SurveyStatus = 'active' | 'paused' | 'closed' | 'hidden';

export interface Report {
  userId: string;
  reason: string;
  at: number;
}

export interface Survey {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  field: string;
  url: string;
  trackingEntryId?: string;
  estMinutes: number;
  minSeconds: number;
  reward: number;
  target: number;
  completionCode: string;
  check?: CheckQuestion;
  filters: SurveyFilters;
  status: SurveyStatus;
  createdAt: number;
  deadline?: number;
  reports: Report[];
  boostedUntil?: number;
  hiddenReason?: string;
  reachedTargetAt?: number;
  maxSeconds?: number; // quá thời gian này phiên tự hết hạn
  hookSecret?: string; // khoá bí mật cho đồng bộ Google Form (Apps Script)
  hookLastAt?: number; // lần cuối nhận tín hiệu đồng bộ -> bật bắt buộc đồng bộ
  hookUnmatched?: number; // số tín hiệu có mã không khớp
  screen?: { question: string; options: string[]; accept: number[] }; // câu hỏi sàng lọc đối tượng
}

export type ResponseStatus = 'started' | 'pending' | 'approved' | 'rejected' | 'auto_rejected' | 'expired';

export interface Dispute {
  text: string;
  at: number;
  status: 'open' | 'upheld' | 'overturned';
  resolvedAt?: number;
  adminNote?: string;
}

export interface SurveyResponse {
  id: string;
  surveyId: string;
  userId: string;
  ownerId: string;
  token: string;
  reward: number;
  cost?: number; // điểm thực trừ của chủ form (thưởng + phí sàn)
  startedAt: number;
  submittedAt?: number;
  seconds?: number;
  codeAttempts: number;
  status: ResponseStatus;
  autoReason?: string;
  rejectReason?: string;
  reviewedAt?: number;
  autoApproved?: boolean;
  dispute?: Dispute;
  formSubmittedAt?: number; // thời điểm Google Form ghi nhận phiếu (qua đồng bộ)
}

export interface Tx {
  id: string;
  userId: string;
  amount: number;
  kind: 'welcome' | 'escrow' | 'refund' | 'earn' | 'purchase' | 'admin' | 'boost' | 'dispute';
  note: string;
  at: number;
}

export interface Notif {
  id: string;
  userId: string;
  text: string;
  href?: string;
  tone: 'info' | 'good' | 'warn' | 'bad';
  at: number;
  read: boolean;
}

export interface Purchase {
  id: string;
  userId: string;
  pack: string;
  points: number;
  premiumDays: number;
  price: number;
  status: 'pending' | 'claimed' | 'approved' | 'rejected' | 'cancelled';
  at: number;
  ref: string;
  claimedAt?: number; // người mua bấm "Tôi đã chuyển khoản"
  decidedAt?: number;
  decidedBy?: string;
  note?: string;
}

export interface DB {
  version: number;
  users: Record<string, User>;
  surveys: Record<string, Survey>;
  responses: Record<string, SurveyResponse>;
  txs: Tx[];
  notifs: Notif[];
  purchases: Record<string, Purchase>;
  signups: Record<string, number[]>; // ipHash -> timestamps
  lastSweep: number;
}

export const emptyDB = (): DB => ({
  version: 1,
  users: {},
  surveys: {},
  responses: {},
  txs: [],
  notifs: [],
  purchases: {},
  signups: {},
  lastSweep: 0,
});
