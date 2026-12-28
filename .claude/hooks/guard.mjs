// Garde-fous du projet (D-P10). Exit 2 = action bloquée, le message est renvoyé à Claude.
// Logique « interdit sauf liste blanche » : un filtre texte ne peut pas tout prévoir,
// d'où la seconde couche permissions.deny dans settings.json.

const ENV_NAMES = ['.env', '.env.local', '.env.production', '.env.development', '.env.test']

const block = (msg) => {
  console.error(`BLOQUÉ par le garde-fou TablePulse : ${msg}`)
  process.exit(2)
}

const normalizeBase = (p) => {
  let name = String(p).replace(/\\/g, '/').split('/').pop() ?? ''
  const colon = name.indexOf(':')
  if (colon !== -1) name = name.slice(0, colon)
  return name.replace(/[. ]+$/, '').toLowerCase()
}

const isEnvName = (name) => /^\.env(\..+)?$/.test(name) && name !== '.env.example'

const globToRegex = (g) =>
  new RegExp(
    '^' +
      g
        .toLowerCase()
        .replace(/[.+^${}()|\\]/g, '\\$&')
        .replace(/\*\*/g, '\u0000')
        .replace(/\*/g, '[^/]*')
        .replace(/\?/g, '[^/]')
        .replace(/\u0000/g, '.*') +
      '$',
  )

// a{b,c}d → [abd, acd] (récursif, borné pour éviter l'explosion combinatoire)
const expandBraces = (s, depth = 0) => {
  const m = s.match(/\{([^{}]*)\}/)
  if (!m || depth > 6) return [s]
  return m[1].split(',').flatMap((alt) => expandBraces(s.replace(m[0], alt), depth + 1))
}

const ENV_CANDIDATES = [...ENV_NAMES, '.env.staging', '.env.a', '.env.prod.local']

// strictLeadingDot : en shell, * et ? ne capturent pas un point initial (pas de dotglob).
const globHitsEnv = (g, strictLeadingDot = false) =>
  expandBraces(String(g)).some((variant) => {
    const base = normalizeBase(variant)
    if (!/[*?[]/.test(base)) return isEnvName(base)
    if (strictLeadingDot && !base.startsWith('.')) return false
    try {
      const re = globToRegex(base)
      return ENV_CANDIDATES.some((n) => re.test(n))
    } catch {
      return true
    }
  })

// Retire guillemets et échappements : ".e""nv" et .e\nv redeviennent .env.
const unquoteShell = (s) => s.replace(/\\(.)/g, '$1').replace(/["']/g, '')

const touchesEnv = (value, shell = false) => {
  if (!value) return false
  const variants = [String(value)]
  if (shell) variants.push(unquoteShell(String(value)))
  return variants.some(
    (v) =>
      /(^|[^\w.-])\.env(?![\w-])(?!\.example(?![\w.-]))/i.test(v) ||
      v.split(shell ? /[\s=;|&<>()`$]+/ : /[\s=,;|&<>()`$]+/).some((tok) => /[*?[{]/.test(tok) && globHitsEnv(tok, shell)),
  )
}

const VERCEL_ALLOWED = /^(--version|-v|help|--help|whoami|ls|list|inspect|logs)(\s|$)/
const SUPABASE_ALLOWED = /^(--version|-v|help|--help|init|start|stop|status|test|migration\s+new|gen\s+types\b.*--local)(\s|$)/
const CLI_WORD = /(^|[\s;&|(){}`$=])["']?(?:[^\s"';&|(){}`]*[\\/])?(vercel|vc|supabase)(@[\w.^~-]+)?(\.cmd|\.exe)?["']?(?=[\s;&|(){}`]|$)/gi
// Second filet, indépendant du découpage : motifs dangereux n'importe où dans la ligne.
const ANYWHERE_DENY = [
  /\b(vercel|vc)\b[^\n]*(--prod\b|\bdeploy\b|\bpromote\b|\brollback\b|\balias\b|\benv\s+(add|rm|pull)\b)/i,
  /\bsupabase\b[^\n]*\b(db\s+(push|reset\s+--linked)|link|projects\s+create|functions\s+deploy|secrets\s+set)\b/i,
]

const checkShell = (cmd) => {
  const joined = cmd.replace(/\\\r?\n/g, ' ').replace(/`\r?\n/g, ' ')
  if (touchesEnv(joined, true)) block('accès aux fichiers .env interdit : les secrets ne passent jamais par Claude.')
  const plain = unquoteShell(joined)
  for (const re of ANYWHERE_DENY) {
    if (re.test(joined) || re.test(plain)) block('commande de déploiement ou de base distante interdite sans accord du fondateur.')
  }
  // Fail closed : chaque invocation en position de commande doit être dans la liste blanche.
  for (const source of new Set([joined, plain])) {
    for (const m of source.matchAll(CLI_WORD)) {
      const tool = m[2].toLowerCase()
      const after = source.slice(m.index + m[0].length).split(/&&|\|\||[;|&\n(){}`]|\$\(/)[0].trim()
      const remoteTarget = /--(linked|db-url|project-ref|project-id|workdir)\b/i.test(after)
      const ok =
        tool === 'supabase' ? SUPABASE_ALLOWED.test(after) && !remoteTarget : VERCEL_ALLOWED.test(after)
      if (!ok) block(`commande ${tool} « ${after || '(vide)'} » non autorisée : liste blanche uniquement (CLAUDE.md §3).`)
    }
  }
}

const MCP_READ_ONLY = /__(get|list|search|filter|count|aggregate|find)_/i

let raw = ''
process.stdin.on('data', (c) => (raw += c))
process.stdin.on('end', () => {
  let input
  try {
    input = JSON.parse(raw)
  } catch {
    process.exit(0)
  }
  const tool = String(input.tool_name ?? '')
  const ti = input.tool_input ?? {}

  if (tool === 'Bash' || tool === 'PowerShell') checkShell(String(ti.command ?? ''))

  if (['Read', 'Edit', 'Write', 'NotebookEdit', 'Grep', 'Glob'].includes(tool)) {
    for (const key of ['file_path', 'notebook_path', 'path']) {
      if (ti[key] && isEnvName(normalizeBase(ti[key]))) block('accès aux fichiers .env interdit (secrets).')
    }
    for (const key of ['glob', 'pattern']) {
      if (tool !== 'Grep' || key === 'glob') {
        if (ti[key] && globHitsEnv(ti[key])) block('motif de fichiers incluant .env interdit (secrets).')
      }
    }
  }

  if (/^mcp__.*(supabase|vercel)/i.test(tool) && !MCP_READ_ONLY.test(tool)) {
    block(`outil ${tool} non autorisé : seules les lectures Supabase/Vercel sont permises avant accord du fondateur.`)
  }
  process.exit(0)
})
