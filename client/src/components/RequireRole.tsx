import React from 'react';
import { useAuth } from '../context/AuthContext.js';
import type { UserRole } from '../services/authService.js';

interface RequireRoleProps {
  roles: UserRole[];
  children: React.ReactNode;
}

export function RequireRole({ roles, children }: RequireRoleProps) {
  const user = useAuth();
  if (!user || !roles.includes(user.role)) {
    return (
      <div style={{ padding: '48px 32px', maxWidth: 640, margin: '0 auto', textAlign: 'center' }}>
        <p style={{ color: 'var(--status-danger)', fontWeight: 600, fontSize: '0.95rem' }}>
          Sem permissão para esta área.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}
