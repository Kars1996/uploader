import { Button } from '@/components/ui/button';

import { PanelBody, PanelButtons } from './side-panel';

type ComposeFormProps = {
  title: string;
  canMake: boolean;
  onMake: () => void;
  children: React.ReactNode;
};

/** The panel while someone makes a new secret or request. */
export function ComposeForm({ title, canMake, onMake, children }: ComposeFormProps) {
  return (
    <form
      className='contents'
      onSubmit={(event) => {
        event.preventDefault();
        if (canMake) onMake();
      }}
    >
      <PanelBody>
        <h2 className='display-text px-1 pt-1 text-[38px]'>{title}</h2>
        {children}
      </PanelBody>
      <PanelButtons>
        <Button type='submit' look='solid' className='flex-1' disabled={!canMake}>
          Make the link
        </Button>
      </PanelButtons>
    </form>
  );
}
