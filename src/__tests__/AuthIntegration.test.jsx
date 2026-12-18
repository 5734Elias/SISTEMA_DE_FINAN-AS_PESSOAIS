import { describe, it, expect, beforeEach, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { AppRoutes } from '../routes/AppRoutes';

const renderApp = (initialRoute = '/dashboard') =>
  render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <ThemeProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ThemeProvider>
    </MemoryRouter>
  );

describe('Integração UI: AuthPage + AppRoutes + Logout (Opção A)', () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  it('redirects to login when logged out and allows quick demo profile selection to enter dashboard', () => {
    localStorage.setItem('@finances:demo_logged_out', 'true');
    renderApp('/dashboard');

    expect(screen.getByText('Acessar sua Conta')).toBeInTheDocument();
    const demoBtn = screen.getByRole('button', {
      name: /Usuário Demonstração \(demo@example\.com\)/i,
    });
    expect(demoBtn).toBeInTheDocument();

    fireEvent.click(demoBtn);

    expect(screen.getByText(/Visão Geral/i)).toBeInTheDocument();
  });

  it('supports registering a new demo profile, reloading, and re-entering via quick profile selection', () => {
    localStorage.setItem('@finances:demo_logged_out', 'true');
    const firstRender = renderApp('/register');

    fireEvent.change(screen.getByPlaceholderText('Ex: Maria Silva'), {
      target: { value: 'Carlos Demo' },
    });
    fireEvent.change(screen.getByPlaceholderText('seu.email@exemplo.com'), {
      target: { value: 'carlos.demo@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Concluir Cadastro' }));

    expect(screen.getByText(/Visão Geral/i)).toBeInTheDocument();
    expect(localStorage.getItem('@finances:registered_users')).toContain('carlos.demo@example.com');
    expect(localStorage.getItem('@finances:registered_users')).not.toContain('password');

    // Simula logout + recarregamento da página
    localStorage.setItem('@finances:demo_logged_out', 'true');
    localStorage.removeItem('@finances:current_user');
    firstRender.unmount();

    renderApp('/dashboard');
    expect(screen.getByText('Acessar sua Conta')).toBeInTheDocument();

    const carlosBtn = screen.getByRole('button', {
      name: /Carlos Demo \(carlos\.demo@example\.com\)/i,
    });
    fireEvent.click(carlosBtn);
    expect(screen.getByText(/Visão Geral/i)).toBeInTheDocument();
  });
});
