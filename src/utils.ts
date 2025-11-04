import { UniversalMessage } from './types';

export const getDisplayBody = (msg: UniversalMessage): string | undefined => {
  return msg.body || msg.listReply?.title || msg.buttonReply?.displayText || msg.poll?.name || undefined;
};

export const isMediaMessage = (msg: UniversalMessage): boolean => {
  return ['image', 'video', 'audio', 'document', 'sticker'].includes(msg.type);
};
