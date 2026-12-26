import { listPeopleWithFiles } from '@/lib/files/staff';
import { routeForAdmin } from '@/lib/server/route';

export const GET = routeForAdmin(() => listPeopleWithFiles());
