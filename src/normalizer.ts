import { Buffer } from "buffer";
import { proto } from "./proto/WAMessage";
import {
  UniversalMessage,
  UniversalMessageType,
  UniversalMedia,
  UniversalQuoted,
} from "./types";

type ProtoMessage = proto.IMessage & Record<string, any>;
type ProtoWebMessageInfo = proto.IWebMessageInfo & Record<string, any>;

const getUnixSeconds = (ts: any): number => {
  if (typeof ts === "number") return ts;
  if (typeof ts === "bigint") return Number(ts);
  if (ts && typeof ts.toNumber === "function") return ts.toNumber();
  if (ts && typeof ts.low === "number") return ts.low;
  return Math.floor(Date.now() / 1000);
};

const isGroupJid = (jid?: string): boolean => !!jid && jid.endsWith("@g.us");

const pickFirst = <T>(...vals: (T | undefined | null)[]): T | undefined =>
  vals.find((v) => v !== undefined && v !== null);

const base64Thumb = (obj: any): string | null => {
  const j: any = pickFirst(
    obj?.jpegThumbnail,
    obj?.thumbnail,
    obj?.thumbnailJpeg
  );
  if (!j) return null;
  if (typeof j === "string") return j;
  if (j instanceof Uint8Array) return Buffer.from(j).toString("base64");
  if (Array.isArray(j)) return Buffer.from(j).toString("base64");
  return null;
};


export class WhatsAppMessageNormalizer {
  static normalize(webMsg: ProtoWebMessageInfo): UniversalMessage {
    const key = webMsg?.key || {};
    const remoteJid = key.remoteJid || "";
    const fromMe = !!key.fromMe;
    const id = key.id || "";
    const participant = key.participant || null;
    const timestamp = getUnixSeconds(webMsg.messageTimestamp);
    const isGroup = isGroupJid(remoteJid);

    const message: ProtoMessage | undefined | null = webMsg.message;
    const viewOnce =
      !!message?.viewOnceMessage ||
      !!message?.viewOnceMessageV2 ||
      !!message?.viewOnceMessageV2Extension;

    const {
      type,
      body,
      media,
      reaction,
      listReply,
      buttonReply,
      poll,
      location,
    } = this.extractContent(message);

    const quoted = this.extractQuoted(message, remoteJid);

    return {
      id,
      fromMe,
      timestamp,
      remoteJid,
      participant,
      isGroup,
      type,
      body: body ?? null,
      viewOnce,
      media: media ?? undefined,
      reaction: reaction ?? null,
      listReply: listReply ?? null,
      buttonReply: buttonReply ?? null,
      poll: poll ?? null,
      location: location ?? null,
      quoted,
    };
  }

  static fromPayload(
    message: ProtoMessage,
    partialKey: Partial<ProtoWebMessageInfo["key"]> = {}
  ): UniversalMessage {
    const webMsg: ProtoWebMessageInfo = {
      key: {
        remoteJid: partialKey.remoteJid || "",
        fromMe: partialKey.fromMe === true,
        id: partialKey.id || "",
        ...partialKey,
      },
      message: message,
      messageTimestamp: Math.floor(Date.now() / 1000),
    };
    return this.normalize(webMsg);
  }

