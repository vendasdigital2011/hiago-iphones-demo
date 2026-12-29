import { isDemoMode, supabase } from '../services/supabaseClient.js';

function handleDemoApi<T>(url: string, options?: RequestInit): T {
  const method = (options?.method || 'GET').toUpperCase();
  let body: any = {};
  if (typeof options?.body === 'string') {
    try {
      body = JSON.parse(options.body);
    } catch {
      body = {};
    }
  }

  if (url.includes('/api/whatsapp/evolution/status')) {
    return {
      success: true,
      data: {
        state: 'open',
        instanceName: 'hiago-demo',
        storePhone: '+55 77 99900-0000',
        configured: true,
      },
    } as T;
  }

  if (url.includes('/api/whatsapp/evolution/qrcode')) {
    return {
      success: true,
      data: {
        code: 'DEMO-WHATSAPP-CONNECTED',
        pairingCode: 'DEMO-1234',
      },
    } as T;
  }

  if (url.includes('/api/whatsapp/send')) {
    return {
      success: true,
      messageId: `demo-msg-${Date.now()}`,
      status: 'sent',
      to: body?.to || '',
    } as T;
  }

  if (url.includes('/api/whatsapp/ai/suggest')) {
    const name = String(body?.customerName || 'Cliente').split(' ')[0];
    return {
      success: true,
      data: {
        intent: 'consulta_comercial',
        source: 'demo-copilot',
        suggestions: [
          {
            id: 'demo-s1',
            title: 'Resposta Comercial + Trade-in',
            category: 'trade_in',
            intentDetected: 'interesse_upgrade',
            text: `Olá ${name}! Temos o iPhone 16 Pro disponível à pronta entrega e aceitamos seu iPhone usado como entrada após avaliação rápida no balcão. Quer simular agora?`,
          },
          {
            id: 'demo-s2',
            title: 'Condições de Parcelamento',
            category: 'direct_reply',
            intentDetected: 'consulta_pagamento',
            text: `${name}, parcelamos em até 12x no cartão e também aceitamos PIX com condição especial à vista. Posso reservar uma unidade para você?`,
          },
        ],
      },
    } as T;
  }

  if (url.includes('/api/whatsapp/roi-metrics')) {
    return {
      success: true,
      data: {
        totalReferred: 4,
        convertedSales: 2,
        revenueGenerated: 12090,
        rewardsPaid: 200,
      },
    } as T;
  }

  if (url.includes('/api/whatsapp/referrals/generate')) {
    const firstWord = String(body?.customerName || 'VIP').split(' ')[0].toUpperCase().replace(/[^A-Z0-9]/g, '');
    const code = `HIAGO-${firstWord}10`;
    return {
      success: true,
      data: {
        id: crypto.randomUUID(),
        customerName: body?.customerName || 'Cliente Demo',
        customerPhone: body?.customerPhone || '',
        deviceBought: body?.deviceBought || 'iPhone 16 Pro',
        referralCode: code,
        referralLink: `https://vendasdigital2011.github.io/hiago-iphones-demo/#/ref/${code}`,
        friendsInvited: 0,
        friendsConverted: 0,
        totalRewardEarned: 0,
        pendingReward: 0,
        createdAt: new Date().toISOString(),
      },
    } as T;
  }

  if (url.includes('/api/whatsapp/')) {
    return {
      success: true,
      data: method === 'GET' ? [] : { ok: true },
    } as T;
  }

  if (url.includes('/api/financial-intelligence/config')) {
    return {
      success: true,
      data: {
        openaiApiKeyConfigured: false,
        model: 'demo-deterministic',
        temperature: 0.3,
        maxTokens: 2500,
        defaultCardFeeRate: 3.2,
        targetGrossMargin: 25.0,
        targetNetMargin: 12.0,
        minCashReserveDays: 30,
      },
    } as T;
  }

  if (url.includes('/api/financial-intelligence/analyze')) {
    return {
      success: false,
      error: 'Modo Demo ativo: utilizando motor financeiro determinístico local.',
    } as T;
  }

  return { success: true, data: {} } as T;
}

export async function fetchApiJson<T = any>(
  url: string,
  options?: RequestInit,
  unavailableMessage = 'Servidor do WhatsApp indisponível'
): Promise<T> {
  if (isDemoMode) {
    return handleDemoApi<T>(url, options);
  }

  const headers = new Headers(options?.headers || {});
  if (!headers.has('Authorization')) {
    try {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    } catch {
      // Sem sessão ativa: backend responderá 401
    }
  }

  const res = await fetch(url, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new Error(unavailableMessage);
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || unavailableMessage);
  }
  return data as T;
}
