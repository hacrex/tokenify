
import { TokenMetadata } from '@/types/metadata';

// All uploads go through our own serverless function. The Pinata credential stays on the
// server (PINATA_JWT in Netlify env), so nothing secret is shipped in the browser bundle.
const PIN_ENDPOINT = '/.netlify/functions/pin';

interface PinResponse {
  uri: string;
  cid: string;
  mime?: string;
}

async function pin(payload: Record<string, unknown>): Promise<PinResponse> {
  const response = await fetch(PIN_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  let data: Partial<PinResponse> & { error?: string } = {};
  try {
    data = await response.json();
  } catch {
    // fall through to the generic error below
  }

  if (!response.ok || !data.uri) {
    throw new Error(data.error || `Upload failed (${response.status}).`);
  }
  return data as PinResponse;
}

// Upload a base64 data URL image and return its public URL and mime type
export async function uploadLogoToIPFS(
  logoDataUrl: string,
  tokenSymbol: string
): Promise<{ uri: string; mime: string }> {
  if (!logoDataUrl) throw new Error('No logo provided');
  const result = await pin({
    type: 'image',
    dataUrl: logoDataUrl,
    name: `${tokenSymbol.toLowerCase()}_logo`,
  });
  return { uri: result.uri, mime: result.mime || 'image/png' };
}

// Upload metadata JSON and return its public URL
export async function uploadMetadataToPinata(metadata: TokenMetadata): Promise<string> {
  const result = await pin({ type: 'json', metadata });
  return result.uri;
}

// Build the standard token metadata JSON (logo first) and upload both. Throws on any failure so
// the caller can stop before the user pays for a token with missing metadata.
export async function prepareAndUploadMetadata(
  name: string,
  symbol: string,
  description: string = '',
  logoDataUrl: string | null = null,
  links: Record<string, string | undefined> = {}
): Promise<string> {
  let imageUrl = '';
  let imageMime = 'image/png';

  if (logoDataUrl) {
    const logo = await uploadLogoToIPFS(logoDataUrl, symbol);
    imageUrl = logo.uri;
    imageMime = logo.mime;
  }

  const metadata: TokenMetadata = {
    name,
    symbol,
    description,
    ...(imageUrl && { image: imageUrl }),
    links: {
      ...(links.website && { website: links.website }),
      ...(links.twitter && { twitter: links.twitter }),
      ...(links.telegram && { telegram: links.telegram }),
      ...(links.discord && { discord: links.discord }),
      ...(links.medium && { medium: links.medium }),
    },
    attributes: [{ trait_type: 'type', value: 'fungible token' }],
    properties: {
      files: imageUrl ? [{ uri: imageUrl, type: imageMime }] : [],
    },
  };

  return uploadMetadataToPinata(metadata);
}
