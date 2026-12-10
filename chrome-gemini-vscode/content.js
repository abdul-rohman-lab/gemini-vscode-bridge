function insertToGemini(text) {
  const inputBox = document.querySelector(
    'div.ql-editor[contenteditable="true"], rich-textarea div[contenteditable="true"]'
  );
  if (inputBox) {
    inputBox.focus();
    document.execCommand('insertText', false, text);
    return true;
  }
  navigator.clipboard.writeText(text);
  alert('Konteks berhasil disalin ke clipboard! Tekan Ctrl+V di kolom chat.');
  return false;
}

async function fetchAndInject(mode, btn, originalLabel) {
  btn.innerText = '⏳...';
  try {
    const endpoint =
      mode === 'all'
        ? 'http://127.0.0.1:54321/context?mode=all'
        : 'http://127.0.0.1:54321/context';

    const res = await fetch(endpoint);
    const data = await res.json();
    let prompt = '';

    if (mode === 'active') {
      if (!data.activeFile) {
        alert('Tidak ada file aktif (atau file diblokir karena sensitif).');
        btn.innerText = originalLabel;
        return;
      }
      const label = data.activeFile.isSelection ? 'Potongan kode' : 'File aktif';
      prompt = `${label} \`${data.activeFile.path}\`:\n\`\`\`${data.activeFile.language}\n${data.activeFile.code}\n\`\`\`\n\n`;
    }

    if (mode === 'tabs' || mode === 'tree_tabs') {
      if (mode === 'tree_tabs') {
        prompt += `Struktur Folder Project:\n\`\`\`text\n${data.folderTree}\`\`\`\n\n`;
      }
      if (!data.openFiles || data.openFiles.length === 0) {
        alert('Tidak ada tab file yang terbuka di VS Code.');
        btn.innerText = originalLabel;
        return;
      }
      prompt += `File yang sedang terbuka (${data.openFiles.length} file):\n\n`;
      for (const f of data.openFiles) {
        prompt += `### \`${f.path}\`\n\`\`\`${f.language}\n${f.code}\n\`\`\`\n\n`;
      }
    }

    if (mode === 'all') {
      if (!data.allFiles || data.allFiles.length === 0) {
        alert('Tidak ada folder workspace yang terbuka di VS Code. Gunakan File -> Open Folder terlebih dahulu.');
        btn.innerText = originalLabel;
        return;
      }
      prompt += `Struktur Folder Project:\n\`\`\`text\n${data.folderTree}\`\`\`\n\n`;
      prompt += `Seluruh File Kode Project (${data.allFiles.length} file):\n\n`;
      for (const f of data.allFiles) {
        prompt += `### \`${f.path}\`\n\`\`\`${f.language}\n${f.code}\n\`\`\`\n\n`;
      }
    }

    insertToGemini(prompt);
    btn.innerText = '✅';
    setTimeout(() => (btn.innerText = originalLabel), 1200);
  } catch (err) {
    alert('Gagal terhubung ke VS Code. Pastikan VS Code terbuka.');
    btn.innerText = originalLabel;
  }
}

function createToolbar() {
  if (document.getElementById('vscode-gemini-toolbar')) return;

  const bar = document.createElement('div');
  bar.id = 'vscode-gemini-toolbar';
  Object.assign(bar.style, {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    zIndex: '9999',
    display: 'flex',
    gap: '6px',
    padding: '6px',
    backgroundColor: '#1e1f20',
    border: '1px solid #444746',
    borderRadius: '24px',
    boxShadow: '0 4px 14px rgba(0,0,0,0.35)'
  });

  const buttons = [
    { label: '📄 File Aktif', mode: 'active' },
    { label: '📑 Semua Tab', mode: 'tabs' },
    { label: '🗂️ Tree + Tab', mode: 'tree_tabs' },
    { label: '📦 Full Project', mode: 'all' }
  ];

  buttons.forEach(({ label, mode }) => {
    const btn = document.createElement('button');
    btn.innerText = label;
    Object.assign(btn.style, {
      padding: '6px 12px',
      backgroundColor: mode === 'all' ? '#1a73e8' : '#2d2f31',
      color: '#e3e3e3',
      border: 'none',
      borderRadius: '18px',
      fontSize: '12px',
      fontWeight: '600',
      cursor: 'pointer'
    });
    btn.addEventListener('click', () => fetchAndInject(mode, btn, label));
    bar.appendChild(btn);
  });

  document.body.appendChild(bar);
}

setInterval(createToolbar, 2000);
