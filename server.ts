import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import { build as viteBuild, createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT || 3000);
const ROOT_DIR = path.resolve(process.cwd());

const SOURCE_ALLOWLIST_FILES = [
  'index.html',
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  'vercel.json',
  'metadata.json',
  '.env.example',
  '.gitignore',
  'server.ts',
];

const EXCLUDED_NAMES = new Set([
  'node_modules',
  'dist',
  '.git',
  '.env',
  '.env.local',
  '.DS_Store',
]);

let cachedWebZipBuffer: Buffer | null = null;
let pendingWebBuild: Promise<Buffer> | null = null;

function isConfinedPath(targetPath: string, baseDir: string): boolean {
  const resolved = path.resolve(targetPath);
  return resolved === baseDir || resolved.startsWith(baseDir + path.sep);
}

function addDirectoryToZip(zipFolder: JSZip, dirPath: string, baseDir: string): void {
  if (!isConfinedPath(dirPath, baseDir) || !fs.existsSync(dirPath)) {
    return;
  }

  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    if (EXCLUDED_NAMES.has(entry.name)) {
      continue;
    }
    const fullPath = path.join(dirPath, entry.name);
    if (!isConfinedPath(fullPath, baseDir)) {
      continue;
    }
    const stat = fs.lstatSync(fullPath);
    if (stat.isSymbolicLink()) {
      continue;
    }
    if (stat.isDirectory()) {
      const childZip = zipFolder.folder(entry.name);
      if (childZip) {
        addDirectoryToZip(childZip, fullPath, baseDir);
      }
    } else if (stat.isFile()) {
      zipFolder.file(entry.name, fs.readFileSync(fullPath));
    }
  }
}

async function buildWebDeployZip(): Promise<Buffer> {
  if (cachedWebZipBuffer) {
    return cachedWebZipBuffer;
  }
  if (pendingWebBuild) {
    return pendingWebBuild;
  }

  pendingWebBuild = (async () => {
    const tmpOutDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chaekmaru-web-'));
    try {
      await viteBuild({
        root: ROOT_DIR,
        base: './',
        logLevel: 'silent',
        build: {
          outDir: tmpOutDir,
          emptyOutDir: true,
        },
      });

      const srcAssetsDir = path.join(ROOT_DIR, 'src', 'assets');
      const targetAssetsDir = path.join(tmpOutDir, 'src', 'assets');
      if (fs.existsSync(srcAssetsDir)) {
        fs.cpSync(srcAssetsDir, targetAssetsDir, { recursive: true, force: true });
      }

      const zip = new JSZip();
      addDirectoryToZip(zip, tmpOutDir, tmpOutDir);

      const guideText = [
        '김현 · 책마루 선생님 한 장 소개 페이지 (웹서버 배포용 파일)',
        '============================================================',
        '',
        '1. 이 압축파일의 압축을 풀면 index.html, assets 폴더, src 폴더가 들어 있습니다.',
        '2. 압축을 푼 폴더 안의 모든 파일과 하위 폴더를 웹서버(카페24, 닷홈, Nginx, Apache, Netlify, GitHub Pages 등)의 웹 루트 또는 원하는 폴더에 그대로 올려 주세요.',
        '3. 모든 경로가 상대경로(./)로 설정되어 있어 루트 주소와 하위 폴더 주소 모두에서 정상 동작합니다.',
        '',
      ].join('\n');
      zip.file('웹서버_업로드_안내.txt', guideText);

      const buffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
      });

      cachedWebZipBuffer = buffer;
      return buffer;
    } finally {
      fs.rmSync(tmpOutDir, { recursive: true, force: true });
      pendingWebBuild = null;
    }
  })();

  return pendingWebBuild;
}

async function buildSourceZip(): Promise<Buffer> {
  const zip = new JSZip();

  for (const relFile of SOURCE_ALLOWLIST_FILES) {
    const fullPath = path.join(ROOT_DIR, relFile);
    if (!isConfinedPath(fullPath, ROOT_DIR) || !fs.existsSync(fullPath)) {
      continue;
    }
    const stat = fs.lstatSync(fullPath);
    if (!stat.isSymbolicLink() && stat.isFile()) {
      zip.file(relFile, fs.readFileSync(fullPath));
    }
  }

  const srcDir = path.join(ROOT_DIR, 'src');
  const srcFolder = zip.folder('src');
  if (srcFolder && fs.existsSync(srcDir)) {
    addDirectoryToZip(srcFolder, srcDir, ROOT_DIR);
  }

  const readmeText = [
    '김현 · 책마루 선생님 한 장 소개 페이지 (전체 소스코드)',
    '====================================================',
    '',
    '직접 수정하거나 빌드하려면 Node.js(v20 이상 권장) 환경에서 아래 명령을 실행하세요.',
    '',
    '1. 의존성 설치: npm install',
    '2. 개발 서버 실행: npm run dev',
    '3. 웹서버 배포용 정적 파일 생성: npm run build  (생성된 dist 폴더를 웹서버에 업로드)',
    '',
  ].join('\n');
  zip.file('개발_실행_안내.txt', readmeText);

  return zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

async function startServer(): Promise<void> {
  const app = express();

  app.get('/api/download-project', async (req: Request, res: Response) => {
    const rawMode = typeof req.query.mode === 'string' ? req.query.mode : 'web';
    const mode = rawMode === 'source' ? 'source' : rawMode === 'web' ? 'web' : null;

    if (!mode) {
      res.status(400).json({ error: '지원하지 않는 다운로드 형식입니다.' });
      return;
    }

    try {
      const zipBuffer =
        mode === 'web' ? await buildWebDeployZip() : await buildSourceZip();
      const filename =
        mode === 'web' ? 'chaekmaru-web-deploy.zip' : 'chaekmaru-source-code.zip';

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', String(zipBuffer.length));
      res.status(200).send(zipBuffer);
    } catch {
      res.status(500).json({ error: '압축파일을 만드는 중 문제가 발생했습니다.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
