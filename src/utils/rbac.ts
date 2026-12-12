import type { PageId, UserRole } from '../types/claim';

export interface RolePolicy {
  role: UserRole;
  label: string;
  description: string;
  allowedPages: PageId[];
  defaultPage: PageId;
  canEditClaims: boolean;
  canDeleteClaims: boolean;
  canSettlePayments: boolean;
  canManageTargets: boolean;
  canManageDataCloud: boolean;
  canManageUsers: boolean;
  canShareDashboard: boolean;
}

export const ROLE_POLICIES: Record<UserRole, RolePolicy> = {
  manajemen: {
    role: 'manajemen',
    label: 'Manajemen',
    description:
      'Hanya mengakses halaman Dashboard beserta seluruh filter, grafik, monitoring piutang, STS, dan fitur Share Link Dashboard.',
    allowedPages: ['dashboard'],
    defaultPage: 'dashboard',
    canEditClaims: false,
    canDeleteClaims: false,
    canSettlePayments: false,
    canManageTargets: false,
    canManageDataCloud: false,
    canManageUsers: false,
    canShareDashboard: true,
  },
  kabid_pendapatan: {
    role: 'kabid_pendapatan',
    label: 'Kabid Pendapatan',
    description:
      'Akses penuh ke halaman Dashboard, Input Data, serta menu Setting (Akses User, Pengaturan Target, Data & Cloud, dan Panduan PDF).',
    allowedPages: [
      'dashboard',
      'input',
      'settings',
    ],
    defaultPage: 'dashboard',
    canEditClaims: true,
    canDeleteClaims: true,
    canSettlePayments: false,
    canManageTargets: true,
    canManageDataCloud: true,
    canManageUsers: true,
    canShareDashboard: true,
  },
  operator_aplikasi: {
    role: 'operator_aplikasi',
    label: 'Operator Aplikasi',
    description:
      'Akses penuh ke halaman Dashboard, Input Data, pendaftaran user, Pengaturan Target, Data & Cloud, dan Panduan PDF di bar menu Setting.',
    allowedPages: [
      'dashboard',
      'input',
      'settings',
    ],
    defaultPage: 'dashboard',
    canEditClaims: true,
    canDeleteClaims: true,
    canSettlePayments: false,
    canManageTargets: true,
    canManageDataCloud: true,
    canManageUsers: true,
    canShareDashboard: true,
  },
  operator_claim: {
    role: 'operator_claim',
    label: 'Operator Claim',
    description:
      'Hanya dapat mengakses halaman Input Data untuk mencatat atau memperbarui berkas klaim pasien.',
    allowedPages: ['input'],
    defaultPage: 'input',
    canEditClaims: true,
    canDeleteClaims: false,
    canSettlePayments: false,
    canManageTargets: false,
    canManageDataCloud: false,
    canManageUsers: false,
    canShareDashboard: false,
  },
  operator_pendapatan: {
    role: 'operator_pendapatan',
    label: 'Operator Pendapatan',
    description:
      'Halaman Pelunasan sedang dinonaktifkan sementara; akses diarahkan ke halaman Dashboard (hanya lihat).',
    allowedPages: ['dashboard'],
    defaultPage: 'dashboard',
    canEditClaims: false,
    canDeleteClaims: false,
    canSettlePayments: false,
    canManageTargets: false,
    canManageDataCloud: false,
    canManageUsers: false,
    canShareDashboard: false,
  },
};

export const ALL_ROLES: UserRole[] = [
  'manajemen',
  'kabid_pendapatan',
  'operator_aplikasi',
  'operator_claim',
  'operator_pendapatan',
];

export function getRolePolicy(role: UserRole): RolePolicy {
  return ROLE_POLICIES[role] || ROLE_POLICIES.manajemen;
}

export function canAccessPage(role: UserRole, page: PageId): boolean {
  if (page === 'pelunasan') return false;
  return getRolePolicy(role).allowedPages.includes(page);
}

export function getDefaultPageForRole(role: UserRole): PageId {
  return getRolePolicy(role).defaultPage;
}
