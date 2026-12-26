const COLOURS = [
  { name: 'Blue', value: '#3f7bff' },
  { name: 'Violet', value: '#b16cea' },
  { name: 'Coral', value: '#ff5e69' },
  { name: 'Amber', value: '#ffa84b' },
  { name: 'Green', value: '#1fd39a' },
  { name: 'White', value: '#f0f2f5' }
];

type ColourPickerProps = {
  value: string;
  isWrong: boolean;
  onChange: (value: string) => void;
};

export function ColourPicker({ value, isWrong, onChange }: ColourPickerProps) {
  return (
    <div role='group' aria-label='Colour' className='stack:gap-1.5 flex min-h-11 items-center'>
      {COLOURS.map((colour) => (
        <button
          key={colour.value}
          type='button'
          aria-label={colour.name}
          title={colour.name}
          aria-pressed={colour.value === value.toLowerCase()}
          onClick={() => onChange(colour.value)}
          className='group grid h-11 min-w-0 flex-[0_1_44px] place-items-center rounded-full'
        >
          <span
            style={{ background: colour.value }}
            className='size-7 rounded-full transition-[scale,box-shadow] duration-250 ease-out group-hover:scale-90 group-aria-pressed:scale-80 group-aria-pressed:shadow-[0_0_0_4px_var(--color-surface),0_0_0_6.5px_var(--color-ink)]'
          />
        </button>
      ))}
      <input
        aria-label='Colour code'
        aria-invalid={isWrong}
        value={value}
        maxLength={7}
        autoComplete='off'
        spellCheck={false}
        onChange={(event) => onChange(event.target.value)}
        className='bg-well aria-invalid:text-danger ml-auto h-11 w-25 rounded-full px-3 transition-shadow duration-200 outline-none focus:shadow-[inset_0_0_0_2px_#ffffff26] min-[481px]:w-28 min-[481px]:px-4'
      />
    </div>
  );
}
