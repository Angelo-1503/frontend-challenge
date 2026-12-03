export interface CollectorProfile {
  id: string;
  /** Nome de exibição. */
  name: string;
  email: string;
  username: string;
  /** Nome ENS sem o sufixo ".eth"; vazio quando não informado. */
  ensName: string;
  walletNickname: string;
  avatar: string | null;
}

export type ProfileUpdate = Omit<CollectorProfile, 'id'>;
export interface PasswordUpdate {
  currentPassword: string;
  password: string;
  confirmPassword: string;
}

export type ProfileErrors = Partial<Record<keyof ProfileUpdate, string>>;
export type PasswordErrors = Partial<Record<keyof PasswordUpdate, string>>;

