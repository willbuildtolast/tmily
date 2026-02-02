import lzString from 'lz-string';

export interface TimeSession {
  name?: string;
  senderZone: string;
  slots: {
    start: string; // ISO 8601 UTC
    end: string;   // ISO 8601 UTC
  }[];
}

// Serialization (Sender Side)
export const generatePayload = (data: TimeSession): string => {
  try {
    const json = JSON.stringify(data);
    return lzString.compressToEncodedURIComponent(json);
  } catch (e) {
    console.error("Failed to compress data", e);
    return "";
  }
};

// Deserialization (Receiver Side)
export const parsePayload = (compressedStr: string): TimeSession | null => {
  try {
    if (!compressedStr) return null;
    const json = lzString.decompressFromEncodedURIComponent(compressedStr);
    if (!json) return null;
    return JSON.parse(json);
  } catch (e) {
    console.error("Failed to parse URL data", e);
    return null;
  }
};