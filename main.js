const root = document.documentElement;
const theme = document.querySelector('#theme');
const papers = document.querySelector('#papers');
const dialog = document.querySelector('dialog');
const citation = dialog.querySelector('pre');
const statusText = dialog.querySelector('[role="status"]');

function setTheme(dark) {
  root.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  theme.querySelector('use').setAttribute('href', dark ? '#sun' : '#moon');
}

setTheme(root.dataset.theme === 'dark');
theme.addEventListener('click', () => {
  setTheme(root.dataset.theme !== 'dark');
  try { localStorage.setItem('theme', root.dataset.theme); } catch { /* Session only */ }
});

const cvStatus = document.querySelector('#cv-status');
document.querySelectorAll('.cv-links a').forEach(link => {
  link.addEventListener('click', async event => {
    event.preventDefault();
    cvStatus.textContent = '';
    const chinese = link.hreflang === 'zh-CN';
    cvStatus.lang = link.hreflang;
    try {
      const response = await fetch(link.href, { method: 'HEAD', cache: 'no-store' });
      if (response.ok && response.headers.get('content-type')?.includes('application/pdf')) {
        location.assign(link.href);
        return;
      }
    } catch { /* Direct file previews may block requests to local PDFs. */ }
    cvStatus.textContent = chinese ? '中文简历暂未提供。' : 'English CV coming soon.';
  });
});

function bibtex(paper) {
  const family = paper.authors[0].split(' ').at(-1).toLowerCase();
  const key = family + paper.year + paper.id.replaceAll('-', '');
  const fields = {
    title: '{' + paper.title + '}',
    author: paper.authors.join(' and '),
    [paper.type === 'article' ? 'journal' : 'booktitle']: paper.venue,
    publisher: paper.publisher,
    year: paper.year,
    volume: paper.volume,
    pages: paper.pages,
    doi: paper.doi
  };
  const entries = Object.entries(fields).filter(([,v]) => v)
    .map(([k,v]) => `  ${k} = {${v}}`);
  return `@${paper.type}{${key},\n${entries.join(',\n')}\n}`;
}

function showCitation(paper) {
  citation.textContent = bibtex(paper);
  statusText.textContent = '';
  dialog.showModal();
}

document.querySelector('#copy-citation').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(citation.textContent);
    statusText.textContent = 'Copied to clipboard';
  } catch {
    window.getSelection().selectAllChildren(citation);
    statusText.textContent = 'Text selected. Use your device’s copy command.';
  }
});
document.querySelector('#close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => {
  if (e.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (e.clientX < rect.left || e.clientX > rect.right ||
      e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
});

function icon(id) {
  return `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
}

function publication(paper) {
  const item = document.createElement('article');
  item.id = paper.id;
  const link = paper.paperUrl || 'https://doi.org/' + paper.doi;
  const authors = paper.authors.map((name, i) => {
    const label = name === 'Haodi Zhang' ? `<strong>${name}</strong>` : name;
    const equal = i < paper.equal ? '<abbr title="Equal contribution">*</abbr>' : '';
    return `<span>${label}${equal}</span>`;
  });
  const resources = [
    ['Paper', link], ['Website', paper.website], ['Code', paper.code, paper.codeTitle]
  ].filter(([,url]) => url).map(([label,url,title]) =>
    `<a href="${url}"${title ? ` title="${title}"` : ''}>${icon(label.toLowerCase())}${label}</a>`);
  const award = paper.award
    ? `<a class="prize" href="${paper.award.url}">${icon('award')}${paper.award.name}</a>`
    : '';
  item.innerHTML = `
    <h3><a href="${link}">${paper.title}</a>&nbsp;<span class="venue" title="${paper.venue}">${paper.short} ${paper.year}</span></h3>
    <p class="authors">${authors.join(', ')}</p>
    ${award}
    <div class="resources">
      ${resources.join('')}
      <button type="button" aria-haspopup="dialog">${icon('quote')}BibTeX</button>
    </div>`;
  item.querySelector('button').addEventListener('click', () => showCitation(paper));
  return item;
}

papers.replaceChildren(...publications.map(publication));
