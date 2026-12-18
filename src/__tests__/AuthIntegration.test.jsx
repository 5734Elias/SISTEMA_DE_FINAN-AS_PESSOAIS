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

  it('redirects to login when logged out and allows quick demo profile selection without password fields', () => {
    localStorage.setItem('@finances:demo_logged_out', 'true');
    renderApp('/dashboard');

    expect(screen.getByText('Acessar Modo Demonstração')).toBeInTheDocument();
    expect(screen.queryByLabelText(/Senha/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Lembrar perfil/i)).toBeInTheDocument();

    const demoBtn = screen.getByRole('button', {
      name: /Usuário Demonstração \(demo@example\.com\)/i,
    });
    fireEvent.click(demoBtn);

    expect(screen.getByText(/Visão Geral/i)).toBeInTheDocument();
  });

  it('performs logout via Header UI, persists logout across reload, and allows registering and returning', () => {
    const firstRender = renderApp('/dashboard');
    expect(screen.getByText(/Visão Geral/i)).toBeInTheDocument();

    // Logout efetivo pela interface (Header)
    fireEvent.click(screen.getByRole('button', { name: 'Sair da conta' }));
    expect(screen.getByText('Acessar Modo Demonstração')).toBeInTheDocument();
    firstRender.unmount();

    // Recarregamento após logout mantém redirecionamento para login
    const secondRender = renderApp('/dashboard');
    expect(screen.getByText('Acessar Modo Demonstração')).toBeInTheDocument();

    // Cadastro de novo perfil demonstrativo pela UI
    fireEvent.click(screen.getByRole('button', { name: 'Criar perfil demonstrativo' }));
    fireEvent.change(screen.getByPlaceholderText('Ex: Maria Silva'), {
      target: { value: 'Carlos Demo' },
    });
    fireEvent.change(screen.getByPlaceholderText('demo@example.com'), {
      target: { value: 'carlos.demo@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Concluir Cadastro Demonstrativo' }));

    expect(screen.getByText(/Visão Geral/i)).toBeInTheDocument();
    expect(localStorage.getItem('@finances:registered_users')).toContain('carlos.demo@example.com');
    expect(localStorage.getItem('@finances:registered_users')).not.toContain('password');

    // Logout pela UI + reload + retorno pelo botão do perfil cadastrado
    fireEvent.click(screen.getByRole('button', { name: 'Sair da conta' }));
    secondRender.unmount();

    renderApp('/dashboard');
    const carlosBtn = screen.getByRole('button', {
      name: /Carlos Demo \(carlos\.demo@example\.com\)/i,
    });
    fireEvent.click(carlosBtn);
    expect(screen.getByText(/Visão Geral/i)).toBeInTheDocument();
  });
});
