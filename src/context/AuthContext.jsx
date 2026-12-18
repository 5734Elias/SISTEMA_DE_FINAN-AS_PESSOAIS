import { createContext, useContext, useState, useEffect } from 'react';
import {
  USERS_STORAGE_KEY,
  SESSION_STORAGE_KEY,
  REMEMBERED_CREDS_KEY,
  LOGGED_OUT_FLAG_KEY,
  IS_DEMO_MODE,
  DEMO_USER_PROFILE,
  safeGetItem,
  safeSetItem,
  safeRemoveItem,
  sanitizeUserRecord,
  sanitizeSessionUser,
  normalizeUsersList,
  migrateLegacyAuthStorage,
} from './authStorage';

const AuthContext = createContext();

const loadInitialState = () => {
  const { storageError } = migrateLegacyAuthStorage();
  const usersRes = safeGetItem(USERS_STORAGE_KEY);
  let initialUsers = [{ ...DEMO_USER_PROFILE }];
  if (usersRes.value) {
    try {
      initialUsers = normalizeUsersList(JSON.parse(usersRes.value));
    } catch {
      initialUsers = [{ ...DEMO_USER_PROFILE }];
    }
  }

  let initialSession = sanitizeSessionUser(DEMO_USER_PROFILE);
  const loggedOutFlag = safeGetItem(LOGGED_OUT_FLAG_KEY);
  if (loggedOutFlag.value === 'true') {
    initialSession = null;
  } else {
    const sessionRes = safeGetItem(SESSION_STORAGE_KEY);
    if (sessionRes.value) {
      try {
        initialSession =
          sanitizeSessionUser(JSON.parse(sessionRes.value)) ||
          sanitizeSessionUser(DEMO_USER_PROFILE);
      } catch {
        initialSession = sanitizeSessionUser(DEMO_USER_PROFILE);
      }
    }
  }

  return { initialUsers, initialSession, storageError: storageError || usersRes.error || loggedOutFlag.error };
};

export const AuthProvider = ({ children }) => {
  const [initial] = useState(loadInitialState);
  const [users, setUsers] = useState(initial.initialUsers);
  const [currentUser, setCurrentUser] = useState(initial.initialSession);
  const [storageWarning, setStorageWarning] = useState(initial.storageError);

  useEffect(() => {
    const normalized = normalizeUsersList(users);
    safeSetItem(USERS_STORAGE_KEY, JSON.stringify(normalized));
  }, [users]);

  useEffect(() => {
    const clean = sanitizeSessionUser(currentUser);
    if (clean) {
      safeSetItem(SESSION_STORAGE_KEY, JSON.stringify(clean));
    } else {
      safeRemoveItem(SESSION_STORAGE_KEY);
    }
  }, [currentUser]);

  /**
   * Opção A: Acesso demonstrativo por seleção explícita de perfil fictício.
   * Não valida nem persiste senhas no navegador.
   */
  const selectDemoProfile = (email, remember = false) => {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const userFound = users.find((u) => u.email.toLowerCase() === normalizedEmail);

    if (!userFound) {
      throw new Error('Perfil demonstrativo não encontrado.');
    }

    if (!safeRemoveItem(LOGGED_OUT_FLAG_KEY)) {
      setStorageWarning(true);
    }

    const safeSession = sanitizeSessionUser(userFound);
    setCurrentUser(safeSession);

    if (remember) {
      if (
        !safeSetItem(
          REMEMBERED_CREDS_KEY,
          JSON.stringify({ email: safeSession.email, remember: true })
        )
      ) {
        setStorageWarning(true);
      }
    } else if (!safeRemoveItem(REMEMBERED_CREDS_KEY)) {
      setStorageWarning(true);
    }

    return safeSession;
  };

  // Mantém assinatura compatível com a interface existente, operando em modo demonstrativo (Opção A)
  const login = (email, _passwordOrUnused = '', remember = false) => {
    return selectDemoProfile(email, remember);
  };

  const register = (name, email, _passwordOrUnused = '') => {
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanName || !cleanEmail) {
      throw new Error('Todos os campos são obrigatórios.');
    }

    const existing = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      throw new Error('Este e-mail já está cadastrado.');
    }

    const newUser = sanitizeUserRecord({
      id: `demo-${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      isDemo: true,
    });

    if (!safeRemoveItem(LOGGED_OUT_FLAG_KEY)) {
      setStorageWarning(true);
    }

    const safeSession = sanitizeSessionUser(newUser);
    setUsers((prev) => normalizeUsersList([...prev, newUser]));
    setCurrentUser(safeSession);
    return safeSession;
  };

  const logout = () => {
    if (!safeSetItem(LOGGED_OUT_FLAG_KEY, 'true')) {
      setStorageWarning(true);
    }
    if (!safeRemoveItem(SESSION_STORAGE_KEY)) {
      setStorageWarning(true);
    }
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
        'Modo demonstração local: nenhum e-mail real é enviado. Selecione um perfil demonstrativo para acessar.',
    };
  };

  const getRememberedCredentials = () => {
    const res = safeGetItem(REMEMBERED_CREDS_KEY);
    if (res.error) setStorageWarning(true);
    if (!res.value) return null;
    try {
      const parsed = JSON.parse(res.value);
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
        storageWarning,
        login,
        selectDemoProfile,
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
