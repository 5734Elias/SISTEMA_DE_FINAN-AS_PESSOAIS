import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '../context/AuthContext';
import {
  USERS_STORAGE_KEY,
  SESSION_STORAGE_KEY,
  REMEMBERED_CREDS_KEY,
  migrateLegacyAuthStorage,
} from '../context/authStorage';

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

describe('AuthContext (Opção A: modo demonstrativo + allowlist + resiliência)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('starts in demo mode with fictitious user and never persists password in localStorage', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isDemoMode).toBe(true);
    expect(result.current.currentUser?.email).toBe('demo@example.com');
    expect(result.current.currentUser?.password).toBeUndefined();

    const rawUsers = localStorage.getItem(USERS_STORAGE_KEY);
    const rawSession = localStorage.getItem(SESSION_STORAGE_KEY);
    expect(rawUsers).not.toContain('password');
    expect(rawSession).not.toContain('password');
  });

  it('allows selecting demo profile and remembers only email (never password)', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.logout();
    });
    expect(result.current.currentUser).toBeNull();

    act(() => {
      result.current.selectDemoProfile('demo@example.com', true);
    });

    expect(result.current.currentUser?.email).toBe('demo@example.com');
    expect(result.current.currentUser?.password).toBeUndefined();

    const remembered = result.current.getRememberedCredentials();
    expect(remembered).toEqual({ email: 'demo@example.com', remember: true });
    expect(remembered.password).toBeUndefined();
    expect(localStorage.getItem(REMEMBERED_CREDS_KEY)).not.toContain('password');
  });

  it('persists newly registered profile across reload and allows re-login without password', () => {
    const firstMount = renderHook(() => useAuth(), { wrapper });

    act(() => {
      firstMount.result.current.register('Maria Teste', 'maria.teste@example.com', 'ignorado-123');
    });
    expect(firstMount.result.current.currentUser?.email).toBe('maria.teste@example.com');
    expect(localStorage.getItem(USERS_STORAGE_KEY)).not.toContain('ignorado-123');

    act(() => {
      firstMount.result.current.logout();
    });
    firstMount.unmount();

    // Simula recarregamento da página após logout
    const secondMount = renderHook(() => useAuth(), { wrapper });
    expect(secondMount.result.current.currentUser).toBeNull();

    // Novo acesso ao perfil cadastrado após recarregamento
    act(() => {
      secondMount.result.current.selectDemoProfile('maria.teste@example.com', false);
    });
    expect(secondMount.result.current.currentUser?.email).toBe('maria.teste@example.com');
    expect(secondMount.result.current.currentUser?.name).toBe('Maria Teste');
  });

  it('rejects unknown profile on login', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(() => {
      act(() => {
        result.current.login('nao-existe@example.com', '');
      });
    }).toThrow('Perfil demonstrativo não encontrado.');
  });

  it('rejects duplicate email registration', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.register('Maria Teste', 'maria.teste@example.com');
    });

    expect(() => {
      act(() => {
        result.current.register('Maria Duplicada', 'maria.teste@example.com');
      });
    }).toThrow('Este e-mail já está cadastrado.');
  });

  it('migrates multiple legacy users with allowlist, deduplication, demo guarantee, and preserves financial/theme data', () => {
    localStorage.setItem(
      USERS_STORAGE_KEY,
      JSON.stringify([
        { id: 'u1', name: 'Legado Um', email: 'um@example.com', password: 'secret-1', unknownRole: 'admin' },
        { id: 'u1', name: 'Legado Dois', email: 'dois@example.com', senha: 'secret-2', extraFlag: true },
        { id: 'u3', name: 'Duplicado Um', email: 'UM@example.com', token: 'tok-123' },
      ])
    );
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ id: 'u1', name: 'Legado Um', email: 'um@example.com', password: 'secret-1', extra: 42 })
    );
    localStorage.setItem(
      REMEMBERED_CREDS_KEY,
      JSON.stringify({ email: 'um@example.com', password: 'secret-1', remember: true, unknown: 'x' })
    );
    localStorage.setItem('@finances:transactions', JSON.stringify([{ id: 'tx-1', amount: 1500 }]));
    localStorage.setItem('@finances:accounts', JSON.stringify([{ id: 'ac-1', balance: 500 }]));
    localStorage.setItem('@finances:budgets', JSON.stringify([{ id: 'bg-1', limit: 300 }]));
    localStorage.setItem('@finances:investments', JSON.stringify([{ id: 'iv-1', ticker: 'PETR4' }]));
    localStorage.setItem('@finances:theme', 'dark');

    migrateLegacyAuthStorage();
    const firstSnapshot = localStorage.getItem(USERS_STORAGE_KEY);
    migrateLegacyAuthStorage(); // idempotência
    expect(localStorage.getItem(USERS_STORAGE_KEY)).toBe(firstSnapshot);

    const migratedUsers = JSON.parse(firstSnapshot);
    expect(migratedUsers.some((u) => u.email === 'demo@example.com')).toBe(true);
    expect(migratedUsers).toHaveLength(3); // demo + um + dois (duplicado removido)
    for (const u of migratedUsers) {
      expect(Object.keys(u).sort()).toEqual(['email', 'id', 'isDemo', 'name']);
    }

    const session = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY));
    expect(Object.keys(session).sort()).toEqual(['email', 'id', 'name']);

    const remembered = JSON.parse(localStorage.getItem(REMEMBERED_CREDS_KEY));
    expect(Object.keys(remembered).sort()).toEqual(['email', 'remember']);

    // Dados financeiros e preferências visuais preservados
    expect(JSON.parse(localStorage.getItem('@finances:transactions'))).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem('@finances:accounts'))).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem('@finances:budgets'))).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem('@finances:investments'))).toHaveLength(1);
    expect(localStorage.getItem('@finances:theme')).toBe('dark');
  });

  it('recovers safely from corrupted JSON and incompatible JSON schemas', () => {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify({ unexpected: 'object' }));
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(['not', 'an', 'object']));
    localStorage.setItem(REMEMBERED_CREDS_KEY, JSON.stringify(12345));

    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.currentUser?.email).toBe('demo@example.com');
    expect(result.current.getRememberedCredentials()).toBeNull();

    localStorage.setItem(USERS_STORAGE_KEY, '{invalid-json');
    localStorage.setItem(SESSION_STORAGE_KEY, '{broken');
    localStorage.setItem(REMEMBERED_CREDS_KEY, 'not-json');

    const second = renderHook(() => useAuth(), { wrapper });
    expect(second.result.current.currentUser?.email).toBe('demo@example.com');
    expect(second.result.current.getRememberedCredentials()).toBeNull();
  });

  it('resolves successive ID collisions deterministically (e.g. x-3, x, x) and reconciles session', () => {
    localStorage.setItem(
      USERS_STORAGE_KEY,
      JSON.stringify([
        { id: 'x-3', name: 'Perfil A', email: 'a@example.com' },
        { id: 'x', name: 'Perfil B', email: 'b@example.com' },
        { id: 'x', name: 'Perfil C', email: 'c@example.com' },
      ])
    );
    localStorage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ id: 'x', name: 'Nome Antigo', email: 'c@example.com' })
    );

    migrateLegacyAuthStorage();
    const migrated = JSON.parse(localStorage.getItem(USERS_STORAGE_KEY));
    const ids = migrated.map((u) => u.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual(['demo-user-1', 'x-3', 'x', 'x-1']);

    // Sessão reconciliada com o novo ID normalizado ('x-1') e nome do perfil
    const reconciledSession = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY));
    expect(reconciledSession).toEqual({ id: 'x-1', name: 'Perfil C', email: 'c@example.com' });

    // Idempotência: segunda execução mantém exatamente os mesmos IDs e sessão
    const snapshot = localStorage.getItem(USERS_STORAGE_KEY);
    migrateLegacyAuthStorage();
    expect(localStorage.getItem(USERS_STORAGE_KEY)).toBe(snapshot);
  });

  it('handles individual localStorage getItem, setItem, and removeItem failures gracefully', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('ReadError');
    });
    const r1 = renderHook(() => useAuth(), { wrapper });
    expect(r1.result.current.storageWarning).toBe(true);
    r1.unmount();
    vi.restoreAllMocks();

    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const r2 = renderHook(() => useAuth(), { wrapper });
    expect(() => {
      act(() => {
        r2.result.current.logout();
      });
    }).not.toThrow();
    r2.unmount();
    vi.restoreAllMocks();

    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('RemoveError');
    });
    const r3 = renderHook(() => useAuth(), { wrapper });
    expect(() => {
      act(() => {
        r3.result.current.logout();
      });
    }).not.toThrow();
    expect(r3.result.current.currentUser).toBeNull();
  });

  it('returns transparent demo notice on password reset without account enumeration', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    const res = result.current.sendPasswordReset('qualquer@example.com');

    expect(res.success).toBe(true);
    expect(res.message).toContain('Modo demonstração local');
  });
});
