import type { User } from '@supabase/supabase-js';
import type { ERPNavTab } from '../components/Sidebar.js';
import { isDemoMode, supabase } from './supabaseClient.js';
import { setDemoRoleSession } from '../demo/demoSupabase.js';

export type UserRole = 'admin' | 'manager' | 'seller' | 'technician';

export interface AuthUser {
  userId: string;
  tenantId: string;
  name: string;
  email: string;
  role: UserRole;
  storeName: string;
}

export interface TenantInfo {
  id: string;
  name: string;
  slug: string;
  cnpj?: string;
  active: boolean;
}

const VALID_ROLES: readonly UserRole[] = ['admin', 'manager', 'seller', 'technician'];

const DEFAULT_TENANTS: TenantInfo[] = [
  {
    id: 'tenant-001',
    name: 'Hiago iPhones - Matriz Centro',
    slug: 'hiago-iphones-matriz',
    active: true,
  },
];

/**
 * Matriz oficial de permissões por rota/aba (fonte única de verdade para Sidebar e RequireRole).
 */
export const TAB_ALLOWED_ROLES: Record<ERPNavTab, readonly UserRole[]> = {
  dashboard: ['admin', 'manager', 'seller', 'technician'],
  profile: ['admin', 'manager', 'seller', 'technician'],
  crm_customers: ['admin', 'manager', 'seller', 'technician'],

  // Operação comercial (Vendedor + Gerência)
  checkout: ['admin', 'manager', 'seller'],
  sales_history: ['admin', 'manager', 'seller'],
  customers: ['admin', 'manager', 'seller'],
  after_sales: ['admin', 'manager', 'seller'],
  stock_dashboard: ['admin', 'manager', 'seller'],
  inventory: ['admin', 'manager', 'seller'],
  showcase: ['admin', 'manager', 'seller'],

  // Assistência técnica (Técnico + Gerência)
  assistance_dashboard: ['admin', 'manager', 'technician'],
  service_order: ['admin', 'manager', 'technician'],
  services: ['admin', 'manager', 'technician'],
  warranty: ['admin', 'manager', 'technician'],
  parts: ['admin', 'manager', 'technician'],

  // Gestão financeira e operacional (Gerente + Proprietário)
  cash: ['admin', 'manager'],
  phone_purchases: ['admin', 'manager'],
  products: ['admin', 'manager'],
  suppliers: ['admin', 'manager'],
  labels: ['admin', 'manager'],
  financial_intelligence: ['admin', 'manager'],
  financial: ['admin', 'manager'],
  reports: ['admin', 'manager'],
  commissions: ['admin', 'manager'],
  timecard: ['admin', 'manager'],
  settings: ['admin', 'manager'],
  support: ['admin', 'manager'],

  // Exclusivo Proprietário (admin)
  users: ['admin'],
  subscription: ['admin'],
  migration: ['admin'],
};

export function isValidRole(role: unknown): role is UserRole {
  return typeof role === 'string' && (VALID_ROLES as readonly string[]).includes(role);
}

export function getRoleLabel(role: UserRole): string {
  switch (role) {
    case 'admin':
      return 'Proprietário';
    case 'manager':
      return 'Gerente';
    case 'seller':
      return 'Vendedor';
    case 'technician':
      return 'Técnico';
  }
}

export function toAppUser(u: User): AuthUser {
  const role = u.app_metadata?.role;
  if (!isValidRole(role)) {
    throw new Error('Usuário sem perfil. Fale com o administrador.');
  }
  return {
    userId: u.id,
    tenantId: u.app_metadata?.tenantId ?? 'tenant-001',
    email: u.email!,
    role,
    name: u.app_metadata?.name ?? u.email!.split('@')[0],
    storeName: u.app_metadata?.storeName ?? 'Hiago iPhones - Matriz Centro',
  };
}

