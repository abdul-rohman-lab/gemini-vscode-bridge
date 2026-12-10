const vscode = require('vscode');
const http = require('http');
const path = require('path');

let server;

const IGNORED_DIRS = new Set([
  'node_modules', '.git', '.next', 'dist', 'build',
  '__pycache__', '.venv', 'venv', '.dart_tool', 'vendor',
  '.idea', '.vscode', 'coverage', 'screenshots'
]);

const ALLOWED_EXTENSIONS = new Set([
  'py', 'js', 'jsx', 'ts', 'tsx', 'html', 'css', 'scss',
  'json', 'md', 'sql', 'php', 'java', 'kt', 'dart', 'go',
  'rs', 'c', 'cpp', 'h', 'cs', 'rb', 'swift', 'yaml', 'yml',
  'xml', 'sh', 'bat', 'ps1', 'txt', 'toml', 'ini'
]);

function isSensitiveFile(fileName) {
  const lower = fileName.toLowerCase();
  return (
    lower === '.env' ||
    lower.startsWith('.env.') ||
    lower.endsWith('.pem') ||
    lower.endsWith('.key') ||
    lower.includes('secret') ||
    lower.includes('credential')
  );
}

// Membuat teks struktur folder (tree) dari workspace lokal maupun remote
async function buildFolderTree(dirUri, prefix = '', depth = 0, maxDepth = 4) {
  if (depth >= maxDepth) return '';
  let entries;
  try {
    entries = await vscode.workspace.fs.readDirectory(dirUri);
  } catch {
    return '';
  }

  entries.sort((a, b) => {
    if (a[1] !== b[1]) return b[1] - a[1];
    return a[0].localeCompare(b[0]);
  });

  const filtered = entries.filter(([name]) => !IGNORED_DIRS.has(name));
  let treeStr = '';

  for (let i = 0; i < filtered.length; i++) {
    const [name, type] = filtered[i];
    const isLast = i === filtered.length - 1;
    const connector = isLast ? '└── ' : '├── ';
    const childPrefix = isLast ? '    ' : '│   ';
    const isDir = type === vscode.FileType.Directory;

    treeStr += `${prefix}${connector}${name}${isDir ? '/' : ''}\n`;

    if (isDir) {
      const subUri = vscode.Uri.joinPath(dirUri, name);
      treeStr += await buildFolderTree(subUri, prefix + childPrefix, depth + 1, maxDepth);
    }
  }
  return treeStr;
}

// Membaca semua file yang sedang terbuka di tab VS Code (lokal & remote)
async function getOpenTabFiles() {
  const files = [];
  const seenUris = new Set();

  for (const group of vscode.window.tabGroups.all) {
    for (const tab of group.tabs) {
      if (tab.input instanceof vscode.TabInputText) {
        const uri = tab.input.uri;
        if (uri.scheme !== 'file' && uri.scheme !== 'vscode-remote') continue;

        const uriKey = uri.toString();
        if (seenUris.has(uriKey)) continue;
        seenUris.add(uriKey);

        const baseName = path.posix.basename(uri.path);
        if (isSensitiveFile(baseName)) continue;

        try {
          const bytes = await vscode.workspace.fs.readFile(uri);
          const relPath = vscode.workspace.asRelativePath(uri, false).replace(/\\/g, '/');
          const ext = path.posix.extname(uri.path).replace('.', '') || 'txt';

          files.push({
            path: relPath,
            language: ext,
            code: Buffer.from(bytes).toString('utf8')
          });
        } catch {
          // Lewati file yang tidak bisa dibaca
        }
      }
    }
  }
  return files;
}

// Memindai seluruh file kode di dalam folder workspace (lokal & remote)
async function getAllWorkspaceFiles() {
  if (!vscode.workspace.workspaceFolders || vscode.workspace.workspaceFolders.length === 0) {
    return [];
  }

  const excludePattern = `**/{${Array.from(IGNORED_DIRS).join(',')}}/**`;
  const uris = await vscode.workspace.findFiles('**/*', excludePattern);

  uris.sort((a, b) => a.path.localeCompare(b.path));

  const files = [];

  for (const uri of uris) {
    const baseName = path.posix.basename(uri.path);
    if (isSensitiveFile(baseName)) continue;

    const ext = path.posix.extname(uri.path).replace('.', '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) continue;

    try {
      const bytes = await vscode.workspace.fs.readFile(uri);
      const relPath = vscode.workspace.asRelativePath(uri, false).replace(/\\/g, '/');

      files.push({
        path: relPath,
        language: ext || 'txt',
        code: Buffer.from(bytes).toString('utf8')
      });
    } catch {
      // Lewati file gagal baca
    }
  }

  return files;
}

function activate(context) {
  server = http.createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    if (req.url.startsWith('/context')) {
      const workspaceFolders = vscode.workspace.workspaceFolders;
      const rootUri = workspaceFolders ? workspaceFolders[0].uri : null;
      const rootName = workspaceFolders ? workspaceFolders[0].name : 'Workspace';

      // 1. File aktif
      const editor = vscode.window.activeTextEditor;
      let activeFile = null;
      if (editor) {
        const doc = editor.document;
        const baseName = path.posix.basename(doc.uri.path);
        if (!isSensitiveFile(baseName)) {
          const selectedText = doc.getText(editor.selection);
          const relPath = vscode.workspace.asRelativePath(doc.uri, false).replace(/\\/g, '/');

          activeFile = {
            path: relPath,
            language: doc.languageId,
            isSelection: selectedText.length > 0,
            code: selectedText.length > 0 ? selectedText : doc.getText()
          };
        }
      }

      // 2. Struktur folder
      const folderTree = rootUri
        ? `${rootName}/\n` + (await buildFolderTree(rootUri))
        : 'Tidak ada folder workspace yang terbuka.';

      // 3. Semua tab terbuka
      const openFiles = await getOpenTabFiles();

      // 4. Seluruh file kode di workspace (jika diminta mode=all)
      const isScanAll = req.url.includes('mode=all');
      const allFiles = isScanAll ? await getAllWorkspaceFiles() : [];

      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          activeFile,
          folderTree,
          openFiles,
          allFiles
        })
      );
    } else {
      res.writeHead(404);
      res.end();
    }
  });

  server.listen(54321, '127.0.0.1', () => {
    console.log('VS Code Gemini Bridge (Local + Remote SSH) aktif di port 54321');
  });
}

function deactivate() {
  if (server) server.close();
}

module.exports = { activate, deactivate };
