import { useState } from 'react';
import { catalogCollections, catalogNetworks, collections } from '../../models/NftModel';
import type { CatalogFacets, CatalogSearch } from '../../models/NftModel';
import { Button } from '../ui/Button';

interface CatalogFiltersProps {
  value: CatalogSearch;
  onChange: (patch: Partial<CatalogSearch>) => void;
  idPrefix: string;
  facets?: CatalogFacets;
}

const ethFormat = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rowClass = 'flex min-h-10 w-full items-center justify-between gap-3 rounded-sm px-3 text-left text-[.9375rem] hover:text-foreground';

function Count({ total, noun }: { total?: number; noun: [string, string] }) {
  if (total === undefined) return null;
  return (
    <span className='tabular-nums'>
      <span aria-hidden='true'>({total})</span>
      <span className='sr-only'>, {total} {total === 1 ? noun[0] : noun[1]}</span>
    </span>
  );
}

function PriceRange({ value, onChange, idPrefix, bounds }: {
  value: CatalogSearch;
  onChange: CatalogFiltersProps['onChange'];
  idPrefix: string;
  bounds: { min: number; max: number };
}) {
  const min = Math.min(bounds.min, value.minPrice ?? bounds.min, value.maxPrice ?? bounds.min);
  const max = Math.max(bounds.max, value.minPrice ?? bounds.max, value.maxPrice ?? bounds.max);
  const applied: [number, number] = [
    Math.min(value.minPrice ?? min, value.maxPrice ?? max),
    value.maxPrice ?? max,
  ];
  const [draft, setDraft] = useState<{ source: string; range: [number, number] } | null>(null);
  const source = JSON.stringify([applied, min, max]);
  const [low, high] = draft?.source === source ? draft.range : applied;
  const span = max - min || 1;
  const percent = (amount: number) => ((amount - min) / span) * 100;

  function apply() {
    setDraft(null);
    onChange({
      minPrice: low === min && (value.minPrice === undefined || low === bounds.min) ? undefined : low,
      maxPrice: high === max && (value.maxPrice === undefined || high === bounds.max) ? undefined : high,
    });
  }

  return (
    <div className='grid gap-3 pl-3'>
      <div className='relative h-5'>
        <div aria-hidden className='absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-border-soft' />
        <div
          aria-hidden
          className='absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-primary'
          style={{ left: percent(low) + '%', right: 100 - percent(high) + '%' }}
        />
        {([['min', 'Preço mínimo', low], ['max', 'Preço máximo', high]] as const).map(([edge, label, amount]) => (
          <input
            key={edge}
            id={idPrefix + '-price-' + edge}
            type='range'
            aria-label={label}
            aria-valuetext={ethFormat.format(amount) + ' ETH'}
            min={min}
            max={max}
            step={0.01}
            value={amount}
            onChange={event => {
              const next = Number(event.target.value);
              setDraft({ source, range: edge === 'min' ? [Math.min(next, high), high] : [low, Math.max(next, low)] });
            }}
            className='range-thumb absolute inset-0 w-full'
          />
        ))}
      </div>
      <p className='text-[.9375rem] text-foreground' aria-live='polite'>
        Preço: {ethFormat.format(low)} - {ethFormat.format(high)} ETH
      </p>
      <Button onClick={apply} className='h-9 min-h-9 w-fit px-3 text-base font-bold text-ink'>Aplicar</Button>
    </div>
  );
}

export function CatalogFilters({ value, onChange, idPrefix, facets }: CatalogFiltersProps) {
  const collectionTitle = idPrefix + '-collections';
  const priceTitle = idPrefix + '-price';
  const networkTitle = idPrefix + '-network';
  const activeLegacyCollection = collections.find(collection => collection === value.collection);
  const names = activeLegacyCollection ? [...catalogCollections, activeLegacyCollection] : catalogCollections;
  const collectionTotals = new Map<string, number>(facets?.collections.map(({ name, total }) => [name, total]));
  const networkTotals = new Map<string, number>(facets?.networks.map(({ name, total }) => [name, total]));
  const hasFilters = Boolean(value.collection || value.network || value.rarity || value.available ||
    value.minPrice !== undefined || value.maxPrice !== undefined);

  return (
    <div className='grid gap-10'>
      <section aria-labelledby={collectionTitle}>
        <h2 id={collectionTitle} className='mb-3 text-lg leading-4 font-bold text-foreground'>Coleções</h2>
        <ul>
          {names.map(name => {
            const selected = value.collection === name;
            return (
              <li key={name}>
                <button
                  type='button'
                  aria-pressed={selected}
                  onClick={() => onChange({ collection: selected ? undefined : name })}
                  className={rowClass + (selected ? ' font-bold text-text-accent hover:text-text-accent' : ' text-text-secondary')}
                >
                  <span className={selected ? 'font-normal' : ''}>{name}</span>
                  <Count total={collectionTotals.get(name)} noun={['arte', 'artes']} />
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <section aria-labelledby={priceTitle}>
        <h2 id={priceTitle} className='mb-3 text-lg leading-4 font-bold text-foreground'>Faixa de preço</h2>
        {facets ? (
          <PriceRange
            value={value}
            onChange={onChange}
            idPrefix={idPrefix}
            bounds={{ min: Math.floor(Number(facets.price.min) * 100) / 100, max: Math.ceil(Number(facets.price.max) * 100) / 100 }}
          />
        ) : <div aria-hidden className='skeleton ml-3 h-25 rounded-md' />}
      </section>
      <section aria-labelledby={networkTitle}>
        <h2 id={networkTitle} className='mb-3 text-lg leading-4 font-bold text-foreground'>Rede</h2>
        <ul className='pl-3'>
          {catalogNetworks.map(name => {
            const selected = value.network === name;
            return (
              <li key={name}>
                <button
                  type='button'
                  aria-pressed={selected}
                  onClick={() => onChange({ network: selected ? undefined : name })}
                  className={rowClass + ' pl-0' + (selected ? ' font-bold text-text-accent hover:text-text-accent' : ' text-text-secondary')}
                >
                  <span className={selected ? 'font-normal' : ''}>{name}</span>
                  <Count total={networkTotals.get(name)} noun={['NFT', 'NFTs']} />
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      {hasFilters && (
        <Button
          variant='outline'
          onClick={() => onChange({ collection: undefined, network: undefined, minPrice: undefined, maxPrice: undefined, rarity: undefined, available: undefined })}
        >
          Limpar filtros
        </Button>
      )}
    </div>
  );
}
