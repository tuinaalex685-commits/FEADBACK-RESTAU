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

const globHitsEnv = (g) => {
  const base = normalizeBase(g)
  if (!/[*?[]/.test(base)) return isEnvName(base)
  try {
    const re = globToRegex(base)
    return ENV_NAMES.some((n) => re.test(n))
  } catch {
    return true
  }
}

const touchesEnv = (value) => {
  if (!value) return false
  const v = String(value)
  if (/(^|[^\w.-])\.env(?![\w-])(?!\.example(?![\w.-]))/i.test(v)) return true
  return v.split(/[\s'"`=,;|&<>()]+/).some((tok) => /[*?[]/.test(tok) && globHitsEnv(tok))
}

const VERCEL_ALLOWED = /^(--version|-v|help|--help|whoami|ls|list|inspect|logs)\b/
const SUPABASE_ALLOWED = /^(--version|-v|help|--help|init|start|stop|status|test|migration\s+new|gen\s+types\b.*--local)\b/

const checkShell = (cmd) => {
  const joined = cmd.replace(/\\\r?\n/g, ' ').replace(/`\r?\n/g, ' ')
  if (touchesEnv(joined)) block('accès aux fichiers .env interdit : les secrets ne passent jamais par Claude.')
  for (const segment of joined.split(/&&|\|\||[;|\n]/)) {
    const words = segment
      .trim()
      .replace(/^(\w+=\S*\s+)+/, '')
      .replace(/^(npx(\s+-y|\s+--yes)?|pnpm\s+dlx|bunx|yarn\s+dlx|&)\s+/, '')
      .replace(/^["']?[^\s"']*[\\/]/, '')
    const m = words.match(/^["']?(vercel|vc|supabase)(\.cmd|\.exe)?["']?(\s+([\s\S]*))?$/i)
    if (!m) continue
    const tool = m[1].toLowerCase()
    const rest = (m[4] ?? '').trim()
    if (tool === 'supabase') {
      if (!SUPABASE_ALLOWED.test(rest)) block(`commande Supabase « ${rest || '(vide)'} » non autorisée : aucune base distante avant la Phase 2 validée.`)
    } else if (!VERCEL_ALLOWED.test(rest)) {
      block(`commande Vercel « ${rest || '(vide)'} » non autorisée : aucun déploiement sans accord du fondateur.`)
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
