export const USERS_STORAGE_KEY = '@finances:registered_users';
export const SESSION_STORAGE_KEY = '@finances:current_user';
export const REMEMBERED_CREDS_KEY = '@finances:remembered_credentials';
export const LOGGED_OUT_FLAG_KEY = '@finances:demo_logged_out';

export const IS_DEMO_MODE = true;

export const DEMO_USER_PROFILE = Object.freeze({
  id: 'demo-user-1',
  name: 'Usuário Demonstração',
  email: 'demo@example.com',
  isDemo: true,
});

const SENSITIVE_KEYS = ['password', 'pass', 'senha', 'token'];

export const safeGetItem = (key) => {
  try {
    return { value: localStorage.getItem(key), error: false };
  } catch {
    return { value: null, error: true };
  }
};

export const safeSetItem = (key, value) => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

export const safeRemoveItem = (key) => {
  try {
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
};

/**
 * Reconstrói o registro de usuário usando allowlist estrita.
 * Propriedades desconhecidas ou sensíveis (password, token, etc.) são descartadas.
 */
export const sanitizeUserRecord = (record) => {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return null;
  const id = typeof record.id === 'string' && record.id.trim() ? record.id.trim() : null;
  const email =
    typeof record.email === 'string' && record.email.trim()
      ? record.email.trim().toLowerCase()
      : null;
  if (!id || !email) return null;
  const name =
    typeof record.name === 'string' && record.name.trim()
      ? record.name.trim()
      : 'Usuário Demonstração';
  return { id, name, email, isDemo: true };
};

export const sanitizeSessionUser = (record) => {
  const clean = sanitizeUserRecord(record);
  if (!clean) return null;
  return { id: clean.id, name: clean.name, email: clean.email };
};

const hasExtraOrSensitiveKeys = (record, allowedKeys) => {
  if (!record || typeof record !== 'object' || Array.isArray(record)) return true;
  return Object.keys(record).some(
    (k) => SENSITIVE_KEYS.includes(k) || !allowedKeys.includes(k)
  );
};

/**
 * Normaliza a lista de perfis demonstrativos:
 * - aplica allowlist estrita
 * - deduplica por e-mail e por ID
 * - garante disponibilidade permanente de demo@example.com
 */
export const normalizeUsersList = (rawList) => {
  const seenEmails = new Set([DEMO_USER_PROFILE.email]);
  const seenIds = new Set([DEMO_USER_PROFILE.id]);
  const others = [];

  if (Array.isArray(rawList)) {
    for (const item of rawList) {
      const clean = sanitizeUserRecord(item);
      if (!clean) continue;
      if (clean.email === DEMO_USER_PROFILE.email) continue;
      if (seenEmails.has(clean.email)) continue;

      let resolvedId = clean.id;
      if (seenIds.has(resolvedId)) {
        resolvedId = `${clean.id}-${others.length + 1}`;
      }
      seenEmails.add(clean.email);
      seenIds.add(resolvedId);
      others.push({ ...clean, id: resolvedId });
    }
  }

  return [{ ...DEMO_USER_PROFILE }, ...others];
};

/**
 * Migra registros legados de autenticação usando allowlist explícita.
 * Idempotente, nunca usa localStorage.clear() e preserva dados financeiros e temas.
 */
export const migrateLegacyAuthStorage = () => {
  let storageError = false;

  // 1. Migrar lista de usuários registrados
  const usersRes = safeGetItem(USERS_STORAGE_KEY);
  if (usersRes.error) storageError = true;
  if (usersRes.value !== null) {
    try {
      const parsed = JSON.parse(usersRes.value);
      const normalized = normalizeUsersList(parsed);
      const needsRewrite =
        !Array.isArray(parsed) ||
        parsed.length !== normalized.length ||
        parsed.some((item) => hasExtraOrSensitiveKeys(item, ['id', 'name', 'email', 'isDemo']));
      if (needsRewrite) {
        if (!safeSetItem(USERS_STORAGE_KEY, JSON.stringify(normalized))) {
          storageError = true;
        }
      }
    } catch {
      if (!safeSetItem(USERS_STORAGE_KEY, JSON.stringify([{ ...DEMO_USER_PROFILE }]))) {
        storageError = true;
      }
    }
  }

  // 2. Migrar sessão atual
  const sessionRes = safeGetItem(SESSION_STORAGE_KEY);
  if (sessionRes.error) storageError = true;
  if (sessionRes.value !== null) {
    try {
      const parsed = JSON.parse(sessionRes.value);
      const clean = sanitizeSessionUser(parsed);
      if (!clean) {
        if (!safeRemoveItem(SESSION_STORAGE_KEY)) storageError = true;
      } else if (hasExtraOrSensitiveKeys(parsed, ['id', 'name', 'email'])) {
        if (!safeSetItem(SESSION_STORAGE_KEY, JSON.stringify(clean))) storageError = true;
      }
    } catch {
      if (!safeRemoveItem(SESSION_STORAGE_KEY)) storageError = true;
    }
  }

  // 3. Migrar credenciais lembradas (allowlist: email, remember)
  const remRes = safeGetItem(REMEMBERED_CREDS_KEY);
  if (remRes.error) storageError = true;
  if (remRes.value !== null) {
    try {
      const parsed = JSON.parse(remRes.value);
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        Array.isArray(parsed) ||
        typeof parsed.email !== 'string' ||
        !parsed.email.trim()
      ) {
        if (!safeRemoveItem(REMEMBERED_CREDS_KEY)) storageError = true;
      } else if (hasExtraOrSensitiveKeys(parsed, ['email', 'remember'])) {
        const cleanRemembered = {
          email: parsed.email.trim().toLowerCase(),
          remember: Boolean(parsed.remember),
        };
        if (!safeSetItem(REMEMBERED_CREDS_KEY, JSON.stringify(cleanRemembered))) {
          storageError = true;
        }
      }
    } catch {
      if (!safeRemoveItem(REMEMBERED_CREDS_KEY)) storageError = true;
    }
  }

  return { storageError };
};
