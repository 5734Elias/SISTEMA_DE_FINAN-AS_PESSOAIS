import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

const USERS_STORAGE_KEY = '@finances:registered_users';
const SESSION_STORAGE_KEY = '@finances:current_user';
const REMEMBERED_CREDS_KEY = '@finances:remembered_credentials';

export const IS_DEMO_MODE = true;

// Usuário exclusivamente demonstrativo (ambiente local client-side, sem backend)
const DEMO_USER = {
  id: 'demo-user-1',
  name: 'Usuário Demonstração',
  email: 'demo@example.com',
  password: 'demo-local-only',
};

const sanitizeSessionUser = (user) => {
  if (!user || typeof user !== 'object') return null;
  const { id, name, email } = user;
  if (!id || !email) return null;
  return { id, name: name || 'Usuário Demonstração', email };
};

const loadStoredUsers = () => {
  try {
    const saved = localStorage.getItem(USERS_STORAGE_KEY);
    if (!saved) return [DEMO_USER];
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [DEMO_USER];
  } catch {
    return [DEMO_USER];
  }
};

const loadStoredSession = () => {
  try {
    const saved = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!saved) return sanitizeSessionUser(DEMO_USER);
    const parsed = JSON.parse(saved);
    return sanitizeSessionUser(parsed) || sanitizeSessionUser(DEMO_USER);
  } catch {
    return sanitizeSessionUser(DEMO_USER);
  }
};

export const AuthProvider = ({ children }) => {
  const [users, setUsers] = useState(loadStoredUsers);
  const [currentUser, setCurrentUser] = useState(loadStoredSession);

  useEffect(() => {
    try {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    } catch {
      // Ignora indisponibilidade ou cota de localStorage
    }
  }, [users]);

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sanitizeSessionUser(currentUser)));
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignora indisponibilidade ou cota de localStorage
    }
  }, [currentUser]);

  const login = (email, password, remember = false) => {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const userFound = users.find(
      (u) => u.email.toLowerCase() === normalizedEmail && u.password === password
    );

    if (!userFound) {
      throw new Error('E-mail ou senha incorretos.');
    }

    const safeSession = sanitizeSessionUser(userFound);
    setCurrentUser(safeSession);

    try {
      if (remember) {
        // Armazena apenas o e-mail lembrado (nunca persiste senha no localStorage)
        localStorage.setItem(
          REMEMBERED_CREDS_KEY,
          JSON.stringify({ email: safeSession.email, remember: true })
        );
      } else {
        localStorage.removeItem(REMEMBERED_CREDS_KEY);
      }
    } catch {
      // Ignora indisponibilidade de localStorage
    }

    return safeSession;
  };

  const register = (name, email, password) => {
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanName || !cleanEmail || !password) {
      throw new Error('Todos os campos são obrigatórios.');
    }

    const existing = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      throw new Error('Este e-mail já está cadastrado.');
    }

    const newUser = {
      id: Date.now().toString(),
      name: cleanName,
      email: cleanEmail,
      password,
    };

    const safeSession = sanitizeSessionUser(newUser);
    setUsers((prev) => [...prev, newUser]);
    setCurrentUser(safeSession);
    return safeSession;
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const sendPasswordReset = (email) => {
    const cleanEmail = String(email || '').trim();
    if (!cleanEmail) {
      throw new Error('Informe um endereço de e-mail.');
    }
    return {
      success: true,
      message:
        'Modo demonstração local: nenhum e-mail real é enviado. Utilize as credenciais fictícias de demonstração.',
    };
  };

  const getRememberedCredentials = () => {
    try {
      const saved = localStorage.getItem(REMEMBERED_CREDS_KEY);
      if (!saved) return null;
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed.email !== 'string') return null;
      return { email: parsed.email, remember: Boolean(parsed.remember) };
    } catch {
      return null;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        users,
        isDemoMode: IS_DEMO_MODE,
        login,
        register,
        logout,
        sendPasswordReset,
        getRememberedCredentials,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider');
  }
  return context;
};
