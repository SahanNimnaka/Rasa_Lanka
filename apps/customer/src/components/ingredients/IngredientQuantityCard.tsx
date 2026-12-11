import { IngredientThumb } from './IngredientThumb'
import type { IngredientWithQuantity } from '../../types/ingredients'
import { Card } from '../ui/Card'
import { QuantityInput } from './QuantityInput'

export interface IngredientQuantityCardProps {
  ingredient: IngredientWithQuantity
  error?: string
  onQuantityChange: (value: string) => void
  onUnitChange: (unit: string) => void
}

export function IngredientQuantityCard({
  error,
  ingredient,
  onQuantityChange,
  onUnitChange,
}: IngredientQuantityCardProps) {
  return (
    <Card className="flex h-[117px] min-w-0 items-center gap-3 p-3 sm:p-3">
      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-sage text-forest-green">
        {ingredient.image ? (
          <img
            alt={ingredient.name}
            className="h-full w-full object-cover"
            height={56}
            loading="lazy"
            src={ingredient.image}
            width={56}
          />
        ) : (
          <IngredientThumb className="h-full w-full rounded-none ring-0 shadow-none" names={[ingredient.name]} size="lg" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <h3 className="truncate font-display text-sm font-semibold text-dark-text">
            {ingredient.name}
          </h3>
          {typeof ingredient.isRequired === 'boolean' && (
            <span className="sr-only">
              {ingredient.isRequired ? 'Required' : 'Optional'}
            </span>
          )}
        </div>
        <p className="sr-only">Catalogue ingredient #{ingredient.id}</p>
        {ingredient.preparation && (
          <p className="sr-only">Preparation: {ingredient.preparation}</p>
        )}
        <div className="mt-2">
          <QuantityInput
            error={error}
            label={ingredient.name}
            onUnitChange={onUnitChange}
            onValueChange={onQuantityChange}
            unit={ingredient.unit}
            value={ingredient.quantity}
          />
        </div>
      </div>
    </Card>
  )
}
