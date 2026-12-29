import type { Session, User } from '@supabase/supabase-js';
import { createDemoSeedTables } from './demoSeed.js';
import { newId } from '../lib/id.js';

const DEMO_PREFIX = 'hiago_demo_v1_';
const DEMO_SEED_FLAG = `${DEMO_PREFIX}seeded_v1`;
const DEMO_AUTH_KEY = `${DEMO_PREFIX}auth_role`;

export type DemoRole = 'admin' | 'manager' | 'seller' | 'technician';

const DEMO_PROFILES: Record<DemoRole, { id: string; name: string; email: string; role: DemoRole }> = {
  admin: {
    id: 'demo-user-admin',
    name: 'Hiago (Proprietário Demo)',
    email: 'proprietario@demo.com',
    role: 'admin',
  },
  manager: {
    id: 'demo-user-manager',
    name: 'Marina (Gerente Demo)',
    email: 'gerente@demo.com',
    role: 'manager',
  },
  seller: {
    id: 'demo-user-seller',
    name: 'João (Vendedor Demo)',
    email: 'vendedor@demo.com',
    role: 'seller',
  },
  technician: {
    id: 'demo-user-tech',
    name: 'Carlos (Técnico Demo)',
    email: 'tecnico@demo.com',
    role: 'technician',
  },
};

function ensureSeeded(): void {
  try {
    if (localStorage.getItem(DEMO_SEED_FLAG) === '1') return;
    const seed = createDemoSeedTables();
    for (const [table, rows] of Object.entries(seed)) {
      localStorage.setItem(`${DEMO_PREFIX}${table}`, JSON.stringify(rows));
    }
    localStorage.setItem(DEMO_SEED_FLAG, '1');
    if (!localStorage.getItem(DEMO_AUTH_KEY)) {
      localStorage.setItem(DEMO_AUTH_KEY, 'admin');
    }
  } catch {
    // ignore storage quota errors
  }
}

export function resetDemoDatabase(): void {
  try {
    const keysToDelete: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(DEMO_PREFIX)) keysToDelete.push(k);
    }
    keysToDelete.forEach(k => localStorage.removeItem(k));
    ensureSeeded();
  } catch {
    // ignore
  }
}

