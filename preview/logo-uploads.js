import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const limit = 5 * 1024 * 1024;
const folder = 'rihanna-preview-media';

function imageExtension(bytes) {
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png';
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'jpg';
  if (['GIF87a', 'GIF89a'].includes(bytes.toString('ascii', 0, 6))) return 'gif';
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'webp';
}

export function previewLogoUploads() {
  return {
    name: 'rihanna-preview-logo-uploads',
    apply: 'serve',
    config: () => ({ server: { watch: { ignored: ['**/rihanna-preview-media', '**/rihanna-preview-media/**'] } } }),
    configureServer(server) {
      server.middlewares.use('/__rihanna_preview/logo', async (req, res, next) => {
        if (req.method !== 'POST') return next();
        const reply = (code, data) => {
          res.writeHead(code, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ status: code, success: code === 200, data }));
        };
        const origins = ['http://' + req.headers.host, 'https://' + req.headers.host];
        if (req.headers['x-rihanna-preview'] !== 'logo' || !origins.includes(req.headers.origin)) return reply(403, {});
        try {
          const parts = [];
          let size = 0;
          for await (const part of req) {
            size += part.length;
            if (size > limit) return reply(413, { message: 'Maximum image size is 5 MiB.' });
            parts.push(part);
          }
          const bytes = Buffer.concat(parts);
          const extension = imageExtension(bytes);
          if (!extension) return reply(415, { message: 'Choose a PNG, JPEG, GIF or WebP image.' });
          const name = createHash('sha256').update(bytes).digest('hex') + '.' + extension;
          const destination = join(server.config.root, folder);
          await mkdir(destination, { recursive: true });
          await writeFile(join(destination, name), bytes);
          return reply(200, { url: '/' + folder + '/' + name });
        } catch (error) {
          next(error);
        }
      });
    },
  };
}
