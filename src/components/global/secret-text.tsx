const STAGGER_S = 0.1;
const MOST_STAGGERED = 6;

/** The text of a secret on paper. While it is covered, a dark block hides each line. */
export function SecretText({ text, isCovered }: { text: string; isCovered: boolean }) {
  return (
    <div data-covered={isCovered} aria-hidden={isCovered} className='data-[covered=true]:select-none'>
      {text.split('\n').map((line, index) => {
        const delay = Math.min(index, MOST_STAGGERED) * STAGGER_S;
        return (
          <p key={index} className='min-h-[1lh] wrap-anywhere whitespace-pre-wrap'>
            <span className='covered-line' style={{ transitionDelay: `${delay}s, ${delay + 0.15}s` }}>
              {line}
            </span>
          </p>
        );
      })}
    </div>
  );
}
