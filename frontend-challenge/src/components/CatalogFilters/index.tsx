import { collections, rarities } from '../../models/NftModel';
import type { CatalogSearch } from '../../models/NftModel';
import { Button } from '../ui/Button';

interface CatalogFiltersProps {
  value: CatalogSearch;
  onChange: (patch: Partial<CatalogSearch>) => void;
  onClear: () => void;
  idPrefix: string;
}

const fieldClass = 'min-h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground';

export function CatalogFilters({ value, onChange, onClear, idPrefix }: CatalogFiltersProps) {
  return (
    <div className='grid gap-5'>
      <div className='grid gap-2 text-sm'>
        <label htmlFor={idPrefix + '-collection'}>Coleção</label>
        <select
          id={idPrefix + '-collection'}
          className={fieldClass}
          value={value.collection ?? ''}
          onChange={event => onChange({
            collection: collections.find(collection => collection === event.target.value),
          })}
        >
          <option value=''>Todas as coleções</option>
          {collections.map(collection => <option key={collection}>{collection}</option>)}
        </select>
      </div>
      <div className='grid gap-2 text-sm'>
        <label htmlFor={idPrefix + '-rarity'}>Raridade</label>
        <select
          id={idPrefix + '-rarity'}
          className={fieldClass}
          value={value.rarity ?? ''}
          onChange={event => onChange({ rarity: rarities.find(rarity => rarity === event.target.value) })}
        >
          <option value=''>Todas as raridades</option>
          {rarities.map(rarity => <option key={rarity}>{rarity}</option>)}
        </select>
      </div>
      <div className='grid gap-2 text-sm'>
        <label htmlFor={idPrefix + '-price'}>Preço máximo</label>
        <select
          id={idPrefix + '-price'}
          className={fieldClass}
          value={value.maxPrice ?? ''}
          onChange={event => onChange({ maxPrice: Number(event.target.value) || undefined })}
        >
          <option value=''>Sem limite</option>
          {[1, 2, 3].map(price => <option key={price} value={price}>{price} ETH</option>)}
        </select>
      </div>
      <label className='flex min-h-10 cursor-pointer items-center gap-3 text-sm'>
        <input
          type='checkbox'
          checked={value.available ?? false}
          onChange={event => onChange({ available: event.target.checked || undefined })}
          className='size-4 accent-primary'
        />
        Apenas disponíveis
      </label>
      <Button variant='outline' onClick={onClear}>Limpar filtros</Button>
    </div>
  );
}

