import { proto } from "./proto/WAMessage";

export type UniversalMessageType =
  | "text"
  | "image"
  | "video"
  | "audio"
  | "document"
  | "sticker"
  | "location"
  | "contact"
  | "contacts"
  | "poll"
  | "list"
  | "buttons"
  | "template"
  | "reaction"
  | "unknown";

export type UniversalMedia = {
  mediaKey?: Uint8Array | string | null;
  directPath?: string | null;
  url?: string | null;
  mimetype?: string | null;
  fileName?: string | null;
  size?: number | null;
  width?: number | null;
  height?: number | null;
  seconds?: number | null;
  ptt?: boolean | null;
  ptv?: boolean | null;
  gifPlayback?: boolean | null;
  isAnimated?: boolean | null;
  thumbnailJpeg?: string | null; // base64
};

export type UniversalQuoted = {
  stanzaId?: string | null;
  participant?: string | null;
  remoteJid?: string | null;
  message?: proto.IMessage | null; // raw quoted message object (proto.Message)
  body?: string | null;
  type?: UniversalMessageType;
};

export type UniversalAddressingMode = "pn" | "lid" | "unknown";

export type UniversalMessage = {
  // Identity
  id: string;
  fromMe: boolean;
  timestamp: number; // unix seconds
  remoteJid: string;
  participant?: string | null;
  isGroup: boolean;
  addressingMode?: UniversalAddressingMode;

  // Content
  type: UniversalMessageType;
  body?: string | null; // text body or caption
  viewOnce?: boolean;

  // Media (if applicable)
  media?: UniversalMedia;

  // Structured payloads
  reaction?: {
    keyId?: string | null;
    text?: string | null;
    target?: {
      remoteJid?: string | null;
      id?: string | null;
      participant?: string | null;
    };
  } | null;
  listReply?: {
    id?: string | null;
    title?: string | null;
    description?: string | null;
  } | null;
  buttonReply?: {
    id?: string | null;
    displayText?: string | null;
    index?: number | null;
    kind?: "template" | "plain";
  } | null;
  poll?: {
    name: string;
    selectableCount?: number | null;
    values: string[];
  } | null;
  location?: {
    degreesLatitude: number;
    degreesLongitude: number;
    name?: string | null;
    address?: string | null;
  } | null;

  // Quoted
  quoted?: UniversalQuoted | null;
};
