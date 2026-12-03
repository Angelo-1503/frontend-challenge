import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Eye, EyeOff, ImageIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { changePassword, saveProfile } from '../../adapters/profileApi';
import type { CollectorProfile, PasswordErrors, PasswordUpdate, ProfileErrors, ProfileUpdate } from '../../models/ProfileModel';
import type { CollectorSession } from '../../models/ShoppingModel';
import { replaceSession } from '../../state/session';
import { avatarMaxBytes, avatarTypes, validatePassword, validateProfile } from '../../utils/profileValidation';
import { FormField } from '../../components/FormField';
import { fieldClass } from '../../components/FormField/fieldStyles';
import { focusField, profileFailure } from './formSupport';

type FieldName = keyof ProfileUpdate | keyof PasswordUpdate;
type Errors = Partial<Record<FieldName, string>>;

const emptyPassword: PasswordUpdate = { currentPassword: '', password: '', confirmPassword: '' };
const passwordFields = [
  { name: 'currentPassword', label: 'Senha atual', toggle: 'senha atual', autoComplete: 'current-password' },
  { name: 'password', label: 'Nova senha', toggle: 'nova senha', autoComplete: 'new-password' },
  // Nome curto no botão para não colidir com o rótulo "Confirmar nova senha".
  { name: 'confirmPassword', label: 'Confirmar nova senha', toggle: 'confirmação', autoComplete: 'new-password' },
] as const;

function readAvatar(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => typeof reader.result === 'string' ? resolve(reader.result) : reject());
    reader.addEventListener('error', () => reject(reader.error));
    reader.readAsDataURL(file);
  });
}

