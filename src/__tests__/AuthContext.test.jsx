import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '../context/AuthContext';

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;

describe('AuthContext (modo demonstração local)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts in demo mode with fictitious user and never exposes password in session', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.isDemoMode).toBe(true);
    expect(result.current.currentUser?.email).toBe('demo@example.com');
    expect(result.current.currentUser?.password).toBeUndefined();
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

    const rawSession = localStorage.getItem('@finances:current_user');
    expect(rawSession).not.toContain('demo-local-only');
  });

  it('rejects invalid credentials on login', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(() => {
      act(() => {
        result.current.login('demo@example.com', 'wrong-pass');
      });
    }).toThrow('E-mail ou senha incorretos.');
  });

  it('registers a new fictitious user and rejects duplicate emails', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });

    act(() => {
      result.current.register('Maria Teste', 'maria.teste@example.com', 'senha-demo-123');
    });

    expect(result.current.currentUser?.email).toBe('maria.teste@example.com');
    expect(result.current.currentUser?.password).toBeUndefined();

    expect(() => {
      act(() => {
        result.current.register('Maria Duplicada', 'maria.teste@example.com', 'outra-123');
      });
    }).toThrow('Este e-mail já está cadastrado.');
  });

  it('recovers safely when localStorage contains corrupted JSON', () => {
    localStorage.setItem('@finances:registered_users', '{invalid-json');
    localStorage.setItem('@finances:current_user', '{broken');
    localStorage.setItem('@finances:remembered_credentials', 'not-json');

    const { result } = renderHook(() => useAuth(), { wrapper });

    expect(result.current.currentUser?.email).toBe('demo@example.com');
    expect(result.current.getRememberedCredentials()).toBeNull();
  });

  it('returns transparent demo notice on password reset without account enumeration', () => {
    const { result } = renderHook(() => useAuth(), { wrapper });
    const res = result.current.sendPasswordReset('qualquer@example.com');

    expect(res.success).toBe(true);
    expect(res.message).toContain('Modo demonstração local');
  });
});
