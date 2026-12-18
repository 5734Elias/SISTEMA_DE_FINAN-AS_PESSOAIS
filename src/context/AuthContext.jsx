import { createContext, useContext, useState, useEffect, useRef } from 'react';

const AuthContext = createContext();

const USERS_STORAGE_KEY = '@finances:registered_users';
const SESSION_STORAGE_KEY = '@finances:current_user';
const REMEMBERED_CREDS_KEY = '@finances:remembered_credentials';
const LOGGED_OUT_FLAG_KEY = '@finances:demo_logged_out';

export const IS_DEMO_MODE = true;

const DEMO_USER_PROFILE = {
  id: 'demo-user-1',
  name: 'Usuário Demonstração',
  email: 'demo@example.com',
  isDemo: true,
};

// Credencial exclusivamente demonstrativa mantida apenas em memória (nunca persistida no navegador)
const DEMO_ACCESS_CODE = 'demo-local-only';

const sanitizeUserRecord = (user) => {
  if (!user || typeof user !== 'object' || Array.isArray(user)) return null;
  const id = typeof user.id === 'string' && user.id.trim() ? user.id.trim() : null;
  const email = typeof user.email === 'string' && user.email.trim() ? user.email.trim().toLowerCase() : null;
  if (!id || !email) return null;
  const name = typeof user.name === 'string' && user.name.trim() ? user.name.trim() : 'Usuário Demonstração';
  return { id, name, email, isDemo: true };
};

const sanitizeSessionUser = (user) => {
  const clean = sanitizeUserRecord(user);
  if (!clean) return null;
  return { id: clean.id, name: clean.name, email: clean.email };
};

const hasSensitiveAuthFields = (record) => {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return false;
  return (
    'password' in record ||
    'pass' in record ||
    'senha' in record ||
    'token' in record
  );
};

const safeGetItem = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const safeSetItem = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignora indisponibilidade ou cota de localStorage
  }
};

const safeRemoveItem = (key) => {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignora indisponibilidade de localStorage
  }
};

/**
 * Migra registros legados de autenticação removendo propriedades sensíveis (senhas/tokens)
 * sem apagar dados financeiros ou configurações não sensíveis. Operação idempotente.
 */
export const migrateLegacyAuthStorage = () => {
  // 1. Migrar lista de usuários registrados
  const rawUsers = safeGetItem(USERS_STORAGE_KEY);
  if (rawUsers !== null) {
    try {
      const parsed = JSON.parse(rawUsers);
      if (Array.isArray(parsed)) {
        const sanitized = parsed.map(sanitizeUserRecord).filter(Boolean);
        const hadSensitive = parsed.some(hasSensitiveAuthFields);
        const nextList = sanitized.length > 0 ? sanitized : [DEMO_USER_PROFILE];
        if (hadSensitive || sanitized.length !== parsed.length) {
          safeSetItem(USERS_STORAGE_KEY, JSON.stringify(nextList));
        }
      } else {
        safeSetItem(USERS_STORAGE_KEY, JSON.stringify([DEMO_USER_PROFILE]));
      }
    } catch {
      safeSetItem(USERS_STORAGE_KEY, JSON.stringify([DEMO_USER_PROFILE]));
    }
  }

  // 2. Migrar sessão atual
  const rawSession = safeGetItem(SESSION_STORAGE_KEY);
  if (rawSession !== null) {
    try {
      const parsed = JSON.parse(rawSession);
      const clean = sanitizeSessionUser(parsed);
      if (!clean) {
        safeRemoveItem(SESSION_STORAGE_KEY);
      } else if (hasSensitiveAuthFields(parsed)) {
        safeSetItem(SESSION_STORAGE_KEY, JSON.stringify(clean));
      }
    } catch {
      safeRemoveItem(SESSION_STORAGE_KEY);
    }
  }

  // 3. Migrar credenciais lembradas (preserva apenas e-mail e flag remember)
  const rawRemembered = safeGetItem(REMEMBERED_CREDS_KEY);
  if (rawRemembered !== null) {
    try {
      const parsed = JSON.parse(rawRemembered);
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed) ||
        typeof parsed.email !== 'string' ||
        !parsed.email.trim()
      ) {
        safeRemoveItem(REMEMBERED_CREDS_KEY);
      } else if (hasSensitiveAuthFields(parsed)) {
        safeSetItem(
          REMEMBERED_CREDS_KEY,
          JSON.stringify({
            email: parsed.email.trim().toLowerCase(),
            remember: Boolean(parsed.remember),
          })
        );
      }
    } catch {
      safeRemoveItem(REMEMBERED_CREDS_KEY);
    }
  }
};

