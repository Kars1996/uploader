import { NAME_MAX } from '@/constants';

/** Cuts a name that is too long, and keeps its ending. */
export function fitName(name: string) {
  if (name.length <= NAME_MAX) return name;
  const ending = /\.\w{1,10}$/.exec(name)?.[0] ?? '';
  return name.slice(0, NAME_MAX - ending.length).trimEnd() + ending;
}