  private static extractContent(message?: ProtoMessage | null): {
    type: UniversalMessageType;
    body?: string | null;
    media?: UniversalMedia | undefined;
    reaction?: UniversalMessage["reaction"];
    listReply?: UniversalMessage["listReply"];
    buttonReply?: UniversalMessage["buttonReply"];
    poll?: UniversalMessage["poll"];
    location?: UniversalMessage["location"];
  } {
    if (!message) return { type: "unknown" };

    // Unwrap viewOnce wrappers
    const inner: ProtoMessage =
      (message as any).viewOnceMessage?.message ||
      (message as any).viewOnceMessageV2?.message ||
      (message as any).viewOnceMessageV2Extension?.message ||
      message;

    // TEXT
    if (inner.conversation) {
      return { type: "text", body: inner.conversation };
    }
    if (inner.extendedTextMessage) {
      return { type: "text", body: inner.extendedTextMessage.text ?? null };
    }

    // IMAGE
    if (inner.imageMessage) {
      const m = inner.imageMessage;
      return {
        type: "image",
        body: m.caption ?? null,
        media: this.mediaFrom(m),
      };
    }

    // VIDEO
    if (inner.videoMessage) {
      const m = inner.videoMessage;
      return {
        type: "video",
        body: m.caption ?? null,
        media: this.mediaFrom(m),
      };
    }

    // AUDIO
    if (inner.audioMessage) {
      const m = inner.audioMessage;
      return {
        type: "audio",
        media: this.mediaFrom(m),
      };
    }

    // DOCUMENT
    if (inner.documentMessage) {
      const m = inner.documentMessage;
      return {
        type: "document",
        media: this.mediaFrom(m),
      };
    }

    // STICKER
    if (inner.stickerMessage) {
      const m = inner.stickerMessage;
      return {
        type: "sticker",
        media: this.mediaFrom(m),
      };
    }

    // LOCATION
    if (inner.locationMessage) {
      const m = inner.locationMessage;
      return {
        type: "location",
        location: {
          degreesLatitude: Number(m.degreesLatitude),
          degreesLongitude: Number(m.degreesLongitude),
          name: m.name ?? null,
          address: m.address ?? null,
        },
      };
    }

    // CONTACT(S)
    if (inner.contactMessage) {
      return {
        type: "contact",
        body: inner.contactMessage?.displayName ?? null,
      };
    }
    if (inner.contactsArrayMessage) {
      const c = inner.contactsArrayMessage;
      const display =
        c?.displayName ||
        (Array.isArray(c?.contacts)
          ? c.contacts
              .map((x: any) => x?.displayName)
              .filter(Boolean)
              .join(", ")
          : null);
      return { type: "contacts", body: display ?? null };
    }

    // INTERACTIVE
    if (inner.listResponseMessage) {
      const r = inner.listResponseMessage;
      return {
        type: "list",
        listReply: {
          id: r.singleSelectReply?.selectedRowId ?? r.selectedDisplayText ?? null,
          title: r.selectedDisplayText ?? null,
        },
      };
    }

    if (inner.buttonsResponseMessage) {
      const b = inner.buttonsResponseMessage;
      return {
        type: "buttons",
        buttonReply: {
          id: b.selectedButtonId ?? null,
          displayText: b.selectedDisplayText ?? null,
          index:
            typeof b.selectedButtonIndex === "number"
              ? b.selectedButtonIndex
              : null,
          kind: "plain",
        },
      };
    }

    if (inner.templateButtonReplyMessage) {
      const t = inner.templateButtonReplyMessage;
      return {
        type: "template",
        buttonReply: {
          id: t.selectedId ?? null,
          displayText: t.selectedDisplayText ?? null,
          index: typeof t.selectedIndex === "number" ? t.selectedIndex : null,
          kind: "template",
        },
      };
    }

    // POLL
    if (inner.pollCreationMessage) {
      const p = inner.pollCreationMessage;
      return {
        type: "poll",
        poll: {
          name: p.name ?? "",
          selectableCount:
            typeof p.selectableCount === "number" ? p.selectableCount : null,
          values: Array.isArray(p.options)
            ? p.options.map((o: any) => o?.optionName).filter(Boolean)
            : [],
        },
      };
    }

    // REACTION
    if (inner.reactionMessage) {
      const r = inner.reactionMessage;
      return {
        type: "reaction",
        reaction: {
          keyId: r?.key?.id ?? null,
          text: r?.text ?? null,
          target: {
            remoteJid: r?.key?.remoteJid ?? null,
            id: r?.key?.id ?? null,
            participant: r?.key?.participant ?? null,
          },
        },
      };
    }

    return { type: "unknown" };
  }

  private static mediaFrom(m: any): UniversalMedia {
    return {
      mediaKey: m.mediaKey || null,
      directPath: m.directPath || null,
      url: m.url || null,
      mimetype: m.mimetype || null,
      fileName: m.fileName || m.fileNameDeprecatedMmb || null,
      size: m.fileLength ? Number(m.fileLength) : null,
      width: m.width ? Number(m.width) : null,
      height: m.height ? Number(m.height) : null,
      seconds: m.seconds ? Number(m.seconds) : null,
      ptt: typeof m.ptt === "boolean" ? m.ptt : null,
      ptv: typeof m.ptv === "boolean" ? m.ptv : null,
      gifPlayback: typeof m.gifPlayback === "boolean" ? m.gifPlayback : null,
      isAnimated: typeof m.isAnimated === "boolean" ? m.isAnimated : null,
      thumbnailJpeg: base64Thumb(m),
    };
  }

  private static extractQuoted(
    message?: ProtoMessage | null,
    remoteJid?: string
  ): UniversalQuoted | null {
    if (!message) return null;
    const inner: any =
      (message as any).viewOnceMessage?.message ||
      (message as any).viewOnceMessageV2?.message ||
      (message as any).viewOnceMessageV2Extension?.message ||
      message;

    const ctx: any =
      inner?.extendedTextMessage?.contextInfo ||
      inner?.imageMessage?.contextInfo ||
      inner?.videoMessage?.contextInfo ||
      inner?.audioMessage?.contextInfo ||
      inner?.documentMessage?.contextInfo ||
      inner?.stickerMessage?.contextInfo ||
      inner?.buttonsResponseMessage?.contextInfo ||
      inner?.templateButtonReplyMessage?.contextInfo ||
      inner?.listResponseMessage?.contextInfo ||
      inner?.reactionMessage?.contextInfo ||
      inner?.contextInfo;

    if (!ctx) return null;

    const quoted = ctx.quotedMessage;
    const stanzaId = ctx.stanzaId || ctx.stanzaID || null;
    const participant = ctx.participant || null;
    const qRemote = ctx.remoteJid || remoteJid || null;

    if (!quoted) {
      return stanzaId || participant
        ? {
            stanzaId,
            participant,
            remoteJid: qRemote,
            message: null,
            body: null,
            type: "unknown",
          }
        : null;
    }

    const { type, body } = this.extractContent(quoted);

    return {
      stanzaId,
      participant,
      remoteJid: qRemote,
      message: quoted,
      body: body ?? null,
      type,
    };
  }
}
