# Portfolio development

The site is a static Astro portfolio in Brazilian Portuguese. The design uses ivory, graphite and cobalt, with Geist, Geist Mono and occasional Instrument Serif.
A centered graphite portrait and two static CSS plates lead the home; the experimental MCP case follows the opening.
A light/dark control follows the device on the first visit and saves manual choices. The home
positions backend and integration experience for AI Engineering opportunities, then presents the
experimental MCP case, professional evidence, backend projects and current studies.

- Public home copy and presentation order: `src/lib/content.ts`.
- Six case studies and their evidence/limits: `src/content/systems/*.md`.
- Shared visual system: `src/styles/global.css` and `src/styles/interactions.css`.
- MCP architecture explorer: `src/components/ArchitectureExplorer.astro`; Pimbas comparison:
  `src/components/PimbasComparison.astro`. Both retain all explanations without JavaScript.
- Local argument builder: `/projects/mcp-animaginexl#experimentar`. Its TypeScript only loads on
  that page. It checks local structure and a documented checklist, exports JSON and never sends
  generation requests. Sources are pinned in `src/lib/mcp.ts`.
- Existing `/projects/*` routes, section anchors, contacts, canonical URLs and sitemap are preserved.
- Navigation uses native scrolling and a native mobile disclosure. Native APIs handle interactions,
  menu focus and theme selection. Content, navigation and device-based theming work without JavaScript.
- Browser tests use an exclusive static server on port 4325, including HTTP 404 for `/404` variants.

Use Node.js 22.12+ (validated with Node.js 24) and install dependencies with `npm ci`.

```sh
npm run dev
npm run verify
```

Before browser tests, run `npx playwright install --with-deps chromium` in an environment that can
install Chromium's system libraries. The tests start the built static site themselves.

```sh
# Capture candidates for manual inspection without accepting snapshots:
REVIEW_SCREENSHOTS=1 npm run test:e2e -- --grep 'visual:'
# Review /tmp/gabriel-visual-review, then explicitly update and compare:
npm run test:e2e:update -- --grep 'visual:'
npm run test:e2e
# Build first, then audit three local mobile navigations:
npm run build
npm run measure:performance
# Capture three sizes, both themes and selected/invalid interaction states:
node scripts/review-design.mjs portrait-before
# After implementation and inspection:
node scripts/review-design.mjs portrait-final
node scripts/compare-design.mjs portrait-before portrait-final portrait-comparison
# Check the public destinations emitted by the build:
node scripts/check-links.mjs
# Regenerate the social JPEG and ICO from the code-based identity:
npm run generate:brand
```

Lighthouse reports go to `reports/lighthouse/` and external-link results to
`reports/external-links.json` (both ignored). Measurements and known limits are recorded in
[the redesign validation notes](redesign-validation.md). This implementation does not deploy
the site or invoke any AI model.

The AI Engineering iteration, source boundaries and behavioral checks are recorded in
[the implementation validation notes](ai-engineering-validation.md).

The portrait, graphite and cobalt iteration is documented in
[the visual validation report](portrait-validation.md), with a navigable local comparison at
`reports/design-review/portrait-comparison.html` after running the capture commands above.

## Security checks

With Node.js 24, Bash, curl and tar (Linux, macOS or WSL):

```sh
npm ci
npm run security:setup
npm run security
```

The setup installs Gitleaks 8.30.1 locally in `.tools/` after checking a pinned
SHA-256 checksum. No global installation is needed. Run checks separately with
`npm run security:secrets` (working tree, including uncommitted files),
`npm run security:history` (all local Git refs), and `npm run security:audit`.
Fetch remote refs first if you want to include newly published history.
Gitleaks uses its default rules and redacts detected values in logs. Only dependency
and generated-output directories are excluded; there is no baseline hiding findings.

[Security CI](../.github/workflows/security.yml) runs on pull requests, pushes to main,
weekly, and manually. Its independent jobs check secrets and audit all npm dependencies,
including development dependencies. Moderate, high and critical vulnerabilities fail
the audit; findings must be fixed rather than bypassed. A failed check does not by itself
block an external deployment: require both `Gitleaks` and `npm audit` checks in branch
protection or the deployment provider before treating them as deployment gates.

[Dependabot](../.github/dependabot.yml) proposes weekly npm and GitHub Actions updates.
Compatible npm updates are grouped; major versions remain separate. Pull requests are
not auto-merged. Dependabot alert/security-update settings are managed separately in
GitHub repository settings.

References: [Gitleaks](https://github.com/gitleaks/gitleaks),
[npm audit](https://docs.npmjs.com/cli/v11/commands/npm-audit),
[Dependabot configuration](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference).

### Static analysis and commit messages

```sh
npm ci                        # also enables Husky's commit-msg hook
npm run security:semgrep:setup # requires uv; provisions Python 3.12 locally
npm run lint                  # dependency-cruiser, Knip, Semgrep
npm run lint:commits           # validates the most recent commit
```

Husky runs Commitlint before accepting each commit. Use Conventional Commits in
English, for example `feat: add project`, `fix: correct navigation` or `docs: update guide`.
CI applies the same rules to the pull request title, which becomes the squash commit, and
checks it again when the title is edited. CI also validates the commit range on pull
requests and pushes, with a last-commit fallback for a new or rewritten root. Hooks are
local conveniences; CI runs the checks independently, including when dependencies are
installed with scripts disabled.

Dependency-cruiser checks JS/TS modules for cycles, unresolved imports, forbidden
UI dependencies from `src/lib`, tooling imports from application code, and Node
built-ins in browser scripts. Astro virtual imports are explicitly recognized.
Knip uses its Astro and Playwright plugins to check unused files, exports and
packages, including `.astro` templates. Archived files under `backup/` are outside
the active project scope.

Semgrep 1.182.1 runs the versioned rules in `.semgrep/security.yml` against JS/TS
application modules, tools and tests: dynamic execution, unsafe HTML insertion,
shell subprocesses and disabled TLS validation. This is a focused local ruleset,
not the full Semgrep registry. It does not parse `.astro` templates or their inline
scripts; Astro checks and browser tests remain necessary. Metrics are disabled,
no Semgrep account is required, and findings fail CI. Semgrep's Python environment
is installed under `.tools/` and is not committed.

In Claude Code, the `PostToolUse` hook in `.claude/settings.json` runs
`scripts/check-edited-file.mjs` after each Edit or Write. It formats the edited file with
Prettier, then checks JS/TS modules with dependency-cruiser and, when installed, Semgrep.
Failures go back to the agent. It covers the same paths as `npm run format:check`, so
Markdown is never rewritten. Knip needs the whole project and runs only in `npm run lint`
and CI. `npm run test:unit` tests the hook.

The Security workflow includes all these checks, plus formatting, types, unit tests, build,
the claims gate and the existing Gitleaks and npm audit jobs. Browser tests do not run in CI. Actions are pinned to commits and tracked
by Dependabot.
