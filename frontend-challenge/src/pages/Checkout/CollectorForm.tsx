import { Link } from '@tanstack/react-router';
import type { LinkProps } from '@tanstack/react-router';
import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { networks } from '../../models/CheckoutModel';
import type { CollectorDetails, Network } from '../../models/CheckoutModel';
import type { Wallet } from '../../models/WalletModel';
import type { CheckoutErrors, CheckoutField } from '../../utils/checkoutValidation';
import { fieldIds } from './checkoutFields';

export const checkoutFieldClass =
  'h-10 w-full rounded-[3px] border border-border bg-transparent px-3 text-sm text-foreground placeholder:text-secondary ' +
  'focus:border-primary focus:outline-none focus-visible:outline-none aria-invalid:border-text-coral disabled:opacity-60';

function Field({ field, inputId, label, required = false, hiddenLabel = false, errors, children }: {
  field: CheckoutField;
  inputId?: string;
  label: string;
  required?: boolean;
  hiddenLabel?: boolean;
  errors: CheckoutErrors;
  children: ReactNode;
}) {
  const error = errors[field];
  return (
    <div className='grid content-start'>
      {hiddenLabel ? (
        <label htmlFor={inputId ?? fieldIds[field]} className='sr-only'>{label}</label>
      ) : (
        <div className='flex h-7.25 items-end pb-1.5'>
          <label htmlFor={inputId ?? fieldIds[field]} className='text-[.9375rem] leading-4 text-foreground'>{label}</label>
          {/* Fora do <label> para não entrar no nome acessível; o campo usa o atributo required. */}
          {required && <span aria-hidden className='ml-0.5 -translate-y-1 text-[1.375rem] leading-none text-text-coral'>*</span>}
        </div>
      )}
      {hiddenLabel && <span aria-hidden className='h-7.25 max-sm:hidden' />}
      {children}
      {error && <p id={fieldIds[field] + '-error'} role='alert' className='mt-1.5 text-xs text-text-coral'>{error}</p>}
    </div>
  );
}

function describedBy(field: CheckoutField, errors: CheckoutErrors) {
  return errors[field] ? fieldIds[field] + '-error' : undefined;
}

interface CollectorFormProps {
  name: string;
  email: string;
  network: Network;
  walletId: string;
  wallets: Wallet[];
  collector: CollectorDetails;
  errors: CheckoutErrors;
  disabled: boolean;
  manageWallets: LinkProps;
  onName: (value: string) => void;
  onEmail: (value: string) => void;
  onNetwork: (value: Network) => void;
  onWallet: (walletId: string) => void;
  onCollector: (patch: Partial<CollectorDetails>) => void;
}

