import { Select } from '@/components/ui/menu';
import type { Lifetime } from '@/constants';

import { LIFETIME_CHOICES } from './choices';
import { PanelPart } from './panel-part';

/** When the link of a request closes. */
export function ClosePart({ lifetime, onPick }: { lifetime: Lifetime; onPick: (lifetime: Lifetime) => void }) {
  return (
    <PanelPart title='Close the link'>
      <Select
        label='Close the link'
        options={LIFETIME_CHOICES}
        value={lifetime}
        onPick={onPick}
        className='-mx-1 min-w-40 justify-between'
      />
    </PanelPart>
  );
}
