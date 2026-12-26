import { FaMagnifyingGlass, FaXmark } from 'react-icons/fa6';

type FindFieldProps = { label: string; word: string; onType: (word: string) => void };

export function FindField({ label, word, onType }: FindFieldProps) {
  return (
    <label className='bg-sheet text-dim flex h-13 min-w-0 flex-1 items-center gap-3 rounded-full pr-2.5 pl-5 transition-shadow duration-200 focus-within:shadow-[0_0_0_2px_#ffffff26]'>
      <FaMagnifyingGlass className='flex-none' />
      <span className='sr-only'>{label}</span>
      <input
        placeholder={label}
        autoComplete='off'
        maxLength={200}
        value={word}
        onChange={(event) => onType(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onType('');
        }}
        className='text-ink placeholder:text-placeholder h-full min-w-0 flex-1 bg-transparent outline-none'
      />
      {word && (
        <button
          type='button'
          aria-label='Clear'
          onClick={() => onType('')}
          className='hover:text-ink grid size-8 flex-none place-items-center rounded-full transition-colors duration-250'
        >
          <FaXmark className='text-sm' />
        </button>
      )}
    </label>
  );
}
