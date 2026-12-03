import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getRouteApi, Link } from '@tanstack/react-router';
import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { failedResponse } from '../../adapters/http';
import { registerCollector } from '../../adapters/shoppingApi';
import { AuthModal, authInputClass, authSubmitClass } from '../../components/AuthModal';
import { PasswordInput } from '../../components/PasswordInput';
import { Button } from '../../components/ui/Button';
import type { Registration, ShoppingError } from '../../models/ShoppingModel';
import { replaceSession } from '../../state/session';
import { validateRegistration } from '../../utils/registration';
import type { RegistrationErrors } from '../../utils/registration';

const route = getRouteApi('/site/catalog/register');

/**
 * O Figma usa "Nome de usuário", mas o valor alimenta o nome do colecionador no perfil e no checkout,
 * então o campo é apresentado como "Nome completo" (desvio registrado no ARCHITECTURE.md).
 */
const fields = [
  { name: 'name', label: 'Nome completo', type: 'text', autoComplete: 'name', maxLength: 100 },
  { name: 'email', label: 'E-mail da conta', placeholder: 'Digite seu e-mail', type: 'email', autoComplete: 'username', maxLength: 254 },
  { name: 'password', label: 'Senha', toggle: 'senha', autoComplete: 'new-password', maxLength: 128 },
  { name: 'confirmPassword', label: 'Confirmar senha', toggle: 'confirmação', autoComplete: 'new-password', maxLength: 128 },
] as const;

export function Register() {
  const { returnTo } = route.useSearch();
  const navigate = route.useNavigate();
  const client = useQueryClient();
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<RegistrationErrors>({});
  const [requestError, setRequestError] = useState('');

  function showFieldErrors(next: RegistrationErrors) {
    setErrors(next);
    const first = fields.find(field => next[field.name]);
    const input = first && formRef.current?.elements.namedItem(first.name);
    if (input instanceof HTMLInputElement) input.focus();
  }

  const registration = useMutation({
    mutationFn: registerCollector,
    gcTime: 0,
    onSuccess: session => {
      replaceSession(client, session);
      return navigate({ href: returnTo ?? '/', replace: true });
    },
    onError: error => {
      const response = failedResponse<ShoppingError['fields']>(error)?.data;
      if (response?.fields) showFieldErrors(response.fields);
      else setRequestError(response?.message ?? 'Não foi possível criar a conta. Tente novamente.');
    },
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (registration.isPending) return;
    const form = new FormData(event.currentTarget);
    const input: Registration = {
      name: String(form.get('name')),
      email: String(form.get('email')),
      password: String(form.get('password')),
      confirmPassword: String(form.get('confirmPassword')),
    };
    setRequestError('');
    const next = validateRegistration(input);
    showFieldErrors(next);
    if (!Object.keys(next).length) registration.mutate(input);
  }

  return (
    <AuthModal
      mode='register'
      title='Criar conta na Kurio'
      mobileTitle='Criar perfil de colecionador'
      description='Crie seu perfil de colecionador e conecte uma carteira quando quiser.'
      returnTo={returnTo}
      footer={<>Já tem uma conta? <Link to='/login' search={{ returnTo }} className='text-text-accent underline-offset-4 hover:underline'>Entre</Link></>}
    >
      <form ref={formRef} className='grid gap-3' onSubmit={submit} noValidate>
        {fields.map(field => {
          const id = 'register-' + field.name;
          const error = errors[field.name];
          const hintId = field.name === 'password' ? 'register-password-hint' : undefined;
          const input = {
            id,
            name: field.name,
            autoComplete: field.autoComplete,
            maxLength: field.maxLength,
            placeholder: 'placeholder' in field ? field.placeholder : field.label,
            required: true,
            readOnly: registration.isPending,
            className: authInputClass,
            'aria-invalid': error ? true : undefined,
            'aria-describedby': error ? id + '-error' : hintId,
            onChange: () => {
              if (error) setErrors(previous => ({ ...previous, [field.name]: undefined }));
            },
          };
          return (
            <div className='grid gap-1.5' key={field.name}>
              <label htmlFor={id} className='sr-only'>{field.label}</label>
              {'toggle' in field
                ? <PasswordInput {...input} toggleLabel={field.toggle} />
                : <input {...input} type={field.type} />}
              {error
                ? <p id={id + '-error'} role='alert' className='text-xs text-text-coral'>{error}</p>
                : hintId && <p id={hintId} className='sr-only'>Mínimo de 8 caracteres.</p>}
            </div>
          );
        })}
        {requestError && <p role='alert' className='text-sm text-text-coral'>{requestError}</p>}
        <Button type='submit' disabled={registration.isPending} className={authSubmitClass + ' mt-7 sm:mt-3'}>
          {registration.isPending ? 'Criando conta…' : 'Criar conta'}
        </Button>
      </form>
    </AuthModal>
  );
}
