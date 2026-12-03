import { http, HttpResponse } from 'msw';
import { validatePassword, validateProfile } from '../utils/profileValidation';
import { collectorProfile, session, updateCollectorPassword, updateCollectorProfile } from './collectorAccounts';
import { error } from './shoppingHandlers';

function stringField(value: unknown) {
  return typeof value === 'string' ? value : '';
}

function fieldError(message: string, fields: Record<string, string>, status = 422) {
  return HttpResponse.json({ message, fields }, { status });
}

export const profileHandlers = [
  http.get('/api/profile', () => {
    const current = session();
    return current ? HttpResponse.json(collectorProfile(current.id)) : error('Sessão expirada. Entre novamente.', 401);
  }),
  http.patch('/api/profile', async ({ request }) => {
    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    const current = session();
    if (!current) return error('Sessão expirada. Entre novamente.', 401);

    const input = {
      name: stringField(body?.name),
      email: stringField(body?.email),
      username: stringField(body?.username),
      ensName: stringField(body?.ensName),
      walletNickname: stringField(body?.walletNickname),
      avatar: body?.avatar === null ? null : stringField(body?.avatar),
    };
    const fields = validateProfile(input);
    if (Object.keys(fields).length) return fieldError('Revise seus dados.', fields);

    const profile = updateCollectorProfile(current.id, input);
    if (profile === 'email') {
      const message = 'Já existe uma conta com este e-mail.';
      return fieldError(message, { email: message }, 409);
    }
    if (profile === 'username') {
      const message = 'Este nome de usuário já está em uso.';
      return fieldError(message, { username: message }, 409);
    }
    if (!profile) return error('Conta não encontrada.', 404);
    return HttpResponse.json(profile);
  }),
  http.patch('/api/profile/password', async ({ request }) => {
    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    const current = session();
    if (!current) return error('Sessão expirada. Entre novamente.', 401);

    const input = {
      currentPassword: stringField(body?.currentPassword),
      password: stringField(body?.password),
      confirmPassword: stringField(body?.confirmPassword),
    };
    const fields = validatePassword(input);
    if (Object.keys(fields).length) return fieldError('Revise os campos da senha.', fields);

    const result = await updateCollectorPassword(current, input.currentPassword, input.password);
    if (result === 'expired') return error('Sessão expirada. Entre novamente.', 401);
    if (result === 'invalid') {
      const message = 'A senha atual está incorreta.';
      return fieldError(message, { currentPassword: message });
    }
    return new HttpResponse(null, { status: 204 });
  }),
];

