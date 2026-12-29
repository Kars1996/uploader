import { cancelSending } from '@/lib/requests/ask';
import { routeForAsk } from '@/lib/server/ask-route';
import { readId } from '@/lib/server/ids';

export const DELETE = routeForAsk(({ params, asked }) => cancelSending(asked, readId(params.id!)));
