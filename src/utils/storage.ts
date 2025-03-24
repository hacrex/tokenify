
import axios from 'axios';
import { TokenMetadata } from '@/types/metadata';

// Base URL for Pinata API
const PINATA_API_URL = 'https://api.pinata.cloud/pinning';
const PINATA_GATEWAY = 'https://gateway.pinata.cloud/ipfs';

// Get Pinata API keys from environment variables
const PINATA_API_KEY = import.meta.env.VITE_PINATA_API_KEY;
const PINATA_API_SECRET = import.meta.env.VITE_PINATA_API_SECRET;

// Function to upload an image file to IPFS via Pinata
export async function uploadImageToPinata(file: File): Promise<string> {
  try {
    if (!PINATA_API_KEY || !PINATA_API_SECRET) {
      throw new Error('Pinata API keys not configured');
    }

    const formData = new FormData();
    formData.append('file', file);

    const response = await axios.post(`${PINATA_API_URL}/pinFileToIPFS`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        pinata_api_key: PINATA_API_KEY,
        pinata_secret_api_key: PINATA_API_SECRET,
      },
    });

    if (response.data && response.data.IpfsHash) {
      const imageUrl = `${PINATA_GATEWAY}/${response.data.IpfsHash}`;
      console.log('Image uploaded to IPFS:', imageUrl);
      return imageUrl;
    } else {
      throw new Error('Failed to upload image to IPFS');
    }
  } catch (error) {
    console.error('Error uploading image to IPFS:', error);
    throw error;
  }
}

// Function to upload metadata JSON to IPFS via Pinata
export async function uploadMetadataToPinata(metadata: TokenMetadata): Promise<string> {
  try {
    if (!PINATA_API_KEY || !PINATA_API_SECRET) {
      throw new Error('Pinata API keys not configured');
    }

    // Ensure all attribute values are strings
    if (metadata.attributes) {
      metadata.attributes = metadata.attributes.map(attr => ({
        trait_type: attr.trait_type,
        value: String(attr.value)
      }));
    }

    const response = await axios.post(`${PINATA_API_URL}/pinJSONToIPFS`, metadata, {
      headers: {
        'Content-Type': 'application/json',
        pinata_api_key: PINATA_API_KEY,
        pinata_secret_api_key: PINATA_API_SECRET,
      },
    });

    if (response.data && response.data.IpfsHash) {
      const metadataUrl = `${PINATA_GATEWAY}/${response.data.IpfsHash}`;
      console.log('Metadata uploaded to IPFS:', metadataUrl);
      return metadataUrl;
    } else {
      throw new Error('Failed to upload metadata to IPFS');
    }
  } catch (error) {
    console.error('Error uploading metadata to IPFS:', error);
    throw error;
  }
}

// Function to convert a base64 data URI to a Blob
export function dataURItoBlob(dataURI: string): Blob {
  const byteString = atob(dataURI.split(',')[1]);
  const mimeString = dataURI.split(',')[0].split(':')[1].split(';')[0];
  
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  
  for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
  }
  
  return new Blob([ab], { type: mimeString });
}

// Function to convert a base64 logo to a File object and upload it to IPFS
export async function uploadLogoToIPFS(logoBase64: string, tokenSymbol: string): Promise<string> {
  try {
    if (!logoBase64) {
      throw new Error('No logo provided');
    }
    
    const blob = dataURItoBlob(logoBase64);
    const file = new File([blob], `${tokenSymbol.toLowerCase()}_logo.png`, { type: 'image/png' });
    
    return await uploadImageToPinata(file);
  } catch (error) {
    console.error('Error uploading logo to IPFS:', error);
    throw error;
  }
}

// Function to prepare and upload token metadata to IPFS
export async function prepareAndUploadMetadata(
  name: string,
  symbol: string,
  description: string = '',
  logoBase64: string | null = null,
  links: Record<string, string> = {}
): Promise<string> {
  try {
    let imageUrl = '';
    
    if (logoBase64) {
      imageUrl = await uploadLogoToIPFS(logoBase64, symbol);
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
      attributes: [
        {
          trait_type: 'type',
          value: 'fungible token'
        }
      ],
      properties: {
        files: imageUrl ? [
          {
            uri: imageUrl,
            type: 'image/png',
          }
        ] : [],
      }
    };
    
    return await uploadMetadataToPinata(metadata);
  } catch (error) {
    console.error('Error preparing and uploading metadata:', error);
    throw error;
  }
}
