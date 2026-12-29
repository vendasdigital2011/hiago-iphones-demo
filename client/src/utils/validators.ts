/**
 * Utilitários de Validação e Sanitização — Hiago iPhones ERP
 */

/**
 * Valida se a string é um IMEI válido (15 dígitos numéricos).
 * Aplica algoritmo de Luhn para validação de integridade do dígito verificador.
 */
export function validateIMEI(rawImei: string): boolean {
  const cleaned = rawImei.replace(/\D/g, '');

  if (!cleaned || cleaned.length !== 15) {
    return false;
  }

  // Algoritmo de Luhn para IMEI (Norma 3GPP/Anatel)
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    let digit = parseInt(cleaned.charAt(i), 10);
    // Para índices ímpares (posições 2, 4, 6... do número 0-indexed)
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
  }

  return sum % 10 === 0;
}

/**
 * Valida telefone brasileiro com DDD (celular 11 dígitos ou fixo 10 dígitos).
 */
export function validatePhoneBR(rawPhone: string): { isValid: boolean; error?: string } {
  const cleaned = rawPhone.replace(/\D/g, '');

  if (!cleaned) {
    return { isValid: false, error: 'Telefone é obrigatório' };
  }

  if (cleaned.length < 10 || cleaned.length > 11) {
    return { 
      isValid: false, 
      error: 'Telefone deve incluir DDD + número (10 ou 11 dígitos)' 
    };
  }

  const ddd = parseInt(cleaned.substring(0, 2), 10);
  if (ddd < 11 || ddd > 99) {
    return { isValid: false, error: 'DDD inválido' };
  }

  // Celulares no Brasil iniciam com 9
  if (cleaned.length === 11 && cleaned.charAt(2) !== '9') {
    return { isValid: false, error: 'Celular deve começar com o dígito 9 após o DDD' };
  }

  return { isValid: true };
}

/**
 * Formata telefone para exibição amigável: (77) 98844-2211
 */
export function formatPhoneBR(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (cleaned.length === 11) {
    return `(${cleaned.substring(0, 2)}) ${cleaned.substring(2, 7)}-${cleaned.substring(7)}`;
  }
  if (cleaned.length === 10) {
    return `(${cleaned.substring(0, 2)}) ${cleaned.substring(2, 6)}-${cleaned.substring(6)}`;
  }
  return phone;
}

/**
 * Aplica máscara progressiva de telefone brasileiro (apenas dígitos, máximo 11).
 */
export function maskPhoneBR(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '').slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

/**
 * Aplica máscara progressiva de CPF (apenas dígitos, máximo 11).
 */
export function maskCPF(rawCpf: string): string {
  const digits = rawCpf.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

/**
 * Valida CPF pelos dígitos verificadores (rejeita sequências repetidas como 111.111.111-11).
 */
export function validateCPF(rawCpf: string): { isValid: boolean; error?: string } {
  const digits = rawCpf.replace(/\D/g, '');
  if (!digits) return { isValid: true };
  if (digits.length !== 11) {
    return { isValid: false, error: 'CPF deve conter 11 dígitos.' };
  }
  if (/^(\d)\1{10}$/.test(digits)) {
    return { isValid: false, error: 'CPF inválido.' };
  }

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(digits[i]) * (10 - i);
  }
  let remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== Number(digits[9])) {
    return { isValid: false, error: 'CPF inválido (dígito verificador incorreto).' };
  }

  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += Number(digits[i]) * (11 - i);
  }
  remainder = (sum * 10) % 11;
  if (remainder === 10 || remainder === 11) remainder = 0;
  if (remainder !== Number(digits[10])) {
    return { isValid: false, error: 'CPF inválido (dígito verificador incorreto).' };
  }

  return { isValid: true };
}
