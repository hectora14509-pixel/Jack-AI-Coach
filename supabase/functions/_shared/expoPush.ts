// Sends push notifications through Expo's push service. No receipt-checking
// (v1 limitation) — a token that's since become invalid (app uninstalled,
// etc.) just silently fails server-side; nothing retries or prunes it yet.

export interface ExpoPushMessage {
  to: string;
  title?: string;
  body?: string;
  data?: Record<string, unknown>;
  sound?: 'default';
  priority?: 'default' | 'normal' | 'high';
  channelId?: string;
}

const EXPO_PUSH_ENDPOINT = 'https://exp.host/--/api/v2/push/send';
const BATCH_SIZE = 100;

export async function sendExpoPushNotifications(messages: ExpoPushMessage[]): Promise<void> {
  for (let i = 0; i < messages.length; i += BATCH_SIZE) {
    const batch = messages.slice(i, i + BATCH_SIZE);
    try {
      const response = await fetch(EXPO_PUSH_ENDPOINT, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(batch),
      });
      if (!response.ok) {
        console.error('Expo push send failed', response.status, await response.text());
      }
    } catch (error) {
      console.error('Expo push send threw', error);
    }
  }
}
