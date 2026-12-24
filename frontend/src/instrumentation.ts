export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { ensureApi } = await import('@/server/ensureApi')
  await ensureApi()
}
