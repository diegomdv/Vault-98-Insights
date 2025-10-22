export async function getJSON(path) {
  const res = await fetch(path, { cache: 'no-store' })
  if (!res.ok) throw new Error(`Failed to load ${path}`)
  return res.json()
}
