import type { Registration } from '../models/ShoppingModel';

export type RegistrationErrors = Partial<Record<keyof Registration, string>>;

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function validateRegistration(fields: Registration): RegistrationErrors {
  const errors: RegistrationErrors = {};
  const name = fields.name.trim();
  const email = normalizeEmail(fields.email);

  if (name.length < 2 || name.length > 100) errors.name = 'Informe um nome com 2 a 100 caracteres.';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Informe um e-mail válido.';
  if (fields.password.length < 8 || fields.password.length > 128) errors.password = 'Use uma senha com 8 a 128 caracteres.';
  if (!fields.confirmPassword || fields.confirmPassword !== fields.password) errors.confirmPassword = 'As senhas precisam coincidir.';

  return errors;
}

