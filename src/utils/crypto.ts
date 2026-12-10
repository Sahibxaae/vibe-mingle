export interface EncryptedPayload {
  iv: string;
  ciphertext: string;
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function isE2EESupported(): boolean {
  return typeof window !== 'undefined' && Boolean(window.crypto?.subtle);
}

export async function generateEphemeralKeyPair(): Promise<{
  keyPair: CryptoKeyPair;
  publicKeyJwk: JsonWebKey;
}> {
  const keyPair = await window.crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    ['deriveKey']
  );
  const publicKeyJwk = await window.crypto.subtle.exportKey('jwk', keyPair.publicKey);
  return { keyPair, publicKeyJwk };
}

export async function deriveSharedSessionKey(
  privateKey: CryptoKey,
  peerPublicKeyJwk: JsonWebKey,
  localPublicKeyJwk: JsonWebKey
): Promise<{ sharedKey: CryptoKey; fingerprint: string }> {
  const peerPublicKey = await window.crypto.subtle.importKey(
    'jwk',
    peerPublicKeyJwk,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );

  const sharedKey = await window.crypto.subtle.deriveKey(
    { name: 'ECDH', public: peerPublicKey },
    privateKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );

  // Order-independent fingerprint so both peers see the exact same 6-char code
  const coords = [
    `${localPublicKeyJwk.x || ''}:${localPublicKeyJwk.y || ''}`,
    `${peerPublicKeyJwk.x || ''}:${peerPublicKeyJwk.y || ''}`
  ].sort();
  const digest = await window.crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(coords.join('|'))
  );
  const hashBytes = new Uint8Array(digest);
  const fingerprint = Array.from(hashBytes.slice(0, 3))
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join('');

  return { sharedKey, fingerprint };
}

export async function encryptText(
  sharedKey: CryptoKey,
  plaintext: string
): Promise<EncryptedPayload> {
  const iv = window.crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const encrypted = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    sharedKey,
    encoded
  );
  return {
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(encrypted))
  };
}

export async function decryptText(
  sharedKey: CryptoKey,
  payload: EncryptedPayload
): Promise<string | null> {
  try {
    const iv = fromBase64(payload.iv);
    const ciphertext = fromBase64(payload.ciphertext);
    const decrypted = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as Uint8Array<ArrayBuffer> },
      sharedKey,
      ciphertext as Uint8Array<ArrayBuffer>
    );
    return new TextDecoder().decode(decrypted);
  } catch {
    return null;
  }
}
