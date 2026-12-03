import { walletProviders } from '../models/CheckoutModel';
import type { CheckoutInput, CollectorDetails } from '../models/CheckoutModel';
import { isNetwork, isWalletAddress } from '../models/WalletModel';

export type CheckoutField = 'name' | 'email' | 'walletId' | 'network' | 'provider' | keyof CollectorDetails;
export type CheckoutErrors = Partial<Record<CheckoutField, string>>;
export type CheckoutDetails = Omit<CheckoutInput, 'quote'>;

/** Nome de usuário sugerido a partir do e-mail, para o formulário já abrir válido. */
export function suggestedUsername(email: string) {
  const local = email.split('@')[0]?.toLowerCase().replace(/[^a-z0-9._]/g, '') ?? '';
  return local.length >= 3 ? local.slice(0, 30) : (local + '_kurio').slice(0, 30);
}

/**
 * Validação compartilhada pelo formulário de pagamento e pelo mock de `/orders`.
 * Código de indicação e Nome ENS têm asterisco no Figma, mas são opcionais aqui: só são validados quando preenchidos.
 */
export function validateCheckout(input: CheckoutDetails): CheckoutErrors {
  const errors: CheckoutErrors = {};
  const { collector } = input;
  const name = input.name.trim();
  const email = input.email.trim();

  if (name.length < 2 || name.length > 100) errors.name = 'Informe um nome de exibição com 2 a 100 caracteres.';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Informe um e-mail válido.';
  if (!input.walletId) errors.walletId = 'Selecione uma carteira cadastrada.';
  if (!isNetwork(input.network)) errors.network = 'Selecione uma rede válida.';
  if (!walletProviders.some(provider => provider === input.provider)) errors.provider = 'Selecione o aplicativo da carteira.';

  if (!/^[a-z0-9._]{3,30}$/i.test(collector.username.trim())) {
    errors.username = 'Use de 3 a 30 letras, números, ponto ou sublinhado.';
  }
  const profileName = collector.profileName.trim();
  if (profileName.length < 2 || profileName.length > 60) errors.profileName = 'Informe um nome de perfil com 2 a 60 caracteres.';

  const secondary = collector.secondaryWallet.trim();
  if (secondary && !isWalletAddress(secondary)) {
    errors.secondaryWallet = 'Informe um endereço 0x com 40 dígitos hexadecimais ou um nome .eth.';
  }
  const referral = collector.referralCode.trim();
  if (referral && !/^[a-z0-9]{4,12}$/i.test(referral)) errors.referralCode = 'Use de 4 a 12 letras ou números.';
  const ens = collector.ensName.trim();
  if (ens && !/^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])$/i.test(ens)) {
    errors.ensName = 'Use de 3 a 63 letras, números ou hífen, sem o ".eth".';
  }
  if (collector.note.length > 280) errors.note = 'Use no máximo 280 caracteres.';

  return errors;
}
