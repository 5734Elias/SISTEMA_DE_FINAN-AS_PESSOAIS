import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { AuthProvider, useAuth, migrateLegacyAuthStorage } from '../context/AuthContext';

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

describe('AuthContext (modo demonstração local + segurança de persistência)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('starts in demo mode with fictitious user and never persists password in localStorage', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isDemoMode).toBe(true);
    expect(result.current.currentUser?.email).toBe('demo@example.com');
    expect(result.current.currentUser?.password).toBeUndefined();

    const rawUsers = localStorage.getItem('@finances:registered_users');
    const rawSession = localStorage.getItem('@finances:current_user');
    expect(rawUsers).not.toContain('password');
    expect(rawUsers).not.toContain('demo-local-only');
    expect(rawSession).not.toContain('password');
    expect(rawSession).not.toContain('demo-local-only');
  });

  it('logs in with demo credentials and remembers only email (never password)', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.logout();
    });
    expect(result.current.currentUser).toBeNull();

    act(() => {
      result.current.login('demo@example.com', 'demo-local-only', true);
    });

    expect(result.current.currentUser?.email).toBe('demo@example.com');
    expect(result.current.currentUser?.password).toBeUndefined();

    const remembered = result.current.getRememberedCredentials();
    expect(remembered).toEqual({ email: 'demo@example.com', remember: true });
    expect(remembered.password).toBeUndefined();

    const rawRemembered = localStorage.getItem('@finances:remembered_credentials');
    expect(rawRemembered).not.toContain('password');
    expect(rawRemembered).not.toContain('demo-local-only');
  });

  it('keeps user logged out after AuthProvider remount and simulated page reload', () => {
    const firstMount = renderHook(() => useAuth(), { wrapper });
    expect(firstMount.result.current.currentUser?.email).toBe('demo@example.com');

    act(() => {
      firstMount.result.current.logout();
    });
    expect(firstMount.result.current.currentUser).toBeNull();
    firstMount.unmount();

    // Simula atualização de página / nova montagem do AuthProvider
    const secondMount = renderHook(() => useAuth(), { wrapper });
    expect(secondMount.result.current.currentUser).toBeNull();
    expect(localStorage.getItem('@finances:current_user')).toBeNull();
  });

  it('rejects invalid credentials on login', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(() => {
      act(() => {
        result.current.login('demo@example.com', 'wrong-pass');
      });
    }).toThrow('E-mail ou senha incorretos.');
  });

  it('registers a new fictitious user without ever persisting password to localStorage', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.register('Maria Teste', 'maria.teste@example.com', 'senha-demo-123');
    });

    expect(result.current.currentUser?.email).toBe('maria.teste@example.com');
    expect(result.current.currentUser?.password).toBeUndefined();

    const rawUsers = localStorage.getItem('@finances:registered_users');
    const parsedUsers = JSON.parse(rawUsers);
    expect(parsedUsers.every((u) => !('password' in u))).toBe(true);
    expect(rawUsers).not.toContain('senha-demo-123');
    expect(localStorage.getItem('@finances:current_user')).not.toContain('senha-demo-123');
    expect(logSpy).not.toHaveBeenCalled();

    expect(() => {
      act(() => {
        result.current.register('Maria Duplicada', 'maria.teste@example.com', 'outra-123');
      });
    }).toThrow('Este e-mail já está cadastrado.');
  });

  it('migrates legacy records with passwords idempotently while preserving financial data', () => {
    localStorage.setItem(
      '@finances:registered_users',
      JSON.stringify([
        { id: 'u1', name: 'Legado', email: 'legado@example.com', password: 'old-secret-password' },
      ])
    );
    localStorage.setItem(
      '@finances:current_user',
      JSON.stringify({ id: 'u1', name: 'Legado', email: 'legado@example.com', password: 'old-secret-password' })
    );
    localStorage.setItem(
      '@finances:remembered_credentials',
      JSON.stringify({ email: 'legado@example.com', password: 'old-secret-password', remember: true })
    );
    localStorage.setItem(
      '@finances:transactions',
      JSON.stringify([{ id: 'tx-1', description: 'Receita Fictícia', amount: 1500, type: 'income' }])
    );

    migrateLegacyAuthStorage();
    const afterFirstPass = {
      users: localStorage.getItem('@finances:registered_users'),
      session: localStorage.getItem('@finances:current_user'),
      remembered: localStorage.getItem('@finances:remembered_credentials'),
    };

    // Idempotência: segunda execução produz exatamente o mesmo estado
    migrateLegacyAuthStorage();
    expect(localStorage.getItem('@finances:registered_users')).toBe(afterFirstPass.users);
    expect(localStorage.getItem('@finances:current_user')).toBe(afterFirstPass.session);
    expect(localStorage.getItem('@finances:remembered_credentials')).toBe(afterFirstPass.remembered);

    expect(afterFirstPass.users).not.toContain('old-secret-password');
    expect(afterFirstPass.users).not.toContain('password');
    expect(afterFirstPass.session).not.toContain('old-secret-password');
    expect(afterFirstPass.remembered).not.toContain('old-secret-password');

    // Dados financeiros preservados integralmente
    expect(JSON.parse(localStorage.getItem('@finances:transactions'))).toHaveLength(1);
  });

  it('recovers safely from corrupted JSON and incompatible JSON schemas', () => {
    localStorage.setItem('@finances:registered_users', JSON.stringify({ unexpected: 'object' }));
    localStorage.setItem('@finances:current_user', JSON.stringify(['not', 'an', 'object']));
    localStorage.setItem('@finances:remembered_credentials', JSON.stringify(12345));

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.currentUser?.email).toBe('demo@example.com');
    expect(result.current.getRememberedCredentials()).toBeNull();

    localStorage.setItem('@finances:registered_users', '{invalid-json');
    localStorage.setItem('@finances:current_user', '{broken');
    localStorage.setItem('@finances:remembered_credentials', 'not-json');

    const second = renderHook(() => useAuth(), { wrapper });
    expect(second.result.current.currentUser?.email).toBe('demo@example.com');
    expect(second.result.current.getRememberedCredentials()).toBeNull();
  });

  it('handles localStorage failures gracefully without crashing', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    const { result } = renderHook(() => useAuth(), { wrapper });
    expect(result.current.currentUser?.email).toBe('demo@example.com');

    act(() => {
      result.current.logout();
    });
    expect(result.current.currentUser).toBeNull();
  });

  it('returns transparent demo notice on password reset without account enumeration', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    const res = result.current.sendPasswordReset('qualquer@example.com');

    expect(res.success).toBe(true);
    expect(res.message).toContain('Modo demonstração local');
  });
});
