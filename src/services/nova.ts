/**
 * Amazon Nova API client for Amazon Bedrock
 *
 * Uses the Bedrock Runtime Converse API via direct HTTPS fetch with
 * AWS Signature V4 signing. Works in React Native / Expo Go without
 * needing the full AWS SDK (which has Node.js-only dependencies).
 *
 * SECURITY: Credentials are read from AsyncStorage at runtime,
 * entered by the user in the AWS Settings screen. They are NEVER
 * baked into the JS bundle (no EXPO_PUBLIC_ env vars).
 *
 * Supports:
 *  - Text-only prompts (Nova 2 Lite, Nova Pro, Nova Micro)
 *  - Multimodal prompts with images (Nova 2 Lite, Nova Pro)
 */

import { getAwsCredentials } from '../store/aws';

/* ═══════════════════════════════════════════════════════════════
   CONFIGURATION
   ═══════════════════════════════════════════════════════════════ */

export type NovaModel =
  | 'nova-2-lite'
  | 'nova-pro'
  | 'nova-lite'
  | 'nova-micro';

const MODEL_IDS: Record<NovaModel, string> = {
  'nova-2-lite': 'us.amazon.nova-2-lite-v1:0',
  'nova-pro': 'us.amazon.nova-pro-v1:0',
  'nova-lite': 'us.amazon.nova-lite-v1:0',
  'nova-micro': 'us.amazon.nova-micro-v1:0',
};

/** Maximum characters allowed in a single prompt (prevent runaway costs) */
const MAX_PROMPT_LENGTH = 10_000;

/** Minimum interval between API calls in ms (rate limiting) */
const MIN_CALL_INTERVAL_MS = 2_000;
let lastCallTimestamp = 0;

interface NovaConfig {
  region: string;
  accessKeyId: string;
  secretAccessKey: string;
}

/**
 * Load AWS credentials from secure AsyncStorage.
 * Throws if not configured — callers should check isNovaConfigured() first.
 */
async function getConfig(): Promise<NovaConfig> {
  const creds = await getAwsCredentials();
  if (!creds || (!creds.accessKeyId && !creds.secretAccessKey)) {
    throw new Error(
      'AWS credentials not configured.\n\n' +
      'Go to the Create tab → "AWS Settings" to enter your credentials.'
    );
  }
  return {
    region: creds.region || 'us-east-1',
    accessKeyId: creds.accessKeyId,
    secretAccessKey: creds.secretAccessKey,
  };
}

/* ═══════════════════════════════════════════════════════════════
   RATE LIMITING
   ═══════════════════════════════════════════════════════════════ */

function enforceRateLimit(): void {
  const now = Date.now();
  if (now - lastCallTimestamp < MIN_CALL_INTERVAL_MS) {
    throw new Error(
      'Please wait a moment before making another request. ' +
      `(${Math.ceil((MIN_CALL_INTERVAL_MS - (now - lastCallTimestamp)) / 1000)}s)`
    );
  }
  lastCallTimestamp = now;
}

/* ═══════════════════════════════════════════════════════════════
   INPUT SANITIZATION
   ═══════════════════════════════════════════════════════════════ */

function sanitizePrompt(prompt: string): string {
  if (prompt.length > MAX_PROMPT_LENGTH) {
    throw new Error(
      `Prompt too long (${prompt.length} chars). Maximum is ${MAX_PROMPT_LENGTH} characters.`
    );
  }
  // Strip control characters except newlines/tabs
  return prompt.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
}

/* ═══════════════════════════════════════════════════════════════
   AWS SIGNATURE V4 — PURE JS (no Node.js crypto needed)
   ═══════════════════════════════════════════════════════════════ */

/** Convert string to Uint8Array */
function strToBytes(str: string): Uint8Array {
  const encoder = new TextEncoder();
  return encoder.encode(str);
}

/** Hex-encode a Uint8Array */
function toHex(bytes: Uint8Array): string {
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
}

/** SHA-256 hash using Web Crypto API (available in RN + Web) */
async function sha256(data: Uint8Array): Promise<Uint8Array> {
  const hash = await crypto.subtle.digest('SHA-256', data.buffer as ArrayBuffer);
  return new Uint8Array(hash);
}

/** HMAC-SHA256 using Web Crypto API */
async function hmacSha256(key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw', key.buffer as ArrayBuffer, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, data.buffer as ArrayBuffer);
  return new Uint8Array(sig);
}

/** Build the AWS SigV4 signing key */
async function getSigningKey(
  secretKey: string,
  dateStamp: string,
  region: string,
  service: string,
): Promise<Uint8Array> {
  let key = await hmacSha256(strToBytes('AWS4' + secretKey), strToBytes(dateStamp));
  key = await hmacSha256(key, strToBytes(region));
  key = await hmacSha256(key, strToBytes(service));
  key = await hmacSha256(key, strToBytes('aws4_request'));
  return key;
}

