import { sendInput } from '@/lib/contract';
import { startSending } from '@/lib/requests/ask';
import { routeForAsk } from '@/lib/server/ask-route';
import { readBody } from '@/lib/server/route';

export const POST = routeForAsk(async ({ request, asked }) => startSending(asked, await readBody(request, sendInput)));