export function CollectorForm(props: CollectorFormProps) {
  const { errors, collector, disabled } = props;
  const selected = props.wallets.find(wallet => wallet.id === props.walletId);
  const invalid = (field: CheckoutField) => (errors[field] ? true : undefined);

  return (
    <section aria-labelledby='collector-title' className='grid gap-3'>
      <h2 id='collector-title' className='text-[1.0625rem] leading-4 font-bold text-foreground'>Perfil do colecionador</h2>
      <div className='grid gap-6'>
        <div className='grid gap-x-6 gap-y-3 sm:grid-cols-2'>
          <div className='grid content-start gap-3'>
            <Field field='name' label='Nome de exibição' required errors={errors}>
              <input
                id={fieldIds.name} className={checkoutFieldClass} value={props.name} disabled={disabled}
                onChange={event => props.onName(event.target.value)} autoComplete='name' maxLength={100} required
                aria-invalid={invalid('name')} aria-describedby={describedBy('name', errors)}
              />
            </Field>
            <Field field='network' label='Rede' required errors={errors}>
              <div className='relative'>
                <select
                  id={fieldIds.network} className={checkoutFieldClass + ' appearance-none pr-9 [&>option]:bg-card'} value={props.network}
                  disabled={disabled} onChange={event => props.onNetwork(event.target.value as Network)} required
                  aria-invalid={invalid('network')} aria-describedby={describedBy('network', errors)}
                >
                  {networks.map(option => <option key={option}>{option}</option>)}
                </select>
                <ChevronDown size={18} aria-hidden className='pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-foreground' />
              </div>
            </Field>
            <Field field='walletId' inputId='checkout-wallet-address' label='Endereço da carteira' required errors={{}}>
              <input
                id='checkout-wallet-address' className={checkoutFieldClass + ' truncate'} readOnly
                value={selected?.address ?? ''} placeholder='Endereço 0x da carteira' aria-readonly
                aria-describedby='checkout-address-hint'
              />
              <span id='checkout-address-hint' className='sr-only'>Preenchido pela carteira cadastrada selecionada.</span>
            </Field>
            {/* No mobile a carteira é escolhida pelos cartões de "Carteira conectada". */}
            <div className='max-sm:hidden'>
              <Field field='walletId' label='Tipo de carteira' required errors={errors}>
                <div className='relative'>
                  <select
                    id={fieldIds.walletId} className={checkoutFieldClass + ' appearance-none pr-9 [&>option]:bg-card'}
                    value={props.walletId} disabled={disabled || !props.wallets.length} required
                    onChange={event => props.onWallet(event.target.value)}
                    aria-invalid={invalid('walletId')} aria-describedby={describedBy('walletId', errors)}
                  >
                    {!props.wallets.length && <option value=''>Selecione uma carteira</option>}
                    {props.wallets.map(wallet => <option key={wallet.id} value={wallet.id}>{wallet.label} · {wallet.network}</option>)}
                  </select>
                  <ChevronDown size={18} aria-hidden className='pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-foreground' />
                </div>
              </Field>
            </div>
            <Field field='email' label='E-mail' required errors={errors}>
              <input
                id={fieldIds.email} className={checkoutFieldClass} type='email' value={props.email} disabled={disabled}
                onChange={event => props.onEmail(event.target.value)} autoComplete='email' maxLength={254} required
                aria-invalid={invalid('email')} aria-describedby={describedBy('email', errors)}
              />
            </Field>
          </div>
          <div className='grid content-start gap-3'>
            <Field field='username' label='Nome de usuário' required errors={errors}>
              <input
                id={fieldIds.username} className={checkoutFieldClass} value={collector.username} disabled={disabled}
                onChange={event => props.onCollector({ username: event.target.value })} autoComplete='username' maxLength={30} required
                aria-invalid={invalid('username')} aria-describedby={describedBy('username', errors)}
              />
            </Field>
            <Field field='profileName' label='Nome do perfil' required errors={errors}>
              <input
                id={fieldIds.profileName} className={checkoutFieldClass} value={collector.profileName} disabled={disabled}
                onChange={event => props.onCollector({ profileName: event.target.value })} maxLength={60} required
                aria-invalid={invalid('profileName')} aria-describedby={describedBy('profileName', errors)}
              />
            </Field>
            <Field field='secondaryWallet' label='ENS ou carteira secundária (opcional)' hiddenLabel errors={errors}>
              <input
                id={fieldIds.secondaryWallet} className={checkoutFieldClass} value={collector.secondaryWallet} disabled={disabled}
                placeholder='ENS ou carteira secundária (opcional)' maxLength={255} spellCheck={false}
                onChange={event => props.onCollector({ secondaryWallet: event.target.value })}
                aria-invalid={invalid('secondaryWallet')} aria-describedby={describedBy('secondaryWallet', errors)}
              />
            </Field>
            <Field field='referralCode' label='Código de indicação' errors={errors}>
              <input
                id={fieldIds.referralCode} className={checkoutFieldClass + ' uppercase placeholder:normal-case'} value={collector.referralCode}
                disabled={disabled} placeholder='Opcional' maxLength={12} spellCheck={false} autoComplete='off'
                onChange={event => props.onCollector({ referralCode: event.target.value })}
                aria-invalid={invalid('referralCode')} aria-describedby={describedBy('referralCode', errors)}
              />
            </Field>
            <Field field='ensName' label='Nome ENS' errors={errors}>
              <div className='relative'>
                <input
                  id={fieldIds.ensName} className={checkoutFieldClass + ' pr-14 lowercase placeholder:normal-case'} value={collector.ensName}
                  disabled={disabled} placeholder='Opcional' maxLength={63} spellCheck={false} autoComplete='off'
                  onChange={event => props.onCollector({ ensName: event.target.value })}
                  aria-invalid={invalid('ensName')} aria-describedby={describedBy('ensName', errors)}
                />
                <span aria-hidden className='pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[.9375rem] text-foreground'>.eth</span>
              </div>
            </Field>
          </div>
        </div>

        <Link
          {...props.manageWallets}
          className='inline-flex w-fit items-center gap-2 text-[.9375rem] text-foreground hover:text-text-accent'
        >
          <span aria-hidden className='size-3.75 rounded-full border-2 border-primary' />
          Usar outra carteira?<span className='sr-only'> Gerenciar carteiras</span>
        </Link>

        <div className='grid max-w-87.5 gap-3'>
          <label htmlFor={fieldIds.note} className='text-[.9375rem] leading-4 text-foreground'>Observação do colecionador (opcional)</label>
          <textarea
            id={fieldIds.note} rows={6} maxLength={280} value={collector.note} disabled={disabled}
            onChange={event => props.onCollector({ note: event.target.value })}
            className={checkoutFieldClass + ' h-38 resize-y py-2'}
            aria-invalid={invalid('note')} aria-describedby={describedBy('note', errors)}
          />
          {errors.note && <p id={fieldIds.note + '-error'} role='alert' className='text-xs text-text-coral'>{errors.note}</p>}
        </div>
      </div>
    </section>
  );
}
