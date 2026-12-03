import type { CollectorProfile, PasswordUpdate, ProfileUpdate } from '../models/ProfileModel';
import { http } from './http';

export async function fetchProfile(signal: AbortSignal) {
  const { data } = await http.get<CollectorProfile>('/profile', { signal });
  return data;
}

export async function saveProfile(input: ProfileUpdate) {
  const { data } = await http.patch<CollectorProfile>('/profile', input);
  return data;
}

export async function changePassword(input: PasswordUpdate) {
  await http.patch('/profile/password', input);
}