function clearLegacyAuthStorage(): void {
  const keys = [
    'hiago_crm_master_session',
    'hiago_crm_pwd_hashes',
    'hiago_crm_auth_user',
    'hiago_crm_jwt_token',
    'hiago_auth_user',
  ];
  for (const key of keys) {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore storage errors
    }
  }
}

export class AuthService {
  /**
   * Realiza login exclusivamente via Supabase Auth e valida o perfil em `app_metadata.role`.
   */
  public static async login(email: string, password: string): Promise<AuthUser> {
    const cleanEmail = (email || '').trim().toLowerCase();
    clearLegacyAuthStorage();

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (error || !data.user) {
      throw new Error('E-mail ou senha inválidos.');
    }

    const role = data.user.app_metadata?.role;
    if (!isValidRole(role)) {
      await supabase.auth.signOut().catch(() => {});
      throw new Error('Usuário sem perfil. Fale com o administrador.');
    }

    return toAppUser(data.user);
  }

  /**
   * Acesso instantâneo em modo demonstração (GitHub Pages / sem banco real)
   */
  public static loginAsDemoRole(role: UserRole): AuthUser {
    if (!isDemoMode) {
      throw new Error('Modo demonstração desabilitado.');
    }
    const session = setDemoRoleSession(role);
    return toAppUser(session.user);
  }

  /**
   * Verifica sessão ativa no Supabase Auth.
   */
  public static async isAuthenticated(): Promise<boolean> {
    return (await this.getSessionUser()) !== null;
  }

  /**
   * Obtém o usuário autenticado exclusivamente a partir da sessão do Supabase Auth.
   */
  public static async getSessionUser(): Promise<AuthUser | null> {
    try {
      const { data } = await supabase.auth.getSession();
      const sessionUser = data.session?.user;
      if (!sessionUser) return null;

      if (!isValidRole(sessionUser.app_metadata?.role)) {
        await supabase.auth.signOut().catch(() => {});
        return null;
      }

      return toAppUser(sessionUser);
    } catch {
      return null;
    }
  }

  /**
   * Altera a senha do usuário autenticado via Supabase Auth.
   */
  public static async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    if (!currentPassword) {
      throw new Error('Informe sua senha atual.');
    }
    if (newPassword.length < 8) {
      throw new Error('A nova senha deve ter no mínimo 8 caracteres.');
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const sessionUser = sessionData?.session?.user;
    if (!sessionUser?.email) {
      throw new Error('Sessão expirada. Faça login novamente.');
    }

    const { error: checkErr } = await supabase.auth.signInWithPassword({
      email: sessionUser.email.trim().toLowerCase(),
      password: currentPassword,
    });
    if (checkErr) {
      throw new Error('Senha atual incorreta.');
    }

    const { error: updateErr } = await supabase.auth.updateUser({ password: newPassword });
    if (updateErr) {
      throw new Error(updateErr.message || 'Falha ao atualizar senha no Supabase Auth.');
    }
  }

  /**
   * Encerra a sessão no Supabase Auth e limpa resquícios locais.
   */
  public static async logout(): Promise<void> {
    clearLegacyAuthStorage();
    await supabase.auth.signOut().catch(() => {});
  }

  /**
   * Lista a loja configurada (sem unidades fictícias).
   */
  public static getTenants(): TenantInfo[] {
    return DEFAULT_TENANTS;
  }

  /**
   * Retorna os perfis autorizados para uma aba.
   */
  public static getAllowedRolesForTab(tab: ERPNavTab): UserRole[] {
    return [...(TAB_ALLOWED_ROLES[tab] ?? ['admin'])];
  }

  /**
   * Regras de RBAC: verifica se o papel tem permissão de acessar a aba/rota.
   */
  public static canAccessTab(role: UserRole, tab: ERPNavTab): boolean {
    const allowed = TAB_ALLOWED_ROLES[tab];
    return Boolean(allowed && allowed.includes(role));
  }
}