export function ProfileForm({ profile, session }: { profile: CollectorProfile; session: CollectorSession }) {
  const client = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<ProfileUpdate>({
    name: profile.name, email: profile.email, username: profile.username,
    ensName: profile.ensName, walletNickname: profile.walletNickname, avatar: profile.avatar,
  });
  const [password, setPassword] = useState(emptyPassword);
  const [visible, setVisible] = useState<Record<keyof PasswordUpdate, boolean>>({ currentPassword: false, password: false, confirmPassword: false });
  const [reading, setReading] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState('');

  function failure(error: unknown, fallback: string) {
    const response = profileFailure<ProfileErrors & PasswordErrors>(error);
    if (response?.status === 401) replaceSession(client, null);
    else if (response?.data.fields) {
      setErrors(previous => ({ ...previous, ...response.data.fields }));
      focusField(formRef.current, response.data.fields);
    } else setMessage(response?.data.message ?? fallback);
  }

  const save = useMutation({
    mutationFn: saveProfile,
    onSuccess: updated => {
      const current = client.getQueryData<CollectorSession | null>(['session']);
      if (current?.id !== session.id || current.expiresAt !== session.expiresAt) return;
      client.setQueryData(['profile', session.id], updated);
      client.setQueryData(['session'], { ...current, name: updated.name, email: updated.email });
      setValues(previous => ({ ...previous, ...updated }));
    },
    onError: error => failure(error, 'Não foi possível salvar seus dados.'),
  });

  const change = useMutation({
    mutationFn: changePassword,
    gcTime: 0,
    onSuccess: () => setPassword(emptyPassword),
    onError: error => failure(error, 'Não foi possível atualizar a senha.'),
  });

  const busy = save.isPending || change.isPending;

  function edit<K extends keyof ProfileUpdate>(field: K, value: ProfileUpdate[K]) {
    save.reset();
    setValues(previous => ({ ...previous, [field]: value }));
    if (errors[field]) setErrors(previous => ({ ...previous, [field]: undefined }));
  }

  function editPassword(field: keyof PasswordUpdate, value: string) {
    change.reset();
    setPassword(previous => ({ ...previous, [field]: value }));
    if (errors[field]) setErrors(previous => ({ ...previous, [field]: undefined }));
  }

  async function chooseAvatar(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    save.reset();
    setErrors(previous => ({ ...previous, avatar: undefined }));
    if (file.size > avatarMaxBytes || !avatarTypes.includes(file.type)) {
      setErrors(previous => ({ ...previous, avatar: 'Escolha uma imagem PNG, JPEG ou WebP de até 512 KB.' }));
      return;
    }
    setReading(true);
    try {
      const preview = await readAvatar(file);
      const invalid = validateProfile({ ...values, avatar: preview }).avatar;
      if (invalid) setErrors(previous => ({ ...previous, avatar: invalid }));
      else edit('avatar', preview);
    } catch {
      setErrors(previous => ({ ...previous, avatar: 'Não foi possível ler a imagem.' }));
    } finally {
      setReading(false);
    }
  }

  /** Um único "Salvar", como no Figma: salva os dados e, se algum campo de senha foi preenchido, troca a senha. */
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || reading || errors.avatar) return;
    setMessage('');
    save.reset();
    change.reset();
    const changingPassword = Object.values(password).some(Boolean);
    const found: Errors = { ...validateProfile(values), ...(changingPassword ? validatePassword(password) : {}) };
    setErrors(found);
    if (Object.keys(found).length) {
      focusField(formRef.current, found as Record<string, string>);
      return;
    }
    save.mutate(values);
    if (changingPassword) change.mutate(password);
  }

  const described = (field: FieldName, hint?: string) => (errors[field] ? 'profile-' + field + '-error' : hint);
  const invalid = (field: FieldName) => (errors[field] ? true : undefined);

  return (
    <form ref={formRef} onSubmit={submit} noValidate aria-labelledby='profile-title' className='grid min-w-0 content-start gap-8'>
      <h1 id='profile-title' className='text-base leading-4 font-bold text-foreground'>Perfil do colecionador</h1>

      <div className='grid gap-x-7 gap-y-6 sm:grid-cols-2'>
        <FormField id='profile-name' label='Nome de exibição' required error={errors.name}>
          <input id='profile-name' name='name' value={values.name} autoComplete='name' maxLength={100} required
            className={fieldClass} readOnly={busy} aria-invalid={invalid('name')} aria-describedby={described('name')}
            onChange={event => edit('name', event.target.value)} />
        </FormField>
        <FormField id='profile-username' label='Nome de usuário' required error={errors.username}>
          <input id='profile-username' name='username' value={values.username} autoComplete='username' maxLength={30} required
            spellCheck={false} className={fieldClass} readOnly={busy} aria-invalid={invalid('username')} aria-describedby={described('username')}
            onChange={event => edit('username', event.target.value)} />
        </FormField>
        <FormField id='profile-email' label='E-mail' required error={errors.email}>
          <input id='profile-email' name='email' type='email' value={values.email} autoComplete='email' maxLength={254} required
            className={fieldClass} readOnly={busy} aria-invalid={invalid('email')} aria-describedby={described('email')}
            onChange={event => edit('email', event.target.value)} />
        </FormField>
        <FormField id='profile-ensName' label='Nome ENS' error={errors.ensName}>
          <div className='flex gap-2.5'>
            <span aria-hidden className='grid h-10 w-19.5 shrink-0 place-items-center rounded-[3px] border border-border text-[.9375rem] text-foreground'>.eth</span>
            <input id='profile-ensName' name='ensName' value={values.ensName} maxLength={63} placeholder='Opcional' spellCheck={false}
              autoComplete='off' className={fieldClass + ' lowercase placeholder:normal-case'} readOnly={busy}
              aria-invalid={invalid('ensName')} aria-describedby={described('ensName', 'profile-ens-hint')}
              onChange={event => edit('ensName', event.target.value)} />
          </div>
          <span id='profile-ens-hint' className='sr-only'>Informe o nome sem o sufixo .eth.</span>
        </FormField>
        <FormField id='profile-walletNickname' label='Apelido da carteira' required error={errors.walletNickname}>
          <input id='profile-walletNickname' name='walletNickname' value={values.walletNickname} maxLength={40} required
            className={fieldClass} readOnly={busy} aria-invalid={invalid('walletNickname')} aria-describedby={described('walletNickname')}
            onChange={event => edit('walletNickname', event.target.value)} />
        </FormField>

        <div className='grid content-start gap-2.5'>
          <span id='profile-avatar-title' className='text-[.9375rem] leading-4 text-foreground'>Avatar</span>
          <div className='flex flex-wrap items-center gap-6' role='group' aria-labelledby='profile-avatar-title'>
            <div className='grid size-12.5 shrink-0 place-items-center overflow-hidden rounded-full border border-border bg-surface-raised text-foreground'>
              {values.avatar
                ? <img src={values.avatar} alt='Avatar do colecionador' className='size-full object-cover' />
                : <ImageIcon size={22} aria-hidden />}
            </div>
            <div className='flex items-center gap-5'>
              <label
                className={
                  'grid h-10 w-24.5 cursor-pointer place-items-center rounded-[3px] bg-primary text-sm font-bold text-ink hover:bg-primary-light ' +
                  'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring' +
                  (reading || busy ? ' pointer-events-none opacity-50' : '')
                }
              >
                Alterar<span className='sr-only'> avatar</span>
                <input
                  name='avatar' type='file' accept={avatarTypes.join(',')} className='sr-only'
                  onChange={event => void chooseAvatar(event)} disabled={reading || busy}
                  aria-invalid={invalid('avatar')} aria-describedby={described('avatar', 'profile-avatar-hint')}
                />
              </label>
              {(values.avatar || errors.avatar) && (
                <button
                  type='button'
                  disabled={reading || busy}
                  className='min-h-10 text-sm text-foreground hover:text-text-accent disabled:opacity-50'
                  onClick={() => {
                    save.reset();
                    if (!errors.avatar) edit('avatar', null);
                    setErrors(previous => ({ ...previous, avatar: undefined }));
                  }}
                >
                  {errors.avatar ? 'Descartar' : 'Remover'}<span className='sr-only'>{errors.avatar ? ' imagem inválida' : ' avatar'}</span>
                </button>
              )}
            </div>
          </div>
          <p id='profile-avatar-hint' className='text-xs text-text-secondary'>PNG, JPEG ou WebP até 512 KB.</p>
          {errors.avatar && <p id='profile-avatar-error' role='alert' className='text-xs text-text-coral'>{errors.avatar}</p>}
        </div>
      </div>

      <section aria-labelledby='password-title' className='grid gap-6 sm:max-w-[calc(50%-0.875rem)]'>
        <h2 id='password-title' className='text-base leading-4 font-medium text-foreground'>Alterar senha</h2>
        {passwordFields.map(field => {
          const id = 'profile-' + field.name;
          return (
            <div key={field.name} className='grid gap-3'>
              <label htmlFor={id} className='text-[.9375rem] leading-4 text-foreground'>{field.label}</label>
              <div className='relative'>
                <input
                  id={id} name={field.name} type={visible[field.name] ? 'text' : 'password'} autoComplete={field.autoComplete}
                  maxLength={128} value={password[field.name]} readOnly={busy} className={fieldClass + ' pr-12'}
                  aria-invalid={invalid(field.name)} aria-describedby={described(field.name)}
                  onChange={event => editPassword(field.name, event.target.value)}
                />
                <button
                  type='button'
                  aria-label={(visible[field.name] ? 'Ocultar ' : 'Mostrar ') + field.toggle}
                  aria-pressed={visible[field.name]}
                  onClick={() => setVisible(previous => ({ ...previous, [field.name]: !previous[field.name] }))}
                  className='absolute inset-y-0 right-1 my-auto grid size-9 place-items-center rounded-md text-secondary hover:text-foreground'
                >
                  {visible[field.name] ? <Eye size={20} aria-hidden /> : <EyeOff size={20} aria-hidden />}
                </button>
              </div>
              {errors[field.name] && <p id={id + '-error'} role='alert' className='text-xs text-text-coral'>{errors[field.name]}</p>}
            </div>
          );
        })}
        <p className='-mt-3 text-xs text-text-secondary'>Deixe em branco para manter a senha atual.</p>
      </section>

      <div className='grid gap-3'>
        <button
          type='submit'
          disabled={busy || reading || Boolean(errors.avatar)}
          className='h-10 w-full rounded-[3px] bg-primary text-sm font-bold text-ink hover:bg-primary-light disabled:opacity-50 sm:w-32.75'
        >
          {busy ? 'Salvando…' : 'Salvar'}
        </button>
        <div role='status' className='grid gap-1 text-sm text-text-accent'>
          {save.isSuccess && <p>Dados atualizados.</p>}
          {change.isSuccess && <p>Senha atualizada.</p>}
        </div>
        {message && <p role='alert' className='text-sm text-text-coral'>{message}</p>}
      </div>
    </form>
  );
}
