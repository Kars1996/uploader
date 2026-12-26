import { Button } from '@/components/ui/button';
import { ApiError } from '@/lib/api';

type ListProblemProps = {
  problem: Error;
  /** The page to come back to after signing in. */
  returnTo: string;
  onRetry: () => void;
};

/** Says why a list did not load, with a way on. */
export function ListProblem({ problem, returnTo, onRetry }: ListProblemProps) {
  const isSignedOut = problem instanceof ApiError && problem.code === 'signed_out';

  return (
    <div role='alert' className='flex flex-wrap items-center gap-4 px-3 py-6'>
      <p className='text-dim'>{problem.message}</p>
      {isSignedOut ? (
        <Button asChild size='sm'>
          <a href={`/login?to=${returnTo}`}>Sign in</a>
        </Button>
      ) : (
        <Button size='sm' onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
