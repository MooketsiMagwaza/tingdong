import { words } from '../docs'
export const GET = async () => new Response(JSON.stringify(await words()), { headers: { 'content-type': 'application/json' } })
