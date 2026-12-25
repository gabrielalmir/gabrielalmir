# gabrielalmir
Site pessoal e portfólio do Gabriel (Astro estático, em português) e perfil dele no GitHub.

Guia técnico completo (estrutura, capturas visuais, segurança, análise estática): [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Comandos
- instalar: `npm ci` (Node.js 22.12+)
- rodar: `npm run dev`
- build: `npm run build`
- tipos: `npm run check`
- lint: `npm run lint:deps` e `npm run lint:unused`; `npm run lint` inclui o Semgrep, que exige `npm run security:semgrep:setup`
- formatação: `npm run format` corrige e `npm run format:check` confere
- testes unitários: `npm run test:unit`
- testes e2e: `npm run test:e2e`, que já faz o build (um arquivo: `npm run test:e2e -- tests/e2e/theme.spec.ts`; antes, `npx playwright install --with-deps chromium`)
- tipos, unitários, build, claims e e2e juntos: `npm run verify`

## Estrutura
- `src/lib/content.ts`: textos públicos da home e a ordem de apresentação
- `src/content/systems/`: estudos de caso, com evidências e limites
- `docs/`: documentação técnica e notas de validação
- `backup/`: material arquivado, fora do escopo ativo

## Convenções
- Segue a skill `code-standards` (Conventional Commits em inglês, teste em toda mudança de comportamento, lint e tipos sem aviso). Antes do PR: `npm run format:check`, `npm run lint`, `npm run check` e `npm run test:unit`; o CI cobra os mesmos e o título do PR.

## Regras
- O README é a apresentação pessoal do Gabriel e aparece no perfil do GitHub. Documentação técnica vai em `docs/` e nunca no README, nem como link.
- Commits e PRs sem atribuição ao Claude ou a outro agente.
- Nunca apagar ou enfraquecer testes para passar.
