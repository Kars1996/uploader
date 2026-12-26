import { listStaffFilesInput } from '@/lib/contract';
import { listEveryonesFiles } from '@/lib/files/staff';
import { routeForAdmin } from '@/lib/server/route';

export const GET = routeForAdmin(({ request }) =>
  listEveryonesFiles(listStaffFilesInput.parse(Object.fromEntries(new URL(request.url).searchParams)))
);
