import { getDocuments } from '../../lib/docs.mjs'
import { getLlmsText } from '../../lib/llms.mjs'

export const dynamic = 'force-static'

export async function GET() {
  return new Response(getLlmsText(await getDocuments()), { headers: { 'content-type': 'text/plain; charset=utf-8' } })
}
