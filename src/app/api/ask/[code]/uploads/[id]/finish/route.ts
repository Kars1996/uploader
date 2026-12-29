import { finishSending } from '@/lib/requests/ask';
import { routeForAsk } from '@/lib/server/ask-route';
import { readId } from '@/lib/server/ids';

export const POST = routeForAsk(({ params, asked }) => finishSending(asked, readId(params.id!)));
