/**
 * Thin service layer around the OpenAI HTTP API. Every Edge Function that
 * needs OpenAI (complete-onboarding, coach-chat, voice-chat, ...) goes
 * through this module instead of calling `fetch` directly, so there is
 * exactly one place that knows the request/response shape and one place to
 * change if the API changes.
 */

export interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
}

export interface ToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

export interface ChatCompletionOptions {
  model?: string;
  tools?: ToolDefinition[];
  toolChoice?: 'auto' | 'none';
}

export async function chatCompletion(
  messages: ChatMessage[],
  options: ChatCompletionOptions = {}
): Promise<ChatMessage | null> {
  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) {
    console.error('OPENAI_API_KEY is not configured');
    return null;
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: options.model ?? 'gpt-4o',
        messages,
        ...(options.tools ? { tools: options.tools, tool_choice: options.toolChoice ?? 'auto' } : {}),
      }),
    });

    if (!response.ok) {
      console.error('OpenAI chat completion request failed', await response.text());
      return null;
    }

    const json = await response.json();
    return json.choices?.[0]?.message ?? null;
  } catch (error) {
    console.error('OpenAI chat completion request threw', error);
    return null;
  }
}

export async function embedText(text: string): Promise<number[] | null> {
  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) {
    console.error('OPENAI_API_KEY is not configured');
    return null;
  }

  try {
    const response = await fetch('https://api.openai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ model: 'text-embedding-3-small', input: text }),
    });

    if (!response.ok) {
      console.error('OpenAI embeddings request failed', await response.text());
      return null;
    }

    const json = await response.json();
    return json.data?.[0]?.embedding ?? null;
  } catch (error) {
    console.error('OpenAI embeddings request threw', error);
    return null;
  }
}

export async function transcribeAudio(audioBlob: Blob, filename: string): Promise<string | null> {
  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) {
    console.error('OPENAI_API_KEY is not configured');
    return null;
  }

  try {
    const formData = new FormData();
    formData.append('file', audioBlob, filename);
    formData.append('model', 'whisper-1');

    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      console.error('OpenAI transcription request failed', await response.text());
      return null;
    }

    const json = await response.json();
    return json.text ?? null;
  } catch (error) {
    console.error('OpenAI transcription request threw', error);
    return null;
  }
}
