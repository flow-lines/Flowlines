import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const SUPABASE_SETUP_SQL = `-- Run once in Supabase -> SQL Editor
CREATE TABLE IF NOT EXISTS flowlines_store (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS flowlines_uploads (
  id TEXT PRIMARY KEY,
  stored_file_name TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  content_base64 TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE flowlines_store ENABLE ROW LEVEL SECURITY;
ALTER TABLE flowlines_uploads ENABLE ROW LEVEL SECURITY;`;

export interface SupabaseStatus {
  configured: boolean;
  connected: boolean;
  tablesReady: boolean;
  projectHost: string | null;
  lastError: string | null;
}

function isValidEnvValue(val: string | undefined): val is string {
  return Boolean(val && typeof val === 'string' && val.trim() && !val.trim().startsWith('MY_'));
}

export class SupabasePersistenceAdapter {
  private client: SupabaseClient | null = null;
  private configured = false;
  private connected = false;
  private tablesReady = false;
  private projectHost: string | null = null;
  private lastError: string | null = null;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(env: Record<string, string | undefined> = process.env) {
    const rawUrl = env.SUPABASE_URL;
    const rawKey = isValidEnvValue(env.SUPABASE_SECRET_KEY)
      ? env.SUPABASE_SECRET_KEY
      : env.SUPABASE_SERVICE_ROLE_KEY;
    if (isValidEnvValue(rawUrl) && isValidEnvValue(rawKey)) {
      const trimmedKey = rawKey.trim();
      if (trimmedKey.startsWith('sb_publishable_')) {
        this.lastError =
          'Publishable key cannot write protected tables; use the Secret key (sb_secret_...) instead.';
        return;
      }
      try {
        const parsed = new URL(rawUrl.trim());
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          this.projectHost = parsed.host;
          this.client = createClient(rawUrl.trim(), trimmedKey, {
            auth: {
              persistSession: false,
              autoRefreshToken: false,
            },
          });
          this.configured = true;
        }
      } catch (err: any) {
        this.lastError = err?.message || 'Invalid SUPABASE_URL';
      }
    }
  }

  getStatus(): SupabaseStatus {
    return {
      configured: this.configured,
      connected: this.connected,
      tablesReady: this.tablesReady,
      projectHost: this.projectHost,
      lastError: this.lastError,
    };
  }

  async loadState<T>(): Promise<T | null> {
    if (!this.client) return null;
    try {
      const { data, error } = await this.client
        .from('flowlines_store')
        .select('data')
        .eq('id', 'state_v1')
        .maybeSingle();

      if (error) {
        this.lastError = error.message;
        this.connected = false;
        this.tablesReady = false;
        return null;
      }

      this.connected = true;
      this.tablesReady = true;
      this.lastError = null;
      return (data?.data as T) || null;
    } catch (err: any) {
      this.lastError = err?.message || 'Supabase connection failed';
      this.connected = false;
      return null;
    }
  }

  saveState<T>(state: T): Promise<boolean> {
    if (!this.client) return Promise.resolve(false);
    const task = async () => {
      try {
        const { error } = await this.client!.from('flowlines_store').upsert(
          {
            id: 'state_v1',
            data: state,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        );
        if (error) {
          this.lastError = error.message;
          this.tablesReady = false;
          return false;
        }
        this.connected = true;
        this.tablesReady = true;
        this.lastError = null;
        return true;
      } catch (err: any) {
        this.lastError = err?.message || 'Supabase write failed';
        return false;
      }
    };

    const queued = this.writeQueue.then(task, task);
    this.writeQueue = queued.then(
      () => undefined,
      () => undefined
    );
    return queued;
  }

  async saveUpload(params: {
    id: string;
    storedFileName: string;
    fileName: string;
    fileType: string;
    fileSize: number;
    buffer: Buffer;
  }): Promise<boolean> {
    if (!this.client) return false;
    try {
      const { error } = await this.client.from('flowlines_uploads').upsert(
        {
          id: params.id,
          stored_file_name: params.storedFileName,
          file_name: params.fileName,
          file_type: params.fileType,
          file_size: params.fileSize,
          content_base64: params.buffer.toString('base64'),
        },
        { onConflict: 'id' }
      );
      if (error) {
        this.lastError = error.message;
        return false;
      }
      return true;
    } catch (err: any) {
      this.lastError = err?.message || 'Supabase upload save failed';
      return false;
    }
  }

  async loadUpload(id: string): Promise<{
    fileName: string;
    fileType: string;
    buffer: Buffer;
  } | null> {
    if (!this.client) return null;
    try {
      const { data, error } = await this.client
        .from('flowlines_uploads')
        .select('file_name, file_type, content_base64')
        .eq('id', id)
        .maybeSingle();
      if (error || !data?.content_base64) return null;
      return {
        fileName: String(data.file_name || 'attachment'),
        fileType: String(data.file_type || 'application/octet-stream'),
        buffer: Buffer.from(String(data.content_base64), 'base64'),
      };
    } catch {
      return null;
    }
  }
}
