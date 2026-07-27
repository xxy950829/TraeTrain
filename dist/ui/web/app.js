const grid = document.getElementById('grid');
const search = document.getElementById('search');
const badge = document.getElementById('current-badge');
const errorEl = document.getElementById('error');
let skins = [];
let current = null;

async function load() {
  try {
    const res = await fetch('/api/skins');
    const data = await res.json();
    skins = data.skins;
    current = data.current;
    errorEl.classList.add('hidden');
    render();
    renderBadge();
  } catch (e) {
    errorEl.textContent = '加载失败：' + e.message;
    errorEl.classList.remove('hidden');
  }
}

function previewUrl(s) {
  return `/api/skins/${encodeURIComponent(s.id)}/preview`;
}

function gradientOf(s) {
  const colors = (s.colors && s.colors.length >= 2 ? s.colors : ['#333', '#666']).join(',');
  return `linear-gradient(135deg,${colors})`;
}

function previewStyle(s) {
  // 渐变兜底在下，真实背景图在上；图片加载失败时渐变仍可见
  // 注意：url 必须用单引号，避免和 style="..." 属性的双引号冲突截断属性
  const gradient = gradientOf(s);
  if (s.hasPreview) {
    return `background-image:url('${previewUrl(s)}'),${gradient};`
      + 'background-size:cover,auto;background-position:center,center;background-repeat:no-repeat,repeat;';
  }
  return `background:${gradient};`;
}

/** 无背景图皮肤：叠加色卡圆点，直观呈现配色 */
function swatchesHtml(s) {
  if (s.hasPreview || !s.colors || !s.colors.length) return '';
  const dots = s.colors.slice(0, 3)
    .map((c) => `<span class="swatch" style="background:${c}"></span>`)
    .join('');
  return `<div class="swatches">${dots}</div>`;
}

/** 顶部当前皮肤徽标 */
function renderBadge() {
  const s = current ? skins.find((x) => x.id === current) : null;
  const thumb = badge.querySelector('.badge-thumb');
  const name = badge.querySelector('.badge-name');
  if (!s) {
    thumb.style.background = '#8b949e';
    thumb.style.backgroundImage = '';
    name.textContent = '原始外观';
    badge.classList.remove('skinned');
    return;
  }
  if (s.hasPreview) {
    thumb.style.background = gradientOf(s);
    thumb.style.backgroundImage = `url("${previewUrl(s)}")`;
    thumb.style.backgroundSize = 'cover';
    thumb.style.backgroundPosition = 'center';
  } else {
    thumb.style.backgroundImage = '';
    thumb.style.background = gradientOf(s);
  }
  name.textContent = s.name;
  badge.classList.add('skinned');
}

function render() {
  const kw = search.value.trim().toLowerCase();
  const list = skins.filter(
    (s) => !kw || s.name.toLowerCase().includes(kw) || s.id.includes(kw),
  );
  grid.innerHTML = '';
  for (const s of list) {
    const active = s.id === current;
    const card = document.createElement('div');
    card.className = 'card' + (active ? ' active' : '');
    card.innerHTML = `
      <div class="preview">
        <div class="preview-bg" style="${previewStyle(s)}"></div>
        ${swatchesHtml(s)}
        ${active ? '<span class="ribbon">使用中 ✓</span>' : ''}
      </div>
      <div class="info">
        <div class="name">${escapeHtml(s.name)}</div>
        <div class="desc">${escapeHtml(s.description || '')}</div>
        <span class="tag ${s.type}">${s.type}</span>
      </div>
      <button class="apply" data-id="${s.id}" ${active ? 'disabled' : ''}>
        ${active ? '已应用' : '应用'}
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

function escapeHtml(str) {
  return str.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
