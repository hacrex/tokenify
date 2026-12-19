// Server-side proxy for Pinata uploads. The Pinata credential lives only in the Netlify
// environment (PINATA_JWT) and is never exposed to the browser.
//
// POST /.netlify/functions/pin
//   { "type": "image", "dataUrl": "data:image/png;base64,...", "name": "logo.png" }
//   { "type": "json",  "metadata": { ... } }
// -> { "uri": "https://<gateway>/ipfs/<cid>", "cid": "<cid>" }

const PINATA_API = 'https://api.pinata.cloud/pinning';
const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_JSON_BYTES = 20 * 1024; // 20 KB
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

const gatewayUrl = (cid) => `https://${process.env.PINATA_GATEWAY_HOST || 'gateway.pinata.cloud'}/ipfs/${cid}`;

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });

  const jwt = process.env.PINATA_JWT;
  if (!jwt) return json(500, { error: 'Upload service is not configured.' });

  // Same-origin only. Browsers send Origin on POST; reject anything from another site.
  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  if (origin && host && new URL(origin).host !== host) {
    return json(403, { error: 'Forbidden' });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'Invalid JSON body.' });
  }

  const headers = { Authorization: `Bearer ${jwt}` };

  try {
    if (body.type === 'image') {
      const match = /^data:(image\/[a-z+.-]+);base64,([A-Za-z0-9+/=]+)$/.exec(body.dataUrl || '');
      if (!match || !ALLOWED_IMAGE_TYPES.includes(match[1])) {
        return json(400, { error: 'Unsupported image. Use PNG, JPG, WEBP or GIF.' });
      }
      const bytes = Buffer.from(match[2], 'base64');
      if (bytes.length > MAX_IMAGE_BYTES) {
        return json(413, { error: 'Image is larger than 2 MB.' });
      }
      const safeName = String(body.name || 'logo').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 64);
      const form = new FormData();
      form.append('file', new Blob([bytes], { type: match[1] }), safeName);

      const res = await fetch(`${PINATA_API}/pinFileToIPFS`, { method: 'POST', headers, body: form });
      const data = await res.json();
      if (!res.ok || !data.IpfsHash) return json(502, { error: 'Image upload failed.' });
      return json(200, { cid: data.IpfsHash, uri: gatewayUrl(data.IpfsHash), mime: match[1] });
    }

    if (body.type === 'json') {
      const text = JSON.stringify(body.metadata ?? null);
      if (!body.metadata || typeof body.metadata !== 'object' || text.length > MAX_JSON_BYTES) {
        return json(400, { error: 'Invalid or oversized metadata.' });
      }
      const res = await fetch(`${PINATA_API}/pinJSONToIPFS`, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: text,
      });
      const data = await res.json();
      if (!res.ok || !data.IpfsHash) return json(502, { error: 'Metadata upload failed.' });
      return json(200, { cid: data.IpfsHash, uri: gatewayUrl(data.IpfsHash) });
    }

    return json(400, { error: 'Unknown upload type.' });
  } catch {
    return json(502, { error: 'Upload service unavailable.' });
  }
};
