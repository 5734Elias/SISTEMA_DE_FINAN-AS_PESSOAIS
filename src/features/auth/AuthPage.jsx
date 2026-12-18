import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/common';
import { Input } from '../../components/forms';
import { ROUTES } from '../../routes/routePaths';
import './AuthPage.scss';

export const AuthPage = ({ mode = 'login' }) => {
  const navigate = useNavigate();
  const {
    users,
    storageWarning,
    login,
    selectDemoProfile,
    register,
    getRememberedCredentials,
  } = useAuth();

  const initialRemembered = mode === 'login' ? getRememberedCredentials() : null;
  const [currentMode, setCurrentMode] = useState(mode === 'register' ? 'register' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState(() =>
    initialRemembered?.remember && initialRemembered?.email ? initialRemembered.email : ''
  );
  const [rememberMe, setRememberMe] = useState(() =>
    Boolean(initialRemembered?.remember && initialRemembered?.email)
  );
  const [error, setError] = useState('');

  const handleQuickDemoSelect = (profileEmail) => {
    setError('');
    try {
      selectDemoProfile(profileEmail, rememberMe);
      navigate(ROUTES.DASHBOARD);
    } catch (err) {
      setError(err.message || 'Não foi possível selecionar o perfil demonstrativo.');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    try {
      if (currentMode === 'login') {
        if (!email.trim()) {
          setError('Informe o e-mail do perfil demonstrativo.');
          return;
        }
        login(email, '', rememberMe);
        navigate(ROUTES.DASHBOARD);
      } else {
        if (!name.trim() || !email.trim()) {
          setError('Nome e e-mail são obrigatórios.');
          return;
        }
        register(name.trim(), email.trim());
        navigate(ROUTES.DASHBOARD);
      }
    } catch (err) {
      setError(err.message || 'Ocorreu um erro. Verifique os dados e tente novamente.');
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-card__header">
          <div className="auth-card__logo">💰</div>
          <h1 className="auth-card__title">
            {currentMode === 'login' ? 'Acessar Modo Demonstração' : 'Criar Perfil Demonstrativo'}
          </h1>
          <p className="auth-card__subtitle">
            Ambiente demonstrativo local (use apenas dados fictícios). Os perfis compartilham os
            dados financeiros locais do navegador — sem autenticação ou isolamento real entre
            usuários.
          </p>
        </div>

        {storageWarning && (
          <div className="auth-alert auth-alert--error">
            Armazenamento local indisponível. As alterações desta sessão podem não ser salvas.
          </div>
        )}
        {error && <div className="auth-alert auth-alert--error">{error}</div>}

        {currentMode === 'login' && users?.length > 0 && (
          <div className="demo-profiles-box" aria-label="Perfis demonstrativos disponíveis">
            <p className="demo-profiles-box__label">Selecionar perfil demonstrativo:</p>
            <div className="demo-profiles-box__list">
              {users.map((profile) => (
                <Button
                  key={profile.id}
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleQuickDemoSelect(profile.email)}
                >
                  {profile.name} ({profile.email})
                </Button>
              ))}
            </div>
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          {currentMode === 'register' && (
            <Input
              label="Nome Fictício"
              placeholder="Ex: Maria Silva"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          )}

          <Input
            label="E-mail Demonstrativo"
            type="email"
            placeholder="demo@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          {currentMode === 'login' && (
            <div className="auth-form__options">
              <label className="remember-me-checkbox">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <span>Lembrar perfil</span>
              </label>
            </div>
          )}

          <Button type="submit" variant="primary" fullWidth size="lg">
            {currentMode === 'login' ? 'Entrar com Perfil' : 'Concluir Cadastro Demonstrativo'}
          </Button>

          <div className="auth-card__footer">
            {currentMode === 'login' ? (
              <p>
                Quer testar outro nome?{' '}
                <button
                  type="button"
                  className="switch-mode-btn"
                  onClick={() => {
                    setError('');
                    setCurrentMode('register');
                  }}
                >
                  Criar perfil demonstrativo
                </button>
              </p>
            ) : (
              <p>
                Já possui um perfil demonstrativo?{' '}
                <button
                  type="button"
                  className="switch-mode-btn"
                  onClick={() => {
                    setError('');
                    setCurrentMode('login');
                  }}
                >
                  Selecionar perfil
                </button>
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
