import type { PasswordErrors, PasswordUpdate, ProfileErrors, ProfileUpdate } from '../models/ProfileModel';
import { normalizeEmail } from './registration';

export const avatarMaxBytes = 512 * 1024;
export const avatarTypes = ['image/png', 'image/jpeg', 'image/webp'];

export function validateProfile(input: ProfileUpdate): ProfileErrors {
  const errors: ProfileErrors = {};
  const name = input.name.trim();
  const email = normalizeEmail(input.email);
  if (name.length < 2 || name.length > 100) errors.name = 'Informe um nome com 2 a 100 caracteres.';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Informe um e-mail válido.';
  if (!/^[a-z0-9._]{3,30}$/i.test(input.username.trim())) errors.username = 'Use de 3 a 30 letras, números, ponto ou sublinhado.';
  // Nome ENS tem asterisco no Figma, mas é opcional (como no pagamento): só é validado quando preenchido.
  const ens = input.ensName.trim();
  if (ens && !/^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/i.test(ens)) errors.ensName = 'Use de 3 a 63 letras, números ou hífen, sem o ".eth".';
  const nickname = input.walletNickname.trim();
  if (nickname.length < 2 || nickname.length > 40) errors.walletNickname = 'Informe um apelido com 2 a 40 caracteres.';
  if (input.avatar !== null && !validAvatar(input.avatar)) errors.avatar = 'Escolha uma imagem PNG, JPEG ou WebP de até 512 KB.';
  return errors;
}

export function validatePassword(input: PasswordUpdate): PasswordErrors {
  const errors: PasswordErrors = {};
  if (!input.currentPassword || input.currentPassword.length > 128) errors.currentPassword = 'Informe a senha atual.';
  if (input.password.length < 8 || input.password.length > 128) errors.password = 'Use uma senha com 8 a 128 caracteres.';
  else if (input.password === input.currentPassword) errors.password = 'Escolha uma senha diferente da atual.';
  if (!input.confirmPassword || input.confirmPassword !== input.password) errors.confirmPassword = 'As senhas precisam coincidir.';
  return errors;
}

function validAvatar(value: string) {
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || match[2].length > Math.ceil(avatarMaxBytes / 3) * 4) return false;

  try {
    const bytes = atob(match[2]);
    if (bytes.length > avatarMaxBytes) return false;
    switch (match[1]) {
      case 'png': return bytes.startsWith('\x89PNG\r\n\x1a\n');
      case 'jpeg': return bytes.startsWith('\xff\xd8\xff');
      case 'webp': return bytes.startsWith('RIFF') && bytes.slice(8, 12) === 'WEBP';
      default: return false;
    }
  } catch {
    return false;
  }
}

