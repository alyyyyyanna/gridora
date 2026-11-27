/**
 * The page framework. Each screen names the route it lives on and the
 * existing source files that belong on that screen. Page content stays
 * in the HTML files until you give instructions for that page.
 */
export interface SitePage {
  id: string
  title: string
  path: string | null
  note: string
  figma: string | null
  sources: readonly string[]
  status: 'ready' | 'waiting'
}

export const SITE_PAGES: readonly SitePage[] = [
  {
    id: 'account',
    title: 'Create an account',
    path: '/',
    note: 'Opens on the Gridora mark, then moves into the sign-up form. This is the only screen drawn in Figma.',
    figma: 'Auth',
    sources: ['web/index.html', 'src/accounts/service.ts', 'src/server/pages.ts'],
    status: 'ready',
  },
  {
    id: 'google',
    title: 'Continue with Google',
    path: '/continue/google',
    note: 'Same kind of account as email. The app does not call Google.',
    figma: null,
    sources: ['web/google.html', 'src/accounts/service.ts'],
    status: 'ready',
  },
  {
    id: 'play',
    title: 'Play',
    path: '/play',
    note: 'The board is not drawn yet. These files are the rules, the timer, and the save.',
    figma: null,
    sources: [
      'web/play.html',
      'src/generate.ts',
      'src/catalog.ts',
      'src/pack.ts',
      'src/engine/session.ts',
      'src/engine/marks.ts',
      'src/engine/hint.ts',
      'src/engine/save.ts',
      'src/engine/share.ts',
      'src/puzzles/classic.ts',
      'src/puzzles/diagonal.ts',
      'src/puzzles/killer.ts',
      'src/puzzles/samurai.ts',
      'src/puzzles/arrow.ts',
      'src/puzzles/thermo.ts',
    ],
    status: 'ready',
  },
  {
    id: 'terms',
    title: 'Terms of Service',
    path: '/terms',
    note: 'Linked from the account screen.',
    figma: null,
    sources: ['web/terms.html'],
    status: 'ready',
  },
  {
    id: 'privacy',
    title: 'Privacy Policy',
    path: '/privacy',
    note: 'Linked from the account screen.',
    figma: null,
    sources: ['web/privacy.html'],
    status: 'ready',
  },
  {
    id: 'leaderboard',
    title: 'Leaderboard',
    path: null,
    note: 'Types only. Waiting for your instructions before this becomes a page.',
    figma: null,
    sources: ['src/future/extensions.ts'],
    status: 'waiting',
  },
  {
    id: 'print',
    title: 'Print',
    path: null,
    note: 'Types only. Waiting for your instructions before this becomes a page.',
    figma: null,
    sources: ['src/future/extensions.ts'],
    status: 'waiting',
  },
]

export function withFramework(html: string): string {
  let next = html
  if (!next.includes('name="view-transition"')) {
    next = next.replace('<head>', '<head>\n  <meta name="view-transition" content="same-origin">')
  }
  if (!next.includes('/framework.css')) {
    if (next.includes('href="/site.css">')) {
      next = next.replace('href="/site.css">', 'href="/site.css">\n  <link rel="stylesheet" href="/framework.css">')
    } else {
      next = next.replace('</head>', '  <link rel="stylesheet" href="/framework.css">\n</head>')
    }
  }
  return next
}

export function withLaunch(html: string): string {
  return html.replace('<!--pages-->', `<!--pages-->${pageList()}`)
}

function pageList(): string {
  return `<ol class="pages">${SITE_PAGES.map(pageCard).join('')}</ol>`
}

function pageCard(page: SitePage): string {
  const kicker = page.figma ? `Figma · ${page.figma}` : page.status === 'waiting' ? 'Waiting' : 'In the project'
  const where = page.path ? page.path : 'No route yet'
  const files = page.sources.map((source) => `<li><code>${escapeHtml(source)}</code></li>`).join('')
  const body = `<p class="page-kicker">${escapeHtml(kicker)}</p>
        <h2>${escapeHtml(page.title)}</h2>
        <p class="page-where">${escapeHtml(where)}</p>
        <p class="page-note">${escapeHtml(page.note)}</p>
        <ul class="page-files">${files}</ul>`

  if (!page.path) {
    return `<li><article class="page-card page-card-wait">${body}</article></li>`
  }

  return `<li><a class="page-card" href="${escapeHtml(page.path)}">${body}</a></li>`
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}