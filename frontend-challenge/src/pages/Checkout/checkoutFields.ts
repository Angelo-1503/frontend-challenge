import type { CheckoutField } from '../../utils/checkoutValidation';

/** Ordem de foco usada ao exibir erros (mesma ordem visual das colunas). */
export const fieldOrder: CheckoutField[] = [
  'name', 'network', 'walletId', 'email', 'username', 'profileName', 'secondaryWallet', 'referralCode', 'ensName', 'note',
];

export const fieldIds: Record<CheckoutField, string> = {
  name: 'checkout-name', network: 'checkout-network', walletId: 'checkout-wallet', email: 'checkout-email',
  provider: 'checkout-provider', username: 'checkout-username', profileName: 'checkout-profile-name',
  secondaryWallet: 'checkout-secondary-wallet', referralCode: 'checkout-referral', ensName: 'checkout-ens', note: 'checkout-note',
};
