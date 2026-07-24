const grid = document.getElementById('grid');
const status = document.getElementById('status');
const search = document.getElementById('search');
let skins = [];
let current = null;

async function load() {
  try {
    const res = await fetch('/api/skins');
    const data = await res.json();
    skins = data.skins;
    current = data.current;
    render();
    status.textContent = current
      ? `当前皮肤：${nameOf(current)}`
      : '当前：原始外观（未应用皮肤）';
  } catch (e) {
    status.textContent = '加载失败：' + e.message;
  }
}

function previewStyle(s) {
  // 渐变兜底在下，真实背景图在上；图片加载失败时渐变仍可见
  const colors = (s.colors && s.colors.length >= 2 ? s.colors : ['#333', '#666']).join(',');
  const gradient = `linear-gradient(135deg,${colors})`;
  if (s.hasPreview) {
    return `background-image:url("/api/skins/${encodeURIComponent(s.id)}/preview"),${gradient};`
      + 'background-size:cover,auto;background-position:center,center;background-repeat:no-repeat,repeat;';
  }
  return `background:${gradient};`;
}

function render() {
  const kw = search.value.trim().toLowerCase();
  const list = skins.filter(
    (s) => !kw || s.name.toLowerCase().includes(kw) || s.id.includes(kw),
  );
  grid.innerHTML = '';
  for (const s of list) {
    const card = document.createElement('div');
    card.className = 'card' + (s.id === current ? ' active' : '');
    card.innerHTML = `
      <div class="preview" style="${previewStyle(s)}"></div>
      <div class="info">
        <div class="name">${escapeHtml(s.name)}</div>
        <div class="desc">${escapeHtml(s.description || '')}</div>
        <span class="tag ${s.type}">${s.type}</span>
      </div>
      <button class="apply" data-id="${s.id}" ${s.id === current ? 'disabled' : ''}>
        ${s.id === current ? '已应用' : '应用'}
      </button>`;
    grid.appendChild(card);
  }
  grid.querySelectorAll('.apply').forEach((btn) => {
    btn.onclick = async () => {
      const id = btn.dataset.id;
      btn.disabled = true;
      btn.textContent = '应用中...';
      try {
        const res = await fetch('/api/apply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id }),
        });
        const data = await res.json();
        if (!data.ok) {
          alert(data.error || '应用失败');
        }
      } catch (e) {
        alert('请求失败：' + e.message);
      }
      await load();
    };
  });
}

document.getElementById('restore-btn').onclick = async () => {
  try {
    const res = await fetch('/api/restore', { method: 'POST' });
    const data = await res.json();
    if (!data.ok) alert(data.error || '还原失败');
  } catch (e) {
    alert('请求失败：' + e.message);
  }
  await load();
};

search.oninput = render;
load();

function nameOf(id) {
  const s = skins.find((x) => x.id === id);
  return s ? s.name : id;
}
function escapeHtml(str) {
  return str.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
