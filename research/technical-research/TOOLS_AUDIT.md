# TablePulse — Audit des outils, plugins, skills et MCP

Date de l'audit : 2026-12-28 · Claude Code 2.1.285 · Windows 11 Pro (build 26300)
Source principale : marketplace officielle `anthropics/claude-plugins-official` (Apache-2.0, ~50 800 étoiles, dernier push le 2026-12-25)

## 0. Méthode

Pour chaque outil, on a vérifié : le dépôt d'origine, l'auteur, la date de dernière mise à jour, l'activité, la compatibilité, les dépendances, les permissions (hooks, accès aux fichiers et au réseau), le coût, les risques et la valeur réelle pour TablePulse. Les preuves viennent du registre npm, de l'API publique GitHub et de la **lecture du code** des hooks avant toute installation. Aucun script d'installation opaque n'a été exécuté. Aucun droit administrateur n'a été demandé.

## 1. Environnement détecté

| Élément | Valeur |
|---|---|
| OS | Windows 11 Pro 10.0.26300, shell Git Bash (MINGW64) + PowerShell 5.1 |
| Disque C: | 476 Go, 253 Go libres |
| Claude Code | 2.1.285 (CLI + extension de l'IDE Antigravity) |
| VS Code | La commande `code` n'est **pas** dans le PATH. L'IDE utilisé est Antigravity (dérivé de VS Code) |
| Node.js / npm | v24.21.0 / 11.19.0 |
| pnpm / yarn | Absents (npm suffit, rien à installer) |
| Git | 2.55.0.windows.5 |
| Python | 3.14.7 via `python`. **`python3` est l'alias factice du Microsoft Store et ne fonctionne pas** |
| GitHub CLI (`gh`) | Absent |
| npm global (avant audit) | `@anthropic-ai/claude-code`, `@deepseek-ai/dsh`, `vercel@64.3.1` |
| Hook utilisateur existant | `rtk hook claude` sur Bash (proxy qui réduit les tokens) |

## 2. Déjà installé et actif (portée utilisateur) : conservé

| Plugin | Version | Rôle pour TablePulse | Verdict |
|---|---|---|---|
| frontend-design (Anthropic) | 1.1.1 | Direction artistique, UI non générique | ✅ Indispensable en Phase 3 |
| feature-dev (Anthropic) | 1.0.1 | Agents explorer / architecte / reviewer, cycle par fonctionnalité | ✅ Couvre la méthode de la Partie 10 |
| code-review (Anthropic) | 1.0.1 | Revue de diff | ✅ |
| security-guidance (Anthropic) | 2.0.27 | Alertes sur les motifs dangereux à l'édition + revue de diff | ✅ Demandé par le brief |
| playwright (officiel) | c9308d8 | MCP navigateur pour les tests et les captures | ✅ **Vérifié** (voir §5) |
| firecrawl (officiel) | 2.0.0 | Recherche web et concurrentielle | ✅ **Vérifié** (recherches réelles faites) |
| context7 | c9308d8 | Documentation à jour des bibliothèques | ⚠️ Le plugin demande une authentification. Le connecteur claude.ai Context7 fonctionne et le remplace |
| claude-md-management, claude-code-setup, remember | — | Tenue du CLAUDE.md et mémoire | ✅ |
| vercel | 0.56.0 | Déploiement (plus tard) | ✅ Conservé, **inutilisé tant que le déploiement est interdit** |
| ralph-loop, playground, hyperframes, huggingface-skills, explanatory-output-style | — | Sans rapport avec TablePulse | Neutre, non utilisés |

### Skills personnels déjà disponibles et pertinents
`frontend-senior`, `backend-senior`, `database-senior`, `security-senior`, `supabase-postgres-best-practices`, `anti-vibecode` (liste les 43 signes d'un site « fait par IA », ce qui répond directement à l'exigence 8.3), `impeccable`, `visual-review`, `dataviz` (graphiques du tableau de bord), `playwright-best-practices`, `web-perf`, `design:accessibility-review`, `design:ux-copy`, `economie-tokens`, `security-review`, `bri-business-logic-testing` (tests d'abus des QR et des points), `tob-audit-context-building`.
→ Ils couvrent les compétences A à F demandées sans rien installer de plus.

### MCP / connecteurs disponibles
- **Firecrawl** (claude.ai) : fonctionne, facturé à la requête sur le compte Firecrawl existant (environ 10 crédits pour cette session).
- **Supabase** (claude.ai) : disponible. **Non utilisé** : aucune base n'est créée avant la Phase 2 validée.
- **Vercel** (claude.ai) : disponible. **Non utilisé** : aucun déploiement.
- **Figma, Canva** : disponibles, optionnels pour les maquettes. Pas nécessaires, car on maquette directement dans le code.
- **GitHub** (plugin engineering) : **échec de connexion** (« dynamic client registration »). Le dépôt distant n'est pas encore nécessaire.
- **Playwright « Playwricht »** (claude.ai) : erreur 404, doublon cassé. Le plugin Playwright local le remplace.

## 3. Installé pendant cet audit

| Outil | Source / vérification | Portée | Preuve de fonctionnement |
|---|---|---|---|
| `typescript-language-server@6.1.0` | npm, Apache-2.0, 3 mainteneurs, 2 616 ⭐, push le 2026-12-27 | npm global | `--version` → 6.1.0 |
| `typescript@6.0.3` | npm, Microsoft, Apache-2.0 | npm global | contient `tsserver` |
| plugin `typescript-lsp` (Anthropic) | marketplace officielle. Ne contient qu'une configuration LSP : ni hook, ni code exécuté | **projet** (`.claude/settings.json`) | Test LSP `initialize` réussi : definition, references, hover, rename |

**Problème rencontré et résolu** : `typescript@latest` est la **7.1.2, la réécriture native en Go, qui ne contient plus `tsserver`**. Avec elle, `typescript-language-server` échoue (« Could not find a valid TypeScript installation »). On a donc installé la **6.0.3**, dernière version JavaScript. → **Résolu au lot 0** : `create-next-app` 16.5.3 installe **TypeScript 5.9.3** (`^5`), qui fournit `tsserver`. On garde la version par défaut du framework. Le TS 6.0.3 global ne sert qu'au serveur de langage quand il n'y a pas de TypeScript local.

## 4. Examinés et non installés

| Outil | Constat vérifié | Décision |
|---|---|---|
| **Hookify** (Anthropic, 0.1.1) | Ajoute 4 hooks globaux (PreToolUse, PostToolUse, Stop, UserPromptSubmit) qui lancent **`python3`** à chaque appel d'outil. Sur cette machine, `python3` est l'alias du Store qui échoue, donc chaque appel d'outil produirait une erreur. Les règles se trouvent dans `.claude/hookify.*.local.md` | ❌ **Écarté** : incompatible en l'état. Si on veut des garde-fous (par exemple bloquer `vercel --prod` ou les fichiers `.env`), il vaut mieux des **hooks natifs du projet** dans `.claude/settings.json`, sans dépendance Python. *Proposition, à valider* |
| **Superpowers** (obra/superpowers, MIT, ~345 000 ⭐, actif, commit `22f0b46` épinglé par la marketplace) | Code lu : le hook SessionStart lit un fichier local et injecte du texte, sans réseau ni exécution externe. **Risque de sécurité faible.** En revanche, il impose à chaque message « si 1 % de chance qu'un skill s'applique, tu DOIS l'invoquer » et rend le brainstorming obligatoire avant toute construction | ⏸️ **Non installé : arbitrage du fondateur.** Il fait doublon avec feature-dev, la méthode de la Partie 10 et `economie-tokens`, et il augmente la consommation de tokens à chaque tour. Il pourrait être ajouté en portée **projet uniquement** (`claude plugin install superpowers@claude-plugins-official --scope project`) pour ne pas toucher vos autres projets |
| **claude-security** (Anthropic, 0.13.1) | Équipe d'agents de scan, vue en direct qui lit les prompts, les fichiers scannés et les réglages | ⏸️ Reporté : pas de code à auditer avant la Phase 3. À réévaluer avant le premier audit de sécurité réel |
| **pr-review-toolkit** (Anthropic) | 6 agents de revue de PR | ❌ Doublon de code-review et feature-dev |
| **semgrep** (semgrep/mcp-marketplace) | Analyse statique en continu. Peut demander un compte Semgrep pour certaines fonctions | ⏸️ À réévaluer quand il y aura du code backend. Coût et compte à vérifier avant |
| **supabase** (plugin communautaire) | Doublon du connecteur officiel claude.ai Supabase | ❌ Doublon |
| **superdesign** | Canvas de design externe | ❌ Service tiers inutile : on maquette dans le code |

## 5. Vérifications réelles effectuées

- **Playwright MCP** : navigation, titre et snapshot d'une page locale (`http://127.0.0.1:4599`) réussis. ⚠️ **Le navigateur Playwright ne résout pas les domaines externes** (`ERR_NAME_NOT_RESOLVED` sur example.com), alors que `curl` y accède. C'est sans conséquence pour tester la maquette en `localhost`. À corriger seulement si on doit capturer des sites concurrents (Firecrawl fait déjà ce travail).
- **Firecrawl** : 4 recherches et 2 scrapes réussis (voir `research/competitive-research/`).
- **LSP TypeScript** : handshake JSON-RPC `initialize` réussi.

## 6. Versions de référence pour la maquette (npm, 2026-12-28) : candidates, pas encore installées

next 16.5.3 · react 19.3.1 · tailwindcss 4.3.5 · @serwist/next 9.6.0 (PWA / service worker) · idb 8.0.4 (IndexedDB) · motion 15.0.3 · @playwright/test 1.66.1 · vitest 5.1.2 · zod 4.6.7 · recharts 3.11.3 · qrcode 1.5.4
