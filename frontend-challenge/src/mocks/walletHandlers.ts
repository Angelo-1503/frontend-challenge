import { delay, http, HttpResponse } from 'msw';
import { isNetwork, isWalletProvider, isWalletSlot, validateWallet } from '../models/WalletModel';
import { session } from './collectorAccounts';
import { error } from './shoppingHandlers';
import { clearWalletConnection, removeWallet, setWalletConnection, storeWallet, walletsFor } from './walletStore';

export const walletHandlers = [
  http.get('/api/wallets', () => {
    const current = session();
    return current ? HttpResponse.json(walletsFor(current.id)) : error('Entre para acessar suas carteiras.', 401);
  }),
  http.put('/api/wallets/:slot', async ({ request, params }) => {
    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    const current = session();
    if (!current) return error('Sessão expirada. Entre novamente.', 401);
    if (!isWalletSlot(params.slot)) return error('Carteira não encontrada.', 404);

    const label = typeof body?.label === 'string' ? body.label : '';
    const address = typeof body?.address === 'string' ? body.address : '';
    const network = body?.network;
    const provider = body?.provider;
    const alias = typeof body?.alias === 'string' ? body.alias : '';
    const fields = validateWallet({ label, address, network, provider, alias });
    if (Object.keys(fields).length || !isNetwork(network) || !isWalletProvider(provider)) {
      return HttpResponse.json({ message: 'Revise os dados da carteira.', fields }, { status: 422 });
    }

    const saved = storeWallet(current.id, params.slot, { label, address, network, provider, alias });
    if (!saved) {
      const message = 'Este endereço já está cadastrado para a mesma rede.';
      return HttpResponse.json({ message, fields: { address: message } }, { status: 409 });
    }
    return HttpResponse.json(saved);
  }),
  http.delete('/api/wallets/:slot', ({ params }) => {
    const current = session();
    if (!current) return error('Sessão expirada. Entre novamente.', 401);
    if (params.slot !== 'reserve') return error('Só a carteira secundária pode ser removida.', 403);
    if (!walletsFor(current.id).some(wallet => wallet.id === 'reserve')) return error('Carteira não encontrada.', 404);
    // A conexão simulada é desfeita: o pagamento precisa conectar de novo a carteira escolhida.
    clearWalletConnection(current.id);
    return HttpResponse.json(removeWallet(current.id, 'reserve'));
  }),
  http.post('/api/wallets/connect', async ({ request }) => {
    const payload = await request.json().catch(() => null) as { walletId?: unknown; network?: unknown } | null;
    await delay(150);
    const current = session();
    if (!current) return error('Sessão expirada. Entre novamente.', 401);
    const wallet = walletsFor(current.id).find(wallet => wallet.id === payload?.walletId);
    if (!wallet || !isNetwork(payload?.network)) return error('Selecione a carteira e a rede.', 422);
    if (new URL(request.url).searchParams.get('scenario') === 'connection-refused') {
      return error('A carteira recusou a conexão.', 409);
    }
    setWalletConnection(current.id, wallet, payload.network);
    return new HttpResponse(null, { status: 204 });
  }),
  http.post('/api/wallets/disconnect', () => {
    const current = session();
    if (!current) return error('Sessão expirada. Entre novamente.', 401);
    clearWalletConnection(current.id);
    return new HttpResponse(null, { status: 204 });
  }),
];

