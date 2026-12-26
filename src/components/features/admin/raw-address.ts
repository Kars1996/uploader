/** Where an admin gets the whole file. It does not count as an open. */
export function rawAddress(fileId: string) {
  return `/api/admin/files/${fileId}/raw`;
}
