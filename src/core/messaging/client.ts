import { browser } from 'wxt/browser';
import type { Message, MessageResponse } from './contracts';

export async function sendMessage<T extends MessageResponse>(message: Message): Promise<T> {
  const response: unknown = await browser.runtime.sendMessage(message);
  return response as T;
}