interface SignedRequestParts {
  url: string;
  headers: Record<string, string>;
}

async function signRequest(
  method: string,
  host: string,
  path: string,
  body: string,
  config: NovaConfig,
): Promise<SignedRequestParts> {
  const service = 'bedrock';
  const now = new Date();
  const amzDate = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const dateStamp = amzDate.slice(0, 8);

  const payloadHash = toHex(await sha256(strToBytes(body)));

  const canonicalHeaders =
    `content-type:application/json\n` +
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const signedHeaders = 'content-type;host;x-amz-content-sha256;x-amz-date';

  const canonicalRequest = [
    method,
    path,
    '', // query string
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join('\n');

  const credentialScope = `${dateStamp}/${config.region}/${service}/aws4_request`;
  const stringToSign = [
    'AWS4-HMAC-SHA256',
    amzDate,
    credentialScope,
    toHex(await sha256(strToBytes(canonicalRequest))),
  ].join('\n');

  const signingKey = await getSigningKey(config.secretAccessKey, dateStamp, config.region, service);
  const signature = toHex(await hmacSha256(signingKey, strToBytes(stringToSign)));

  const authHeader =
    `AWS4-HMAC-SHA256 Credential=${config.accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return {
    url: `https://${host}${path}`,
    headers: {
      'Content-Type': 'application/json',
      'X-Amz-Date': amzDate,
      'X-Amz-Content-Sha256': payloadHash,
      'Authorization': authHeader,
    },
  };
}

/* ═══════════════════════════════════════════════════════════════
   CONVERSE API TYPES
   ═══════════════════════════════════════════════════════════════ */

interface ContentBlock {
  text?: string;
  image?: {
    format: 'jpeg' | 'png' | 'gif' | 'webp';
    source: { bytes: string }; // base64
  };
}

interface Message {
  role: 'user' | 'assistant';
  content: ContentBlock[];
}

interface ConverseRequest {
  modelId: string;
  messages: Message[];
  system?: { text: string }[];
  inferenceConfig?: {
    maxTokens?: number;
    temperature?: number;
    topP?: number;
  };
}

interface ConverseResponse {
  output?: {
    message?: {
      role: string;
      content: { text?: string }[];
    };
  };
  stopReason?: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
}

/* ═══════════════════════════════════════════════════════════════
   PUBLIC API
   ═══════════════════════════════════════════════════════════════ */

export interface NovaTextRequest {
  model?: NovaModel;
  system?: string;
  prompt: string;
  maxTokens?: number;
  temperature?: number;
}

export interface NovaMultimodalRequest {
  model?: NovaModel;
  system?: string;
  prompt: string;
  imageBase64: string; // raw base64 (no data: prefix)
  imageFormat?: 'jpeg' | 'png' | 'gif' | 'webp';
  maxTokens?: number;
  temperature?: number;
}

export interface NovaResponse {
  text: string;
  inputTokens: number;
  outputTokens: number;
  stopReason: string;
}

/** Check if Nova credentials are stored (async — reads from AsyncStorage) */
export async function isNovaConfigured(): Promise<boolean> {
  try {
    const creds = await getAwsCredentials();
    return !!(creds?.accessKeyId || creds?.secretAccessKey);
  } catch {
    return false;
  }
}

/** Send a text-only prompt to Amazon Nova */
export async function novaText(req: NovaTextRequest): Promise<NovaResponse> {
  enforceRateLimit();
  const config = await getConfig();
  const modelId = MODEL_IDS[req.model || 'nova-2-lite'];

  const sanitizedPrompt = sanitizePrompt(req.prompt);
  const sanitizedSystem = req.system ? sanitizePrompt(req.system) : undefined;

  const body: ConverseRequest = {
    modelId,
    messages: [
      {
        role: 'user',
        content: [{ text: sanitizedPrompt }],
      },
    ],
    inferenceConfig: {
      maxTokens: Math.min(req.maxTokens ?? 4096, 8192),
      temperature: Math.min(Math.max(req.temperature ?? 0.2, 0), 1),
    },
  };

  if (sanitizedSystem) {
    body.system = [{ text: sanitizedSystem }];
  }

  return callConverse(body, config);
}

