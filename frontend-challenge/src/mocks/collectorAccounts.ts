import type { CollectorSession, Registration } from '../models/ShoppingModel';
import type { CollectorProfile, ProfileUpdate } from '../models/ProfileModel';
import { suggestedUsername } from '../utils/checkoutValidation';
import { normalizeEmail } from '../utils/registration';

interface Account {
  id: string;
  name: string;
  email: string;
  passwordDigest: string;
  salt?: string;
  avatar?: string | null;
  username?: string;
  ensName?: string;
  walletNickname?: string;
}

const demoDigest = '93bd8263ed0d0d4c9ade37d82146503abf669e0e9e67bddd1c47245d63536f06';
const fixtures: Account[] = [
  { id: 'ana', name: 'Ana', email: 'ana@kurio.example', passwordDigest: demoDigest },
  { id: 'rui', name: 'Rui', email: 'rui@kurio.example', passwordDigest: demoDigest },
];
const accountsKey = 'kurio:accounts';
const sessionKey = 'kurio:session';
const duration = 60 * 60 * 1000;

function storedAccounts(): Account[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(accountsKey) ?? '[]');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function accounts() {
  const stored = storedAccounts();
  return [...fixtures.filter(fixture => !stored.some(account => account.id === fixture.id)), ...stored];
}

function saveAccount(account: Account) {
  const stored = storedAccounts().filter(existing => existing.id !== account.id);
  localStorage.setItem(accountsKey, JSON.stringify([...stored, account]));
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

async function digest(password: string, salt?: string) {
  const encoder = new TextEncoder();
  const value = encoder.encode(password);
  if (!salt) return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', value)));

  const key = await crypto.subtle.importKey('raw', value, 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2', salt: encoder.encode(salt), iterations: 100_000, hash: 'SHA-256',
  }, key, 256);
  return hex(new Uint8Array(bits));
}

function publicSession({ id, name, email }: Account, expiresAt: number): CollectorSession {
  return { id, name, email, expiresAt };
}

export function startSession(account: Account) {
  const expiresAt = Date.now() + duration;
  localStorage.setItem(sessionKey, JSON.stringify({ id: account.id, expiresAt }));
  return publicSession(account, expiresAt);
}

export function session(): CollectorSession | null {
  const stored = localStorage.getItem(sessionKey);
  if (!stored) return null;
  const legacy = accounts().find(user => user.id === stored);
  if (legacy) return startSession(legacy);

  try {
    const { id, expiresAt } = JSON.parse(stored) as Partial<CollectorSession>;
    const account = accounts().find(user => user.id === id);
    return account && typeof expiresAt === 'number' && expiresAt > Date.now()
      ? publicSession(account, expiresAt)
      : null;
  } catch {
    return null;
  }
}

export function endSession() {
  const current = session();
  if (current) sessionStorage.removeItem('kurio:wallet-connection:' + current.id);
  localStorage.removeItem(sessionKey);
}

export async function authenticate(email: string, password: string) {
  const account = accounts().find(user => user.email === normalizeEmail(email));
  return account && await digest(password, account.salt) === account.passwordDigest ? account : null;
}

export async function registerAccount(input: Registration) {
  const email = normalizeEmail(input.email);
  if (accounts().some(account => account.email === email)) return null;
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  const passwordDigest = await digest(input.password, salt);
  if (accounts().some(account => account.email === email)) return null;

  const account = { id: crypto.randomUUID(), name: input.name.trim(), email, salt, passwordDigest };
  saveAccount(account);
  return account;
}

/** Contas antigas ganham nome de usuário e apelido padrão, para o perfil abrir válido. */
function usernameOf(account: Account) {
  return account.username ?? suggestedUsername(account.email);
}

export function collectorProfile(id: string): CollectorProfile | null {
  const account = accounts().find(user => user.id === id);
  if (!account) return null;
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    username: usernameOf(account),
    ensName: account.ensName ?? '',
    walletNickname: account.walletNickname ?? 'Coleção de ' + account.name.split(' ')[0],
    avatar: account.avatar ?? null,
  };
}

export function updateCollectorProfile(id: string, input: ProfileUpdate): CollectorProfile | 'email' | 'username' | null {
  const stored = accounts();
  const account = stored.find(user => user.id === id);
  if (!account) return null;
  const email = normalizeEmail(input.email);
  const username = input.username.trim().toLowerCase();
  const others = stored.filter(user => user.id !== id);
  if (others.some(user => user.email === email)) return 'email';
  if (others.some(user => usernameOf(user).toLowerCase() === username)) return 'username';

  saveAccount({
    ...account,
    name: input.name.trim(),
    email,
    username,
    ensName: input.ensName.trim().toLowerCase(),
    walletNickname: input.walletNickname.trim(),
    avatar: input.avatar,
  });
  return collectorProfile(id);
}

export async function updateCollectorPassword(current: CollectorSession, currentPassword: string, password: string) {
  const initial = accounts().find(user => user.id === current.id);
  if (!initial || await digest(currentPassword, initial.salt) !== initial.passwordDigest) return 'invalid';
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  const passwordDigest = await digest(password, salt);
  const active = session();
  if (active?.id !== current.id || active.expiresAt !== current.expiresAt) return 'expired';

  const latest = accounts().find(user => user.id === current.id);
  if (!latest || latest.passwordDigest !== initial.passwordDigest) return 'invalid';
  saveAccount({ ...latest, passwordDigest, salt });
  return 'saved';
}

