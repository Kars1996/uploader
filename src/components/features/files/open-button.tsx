import { Button } from '@/components/ui/button';

import { fullLink, isKeyMissing, type Linked } from './links';

/** Opens the page that people with the link see. */
export function OpenButton({ linked }: { linked: Linked }) {
  if (isKeyMissing(linked)) {
    return (
      <Button size='sm' disabled>
        Open
      </Button>
    );
  }
  return (
    <Button asChild size='sm'>
      <a href={fullLink(linked)} target='_blank' rel='noreferrer'>
        Open
      </a>
    </Button>
  );
}