/** Send a multimodal (text + image) prompt to Amazon Nova */
export async function novaMultimodal(req: NovaMultimodalRequest): Promise<NovaResponse> {
  enforceRateLimit();
  const config = await getConfig();
  const model = req.model || 'nova-2-lite';
  if (model === 'nova-micro') {
    throw new Error('Nova Micro does not support image input. Use nova-2-lite or nova-pro.');
  }
  const modelId = MODEL_IDS[model];

  const sanitizedPrompt = sanitizePrompt(req.prompt);
  const sanitizedSystem = req.system ? sanitizePrompt(req.system) : undefined;

  // Strip data: prefix if present
  let base64 = req.imageBase64;
  const m = base64.match(/^data:image\/\w+;base64,(.+)$/);
  if (m) base64 = m[1];

  // Validate base64 is not absurdly large (>10MB decoded)
  if (base64.length > 14_000_000) {
    throw new Error('Image too large. Maximum ~10MB.');
  }

  const body: ConverseRequest = {
    modelId,
    messages: [
      {
        role: 'user',
        content: [
          { text: sanitizedPrompt },
          {
            image: {
              format: req.imageFormat || 'jpeg',
              source: { bytes: base64 },
            },
          },
        ],
      },
    ],
    inferenceConfig: {
      maxTokens: Math.min(req.maxTokens ?? 4096, 8192),
      temperature: Math.min(Math.max(req.temperature ?? 0.2, 0), 1),
    },
  };

  if (sanitizedSystem) {
    body.system = [{ text: sanitizedSystem }];
  }

  return callConverse(body, config);
}

/** Internal: call the Bedrock Runtime Converse endpoint */
async function callConverse(body: ConverseRequest, config: NovaConfig): Promise<NovaResponse> {
  const path = `/model/${encodeURIComponent(body.modelId)}/converse`;
  const jsonBody = JSON.stringify(body);

  let url: string;
  let headers: Record<string, string>;

  // Determine if region field contains a custom proxy URL
  const isProxyUrl = config.region.includes('.') && !config.region.match(/^[a-z]{2}-[a-z]+-\d$/);

  if (isProxyUrl) {
    // Custom proxy / gateway mode: send key as both x-api-key and Bearer
    const host = config.region.replace(/\/$/, '');
    const protocol = host.startsWith('http') ? '' : 'https://';
    url = `${protocol}${host}${path}`;
    headers = {
      'Content-Type': 'application/json',
      'x-api-key': config.accessKeyId,
      'Authorization': `Bearer ${config.accessKeyId}`,
    };
  } else if (config.accessKeyId && config.secretAccessKey) {
    // Standard AWS Signature V4 mode (both keys present)
    const host = `bedrock-runtime.${config.region}.amazonaws.com`;
    const signed = await signRequest('POST', host, path, jsonBody, config);
    url = signed.url;
    headers = signed.headers;
  } else {
    // Single key against raw AWS endpoint — this won't work
    throw new Error(
      'AWS Bedrock requires both an Access Key ID and a Secret Access Key for authentication.\n\n' +
      'If you only have a single API key, enter it in the Access Key ID field and put your proxy/gateway URL ' +
      'in the Region field (e.g. "https://my-proxy.example.com").\n\n' +
      'Go to Create → AWS Settings to update your credentials.'
    );
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60000); // 60-second timeout

  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers,
      body: jsonBody,
      signal: controller.signal as any,
    });
    clearTimeout(timeoutId);
  } catch (e: any) {
    clearTimeout(timeoutId);
    if (e.name === 'AbortError') {
      throw new Error('Connection timed out. The AI took too long to respond or the proxy is unreachable.');
    }
    throw new Error(
      'Network error connecting to Amazon Bedrock.\n' +
      'Check your internet connection and AWS region.\n\n' +
      `Details: ${e.message}`
    );
  }

  if (!res.ok) {
    const errText = await res.text();
    if (res.status === 400) {
      throw new Error(
        'Bad request (400). This usually means:\n' +
        '1. The model ID is incorrect or not available in your region\n' +
        '2. The request body is malformed\n' +
        '3. You are using a single API key against AWS Bedrock directly (use both Access Key + Secret Key, or enter a proxy URL in Region)\n\n' +
        `Details: ${errText}`
      );
    }
    if (res.status === 403) {
      throw new Error(
        'Access denied. Check that:\n' +
        '1. Your AWS credentials are correct (AWS Settings screen)\n' +
        '2. You have enabled Amazon Nova model access in the Bedrock console\n' +
        '3. Your IAM user has the bedrock:InvokeModel permission\n\n' +
        `Details: ${errText}`
      );
    }
    if (res.status === 404) {
      throw new Error(
        `Model not found. Make sure you have enabled Nova model access in region ${config.region}.\n\n` +
        `Details: ${errText}`
      );
    }
    if (res.status === 429) {
      throw new Error(
        'Rate limited by Amazon Bedrock. Please wait a moment and try again.'
      );
    }
    throw new Error(`Amazon Bedrock error (${res.status}): ${errText}`);
  }

  const data: ConverseResponse = await res.json();
  const text = data.output?.message?.content?.[0]?.text || '';

  return {
    text,
    inputTokens: data.usage?.inputTokens ?? 0,
    outputTokens: data.usage?.outputTokens ?? 0,
    stopReason: data.stopReason ?? 'unknown',
  };
}