function readTable(table: string): any[] {
  ensureSeeded();
  try {
    const raw = localStorage.getItem(`${DEMO_PREFIX}${table}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore
  }
  return [];
}

function writeTable(table: string, rows: any[]): void {
  try {
    localStorage.setItem(`${DEMO_PREFIX}${table}`, JSON.stringify(rows));
  } catch {
    // ignore
  }
}

function toDemoSupabaseUser(role: DemoRole): User {
  const p = DEMO_PROFILES[role] || DEMO_PROFILES.admin;
  return {
    id: p.id,
    aud: 'authenticated',
    role: 'authenticated',
    email: p.email,
    app_metadata: {
      role: p.role,
      name: p.name,
      storeName: 'Hiago iPhones - Modo Demo',
      tenantId: 'demo-tenant-001',
    },
    user_metadata: {},
    created_at: new Date().toISOString(),
  } as unknown as User;
}

function getDemoSession(): Session | null {
  ensureSeeded();
  const roleRaw = localStorage.getItem(DEMO_AUTH_KEY);
  if (!roleRaw || roleRaw === 'signed_out') return null;
  const role = (['admin', 'manager', 'seller', 'technician'].includes(roleRaw) ? roleRaw : 'admin') as DemoRole;
  const user = toDemoSupabaseUser(role);
  return {
    access_token: `demo-token-${role}`,
    refresh_token: `demo-refresh-${role}`,
    expires_in: 86400,
    token_type: 'bearer',
    user,
  } as unknown as Session;
}

type AuthListener = (event: string, session: Session | null) => void;
const authListeners = new Set<AuthListener>();

function notifyAuthListeners(event: string, session: Session | null): void {
  authListeners.forEach(cb => {
    try {
      cb(event, session);
    } catch {
      // ignore
    }
  });
}

export function setDemoRoleSession(role: DemoRole): Session {
  localStorage.setItem(DEMO_AUTH_KEY, role);
  const session = getDemoSession()!;
  notifyAuthListeners('SIGNED_IN', session);
  return session;
}

type FilterFn = (row: any) => boolean;

class DemoQueryBuilder implements PromiseLike<{ data: any; error: any }> {
  private table: string;
  private op: 'select' | 'insert' | 'update' | 'upsert' | 'delete' = 'select';
  private payload: any = null;
  private filters: FilterFn[] = [];
  private orderBy: { col: string; ascending: boolean } | null = null;
  private limitCount: number | null = null;
  private singleMode: 'none' | 'single' | 'maybeSingle' = 'none';
  private returnSelect = false;

  constructor(table: string) {
    this.table = table;
  }

  select(_cols?: string): this {
    if (this.op !== 'select') {
      this.returnSelect = true;
    }
    return this;
  }

  insert(rows: any | any[]): this {
    this.op = 'insert';
    this.payload = Array.isArray(rows) ? rows : [rows];
    return this;
  }

  update(values: Record<string, any>): this {
    this.op = 'update';
    this.payload = values;
    return this;
  }

  upsert(rows: any | any[]): this {
    this.op = 'upsert';
    this.payload = Array.isArray(rows) ? rows : [rows];
    return this;
  }

  delete(): this {
    this.op = 'delete';
    return this;
  }

  eq(col: string, val: any): this {
    this.filters.push(r => r?.[col] === val);
    return this;
  }

  neq(col: string, val: any): this {
    this.filters.push(r => r?.[col] !== val);
    return this;
  }

  ilike(col: string, pattern: string): this {
    const clean = String(pattern || '').replace(/%/g, '').toLowerCase();
    this.filters.push(r => String(r?.[col] ?? '').toLowerCase().includes(clean));
    return this;
  }

  in(col: string, vals: any[]): this {
    this.filters.push(r => vals.includes(r?.[col]));
    return this;
  }

  order(col: string, opts?: { ascending?: boolean }): this {
    this.orderBy = { col, ascending: opts?.ascending !== false };
    return this;
  }

  limit(n: number): this {
    this.limitCount = n;
    return this;
  }

  single(): this {
    this.singleMode = 'single';
    return this;
  }

  maybeSingle(): this {
    this.singleMode = 'maybeSingle';
    return this;
  }

  private matches(row: any): boolean {
    return this.filters.every(fn => fn(row));
  }

  private execute(): { data: any; error: any } {
    const rows = readTable(this.table);
    const nowIso = new Date().toISOString();

    if (this.op === 'select') {
      let result = rows.filter(r => this.matches(r));
      if (this.orderBy) {
        const { col, ascending } = this.orderBy;
        result = [...result].sort((a, b) => {
          const av = a?.[col] ?? '';
          const bv = b?.[col] ?? '';
          if (av < bv) return ascending ? -1 : 1;
          if (av > bv) return ascending ? 1 : -1;
          return 0;
        });
      }
      if (this.limitCount !== null) {
        result = result.slice(0, this.limitCount);
      }
      if (this.singleMode === 'single') {
        if (result.length === 0) return { data: null, error: { message: 'Row not found' } };
        return { data: result[0], error: null };
      }
      if (this.singleMode === 'maybeSingle') {
        return { data: result[0] ?? null, error: null };
      }
      return { data: result, error: null };
    }

    if (this.op === 'insert') {
      const inserted = (this.payload as any[]).map(item => ({
        id: item.id || newId(),
        created_at: item.created_at || nowIso,
        ...item,
      }));
      writeTable(this.table, [...inserted, ...rows]);
      if (this.singleMode === 'single' || this.singleMode === 'maybeSingle') {
        return { data: inserted[0] ?? null, error: null };
      }
      return { data: this.returnSelect ? inserted : inserted, error: null };
    }

    if (this.op === 'upsert') {
      const items = this.payload as any[];
      const next = [...rows];
      const saved: any[] = [];
      for (const item of items) {
        const id = item.id || newId();
        const idx = next.findIndex(r => r.id === id);
        const record = { ...(idx >= 0 ? next[idx] : {}), ...item, id, updated_at: nowIso };
        if (idx >= 0) next[idx] = record;
        else next.unshift(record);
        saved.push(record);
      }
      writeTable(this.table, next);
      if (this.singleMode === 'single' || this.singleMode === 'maybeSingle') {
        return { data: saved[0] ?? null, error: null };
      }
      return { data: saved, error: null };
    }

    if (this.op === 'update') {
      const updatedRows: any[] = [];
      const next = rows.map(r => {
        if (!this.matches(r)) return r;
        const updated = { ...r, ...this.payload, updated_at: nowIso };
        updatedRows.push(updated);
        return updated;
      });
      writeTable(this.table, next);
      if (this.singleMode === 'single') {
        if (updatedRows.length === 0) return { data: null, error: { message: 'Row not found' } };
        return { data: updatedRows[0], error: null };
      }
      if (this.singleMode === 'maybeSingle') {
        return { data: updatedRows[0] ?? null, error: null };
      }
      return { data: updatedRows, error: null };
    }

    if (this.op === 'delete') {
      const removed: any[] = [];
      const kept = rows.filter(r => {
        if (this.matches(r)) {
          removed.push(r);
          return false;
        }
        return true;
      });
      writeTable(this.table, kept);
      return { data: removed, error: null };
    }

    return { data: null, error: null };
  }

  then<TResult1 = { data: any; error: any }, TResult2 = never>(
    onfulfilled?: ((value: { data: any; error: any }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.execute()).then(onfulfilled, onrejected);
  }
}

export function createDemoSupabaseClient() {
  ensureSeeded();

  return {
    from(table: string) {
      return new DemoQueryBuilder(table);
    },

    async rpc(fnName: string, args: Record<string, any> = {}) {
      if (fnName === 'create_product_transaction') {
        const p = args.p_product || {};
        const products = readTable('products');
        const created = {
          id: newId(),
          name: p.name,
          sku: p.sku,
          barcode: p.barcode || null,
          brand: p.brand || 'Hiago Tech',
          category: p.category || 'Capa',
          description: p.description || null,
          unit: p.unit || 'un',
          cost_price: Number(p.cost_price || 0),
          sell_price: Number(p.sell_price || 0),
          current_stock: Number(p.current_stock || 0),
          min_stock: Number(p.min_stock || 5),
          reserved_stock: Number(p.reserved_stock || 0),
          supplier_id: p.supplier_id || null,
          location: p.location || null,
          status: p.status || 'active',
          created_at: new Date().toISOString(),
        };
        writeTable('products', [created, ...products]);
        return { data: created, error: null };
      }

      if (fnName === 'adjust_product_stock') {
        const products = readTable('products');
        const idx = products.findIndex(p => p.id === args.p_product_id);
        if (idx < 0) return { data: null, error: { message: 'Produto não encontrado' } };
        const nextStock = Number(products[idx].current_stock || 0) + Number(args.p_delta || 0);
        if (nextStock < 0) return { data: null, error: { message: 'Estoque insuficiente' } };
        products[idx] = { ...products[idx], current_stock: nextStock };
        writeTable('products', products);
        return { data: { product_id: products[idx].id, new_stock: nextStock }, error: null };
      }

      if (fnName === 'cancel_sale_transaction') {
        const sales = readTable('sales');
        const idx = sales.findIndex(s => s.id === args.p_sale_id);
        if (idx < 0) return { data: null, error: { message: 'Venda não encontrada' } };
        const sale = sales[idx];
        sales[idx] = {
          ...sale,
          status: 'cancelled',
          cancellation_reason: args.p_reason,
          cancelled_at: new Date().toISOString(),
          cancelled_by: args.p_cancelled_by || 'Operador Demo',
        };
        writeTable('sales', sales);

        // Devolve aparelhos vendidos ao estoque
        const items = readTable('sale_items').filter(i => i.sale_id === sale.id);
        const devices = readTable('devices').map(d =>
          items.some(it => it.imei && it.imei === d.imei) ? { ...d, status: 'available' } : d
        );
        writeTable('devices', devices);

        // Registra estorno no caixa aberto
        const openReg = readTable('cash_registers').find(r => r.status === 'open');
        if (openReg) {
          const txs = readTable('cash_transactions');
          txs.unshift({
            id: newId(),
            register_id: openReg.id,
            sale_id: sale.id,
            type: 'outflow',
            category: 'estorno',
            amount: Number(sale.total_amount || 0),
            description: `Estorno Venda ${sale.sale_number} (${args.p_reason})`,
            operator_name: args.p_cancelled_by || 'Operador Demo',
            created_at: new Date().toISOString(),
          });
          writeTable('cash_transactions', txs);
        }

        // Cancela tarefas de pós-venda da venda
        const tasks = readTable('after_sales_tasks').map(t =>
          t.sale_id === sale.id ? { ...t, status: 'cancelled' } : t
        );
        writeTable('after_sales_tasks', tasks);

        return { data: { success: true }, error: null };
      }

      return { data: null, error: { message: `RPC ${fnName} não implementada no modo demo` } };
    },

    auth: {
      async getSession() {
        return { data: { session: getDemoSession() }, error: null };
      },
      async getUser() {
        const session = getDemoSession();
        if (!session) return { data: { user: null }, error: { message: 'No session' } };
        return { data: { user: session.user }, error: null };
      },
      async signInWithPassword({ email }: { email: string; password: string }) {
        const clean = (email || '').trim().toLowerCase();
        const role: DemoRole =
          clean.includes('gerente') || clean.includes('manager')
            ? 'manager'
            : clean.includes('vendedor') || clean.includes('seller')
              ? 'seller'
              : clean.includes('tecnico') || clean.includes('tech')
                ? 'technician'
                : 'admin';
        const session = setDemoRoleSession(role);
        return { data: { user: session.user, session }, error: null };
      },
      async updateUser(_attrs: any) {
        return { data: { user: getDemoSession()?.user || null }, error: null };
      },
      async signOut() {
        localStorage.setItem(DEMO_AUTH_KEY, 'signed_out');
        notifyAuthListeners('SIGNED_OUT', null);
        return { error: null };
      },
      onAuthStateChange(cb: AuthListener) {
        authListeners.add(cb);
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                authListeners.delete(cb);
              },
            },
          },
        };
      },
    },
  };
}
