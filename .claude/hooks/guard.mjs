// Garde-fous du projet (D-P10). Exit 2 = action bloquée, le message est renvoyé à Claude.
let raw = ''
process.stdin.on('data', (c) => (raw += c))
process.stdin.on('end', () => {
  let input
  try {
    input = JSON.parse(raw)
  } catch {
    process.exit(0)
  }
  const tool = input.tool_name ?? ''
  const ti = input.tool_input ?? {}

  if (tool === 'Bash' || tool === 'PowerShell') {
    const cmd = String(ti.command ?? '')
    const rules = [
      [/\bvercel\b[^\n]*(--prod\b|\bdeploy\b|\bpromote\b)|\bvercel\s*$/m, 'Déploiement Vercel interdit tant que le fondateur ne l’a pas autorisé (CLAUDE.md §3).'],
      [/\bsupabase\b[^\n]*\b(db\s+push|link|projects\s+create)\b/, 'Création/modification d’une base Supabase distante interdite avant la Phase 2 validée.'],
      [/(^|[\s'"/\\])\.env(\.(?!example\b)[\w.-]+)?(\s|$|['"])/, 'Accès aux fichiers .env interdit : les secrets ne passent jamais par Claude.'],
    ]
    for (const [re, msg] of rules) {
      if (re.test(cmd)) {
        console.error(`BLOQUÉ par le garde-fou TablePulse : ${msg}`)
        process.exit(2)
      }
    }
  }

  if (['Read', 'Edit', 'Write', 'NotebookEdit'].includes(tool)) {
    const p = String(ti.file_path ?? ti.notebook_path ?? '').replace(/\\/g, '/')
    const name = p.split('/').pop() ?? ''
    if (/^\.env(\..+)?$/.test(name) && name !== '.env.example') {
      console.error('BLOQUÉ par le garde-fou TablePulse : accès aux fichiers .env interdit (secrets).')
      process.exit(2)
    }
  }
  process.exit(0)
})
