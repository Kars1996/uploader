export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { startUploader } = await import('@/lib/server/startup');
    await startUploader();
  }
}
