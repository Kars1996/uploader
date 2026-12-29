/** A part of the panel with a heading over its controls. */
export function PanelPart({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className='px-1'>
      <h2 className='text-dim mb-2.5 font-medium'>{title}</h2>
      {children}
    </div>
  );
}
