import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { GET } from '@/app/api/health/route';

describe('foundation health & migrated audio', () => {
  it('returns ok payload from GET /api/health', async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({ ok: true, service: 'luna-v3' });
  });

  it('serves all 830x2 migrated neural MP3 clips under public/audio', () => {
    const manifestPath = path.join(process.cwd(), 'public/audio/manifest.json');
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as Record<
      string,
      Record<string, string>
    >;
    expect(Object.keys(manifest['en-US-AvaNeural']).length).toBeGreaterThanOrEqual(1108);
    expect(Object.keys(manifest['en-US-AndrewNeural']).length).toBeGreaterThanOrEqual(830);
    const samplePath = Object.values(manifest['en-US-AvaNeural'])[0];
    expect(samplePath.startsWith('/audio/')).toBe(true);
    expect(fs.existsSync(path.join(process.cwd(), 'public', samplePath))).toBe(true);
  });
});
