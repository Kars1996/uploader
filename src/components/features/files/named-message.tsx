/** A message about something with a name, where only the name is cut when it is long. */
export function NamedMessage({ name, says }: { name: string; says: string }) {
  return (
    <span className='flex gap-1'>
      <bdi className='truncate'>{name}</bdi>
      <span className='flex-none'>{says}</span>
    </span>
  );
}
