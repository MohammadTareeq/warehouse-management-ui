import type { Role } from '../api/types';

export const roleLabels: Record<Role, string> = {
  admin: 'Admin',
  auditor: 'Auditor',
  technician: 'Technician',
};

export const stockRoles: readonly Role[] = ['admin', 'technician'];
export const dashboardRoles: readonly Role[] = ['admin', 'auditor'];
export const adminRoles: readonly Role[] = ['admin'];