const loadStoredUsers = () => {
  migrateLegacyAuthStorage();
  const saved = safeGetItem(USERS_STORAGE_KEY);
  if (!saved) return [DEMO_USER_PROFILE];
  try {
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [DEMO_USER_PROFILE];
    const sanitized = parsed.map(sanitizeUserRecord).filter(Boolean);
    return sanitized.length > 0 ? sanitized : [DEMO_USER_PROFILE];
  } catch {
    return [DEMO_USER_PROFILE];
  }
};

const loadStoredSession = () => {
  migrateLegacyAuthStorage();
  if (safeGetItem(LOGGED_OUT_FLAG_KEY) === 'true') {
    return null;
  }

  const saved = safeGetItem(SESSION_STORAGE_KEY);
  if (!saved) {
    return sanitizeSessionUser(DEMO_USER_PROFILE);
  }
  try {
    const parsed = JSON.parse(saved);
    return sanitizeSessionUser(parsed) || sanitizeSessionUser(DEMO_USER_PROFILE);
  } catch {
    return sanitizeSessionUser(DEMO_USER_PROFILE);
  }
};

export const AuthProvider = ({ children }) => {
  const [users, setUsers] = useState(loadStoredUsers);
  const [currentUser, setCurrentUser] = useState(loadStoredSession);
  // Mapa apenas em memória para senhas fictícias cadastradas na sessão atual (nunca salvo no navegador)
  const sessionDemoCredentialsRef = useRef(
    new Map([[DEMO_USER_PROFILE.email, DEMO_ACCESS_CODE]])
  );

  useEffect(() => {
    const sanitized = users.map(sanitizeUserRecord).filter(Boolean);
    safeSetItem(
      USERS_STORAGE_KEY,
      JSON.stringify(sanitized.length > 0 ? sanitized : [DEMO_USER_PROFILE])
    );
  }, [users]);

  useEffect(() => {
    const clean = sanitizeSessionUser(currentUser);
    if (clean) {
      safeSetItem(SESSION_STORAGE_KEY, JSON.stringify(clean));
    } else {
      safeRemoveItem(SESSION_STORAGE_KEY);
    }
  }, [currentUser]);

  const login = (email, password, remember = false) => {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const userFound = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    const expectedCode = sessionDemoCredentialsRef.current.get(normalizedEmail);

    if (!userFound || !password || password !== expectedCode) {
      throw new Error('E-mail ou senha incorretos.');
    }

    safeRemoveItem(LOGGED_OUT_FLAG_KEY);
    const safeSession = sanitizeSessionUser(userFound);
    setCurrentUser(safeSession);

    if (remember) {
      // Armazena apenas o e-mail lembrado (nunca persiste senha no localStorage)
      safeSetItem(
        REMEMBERED_CREDS_KEY,
        JSON.stringify({ email: safeSession.email, remember: true })
      );
    } else {
      safeRemoveItem(REMEMBERED_CREDS_KEY);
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

    const newUser = sanitizeUserRecord({
      id: Date.now().toString(),
      name: cleanName,
      email: cleanEmail,
      isDemo: true,
    });

    sessionDemoCredentialsRef.current.set(cleanEmail, password);
    safeRemoveItem(LOGGED_OUT_FLAG_KEY);

    const safeSession = sanitizeSessionUser(newUser);
    setUsers((prev) => [...prev, newUser]);
    setCurrentUser(safeSession);
    return safeSession;
  };

  const logout = () => {
    safeSetItem(LOGGED_OUT_FLAG_KEY, 'true');
    safeRemoveItem(SESSION_STORAGE_KEY);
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
    const saved = safeGetItem(REMEMBERED_CREDS_KEY);
    if (!saved) return null;
    try {
      const parsed = JSON.parse(saved);
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed) ||
        typeof parsed.email !== 'string' ||
        !parsed.email.trim()
      ) {
        return null;
      }
      return { email: parsed.email.trim().toLowerCase(), remember: Boolean(parsed.remember) };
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
