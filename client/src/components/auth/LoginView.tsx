import React, { useState } from 'react';
import {
  Smartphone,
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  Building2,
} from 'lucide-react';
import { AuthService, type AuthUser, type UserRole } from '../../services/authService.js';
import { isDemoMode } from '../../services/supabaseClient.js';

interface LoginViewProps {
  onLoginSuccess: (user: AuthUser) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLoginSuccess }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTenantId, setSelectedTenantId] = useState<string>('tenant-001');

  const tenants = AuthService.getTenants();

  const handleFormLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Por favor preencha e-mail e senha.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const user = await AuthService.login(email, password);
      onLoginSuccess(user);
    } catch (err: any) {
      setError(err.message || 'Erro ao realizar login.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#0F172A',
        backgroundImage: 'radial-gradient(at 0% 0%, rgba(37, 99, 235, 0.15) 0px, transparent 50%), radial-gradient(at 100% 100%, rgba(22, 163, 74, 0.15) 0px, transparent 50%)',
        padding: '24px',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 440,
          backgroundColor: '#FFFFFF',
          borderRadius: 16,
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
          overflow: 'hidden',
          border: '1px solid rgba(255, 255, 255, 0.1)',
        }}
      >
        {/* CABEÇALHO DO LOGIN */}
        <div
          style={{
            padding: '28px 28px 20px',
            textAlign: 'center',
            borderBottom: '1px solid #F1F5F9',
            backgroundColor: '#FAFAFA',
          }}
        >
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 14,
              backgroundColor: '#16A34A',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 14px',
              boxShadow: '0 8px 16px -2px rgba(22, 163, 74, 0.3)',
            }}
          >
            <Smartphone size={28} color="#FFFFFF" />
          </div>

          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0F172A', margin: 0, letterSpacing: '-0.02em' }}>
            Hiago iPhones ERP
          </h2>
          <p style={{ fontSize: '0.8125rem', color: '#64748B', margin: '6px 0 0' }}>
            Acesso ao Sistema Comercial & CRM WhatsApp 360°
          </p>
        </div>

        {/* CORPO DO FORMULÁRIO */}
        <div style={{ padding: '24px 28px' }}>
          {error && (
            <div
              style={{
                backgroundColor: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#DC2626',
                borderRadius: 8,
                padding: '10px 14px',
                fontSize: '0.75rem',
                fontWeight: 600,
                marginBottom: 16,
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleFormLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* SELETOR DE LOJA MULTI-TENANT */}
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Building2 size={14} color="#2563EB" />
                <span>Loja / Filial (Multi-Tenant):</span>
              </label>
              <select
                value={selectedTenantId}
                onChange={(e) => setSelectedTenantId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: '1px solid #CBD5E1',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  color: '#0F172A',
                  backgroundColor: '#F8FAFC',
                  outline: 'none',
                }}
              >
                {tenants.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>

            {/* E-MAIL */}
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Mail size={14} color="#64748B" />
                <span>E-mail do Usuário:</span>
              </label>
              <input
                type="email"
                placeholder="Ex: hiago@loja.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: '1px solid #CBD5E1',
                  fontSize: '0.8125rem',
                  color: '#0F172A',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            {/* SENHA */}
            <div>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#334155', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                <Lock size={14} color="#64748B" />
                <span>Senha:</span>
              </label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 8,
                  border: '1px solid #CBD5E1',
                  fontSize: '0.8125rem',
                  color: '#0F172A',
                  outline: 'none',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                marginTop: 6,
                backgroundColor: '#16A34A',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: 8,
                padding: '11px',
                fontSize: '0.875rem',
                fontWeight: 700,
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                boxShadow: '0 4px 12px rgba(22, 163, 74, 0.3)',
                transition: 'all 0.15s ease',
              }}
            >
              <span>{loading ? 'Entrando...' : 'Entrar no Sistema'}</span>
              <ArrowRight size={16} />
            </button>
          </form>

          {isDemoMode && (
            <div
              style={{
                marginTop: 18,
                paddingTop: 16,
                borderTop: '1px dashed #E2E8F0',
              }}
            >
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0F172A', marginBottom: 8, textAlign: 'center' }}>
                Acesso Rápido — Demonstração (dados simulados no navegador)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {(
                  [
                    { role: 'admin', label: 'Proprietário (Total)' },
                    { role: 'manager', label: 'Gerente' },
                    { role: 'seller', label: 'Vendedor (PDV)' },
                    { role: 'technician', label: 'Técnico (OS)' },
                  ] as Array<{ role: UserRole; label: string }>
                ).map(item => (
                  <button
                    key={item.role}
                    type="button"
                    onClick={() => onLoginSuccess(AuthService.loginAsDemoRole(item.role))}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: '1px solid #CBD5E1',
                      backgroundColor: '#F8FAFC',
                      color: '#0F172A',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* RODAPÉ */}
        <div
          style={{
            padding: '12px 28px',
            backgroundColor: '#F8FAFC',
            borderTop: '1px solid #F1F5F9',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.6875rem',
            color: '#64748B',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <ShieldCheck size={12} color="#16A34A" />
            <span>Sessão Segura JWT / RLS</span>
          </span>
          <span>v2.4 • Multi-Tenant</span>
        </div>
      </div>
    </div>
  );
};

