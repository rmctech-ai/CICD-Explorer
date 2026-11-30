window.LESSONS = window.LESSONS || [];

/* shared pieces for the advanced lessons */
const OIDC = ['      - uses: aws-actions/configure-aws-credentials@v4', '        with:', '          role-to-assume: arn:aws:iam::111122223333:role/github-deploy', '          aws-region: ap-southeast-1'];

/* ============ 13 QUALITY GATES ============ */
LESSONS.push({
  id: 'quality-gates', num: 13, cat: 'build', layer: 2, mins: 15,
  title: 'Formatting, Linting & Coverage Gates', short: 'Style checks, linters, coverage thresholds, required checks',
  overview: `<p>Tests prove the code <b>works</b>; quality gates keep it <b>maintainable</b>. A CI pipeline usually runs a <b>formatter in check mode</b> (fails if any file isn't formatted), a <b>linter</b> (likely bugs and bad patterns), and <b>tests with a coverage threshold</b> (fails if coverage drops below, say, 80%). Marked as <b>required status checks</b> on the main branch, they make "it passed CI" mean something.</p>`,
  hook: `<b>"Format, lint, test with coverage: all required, all automatic."</b>`,
  why: `Consistent style ends review arguments, linters catch bugs before tests do, and coverage gates stop untested code sneaking in. Branch protection with required checks is a standard control in SOC 2 / ISO 27001 change-management audits.`,
  scene: { type: 'graph', nodes: [
    { id: 'pr', x: 100, y: 240, icon: 'laptop', label: 'pull request', sub: 'feature → main' },
    { id: 'fmt', x: 340, y: 90, icon: 'list', label: 'style', sub: 'ruff format --check' },
    { id: 'lint', x: 340, y: 240, icon: 'search', label: 'lint', sub: 'ruff check' },
    { id: 'cov', x: 340, y: 390, icon: 'shield', label: 'test + coverage', sub: '--cov-fail-under=80' },
    { id: 'prot', x: 620, y: 240, icon: 'lock', label: 'branch protection', sub: 'required checks' },
    { id: 'main', x: 850, y: 240, icon: 'code', label: 'main', sub: 'merge allowed' }
  ], edges: [{ a: 'pr', b: 'fmt' }, { a: 'pr', b: 'lint' }, { a: 'pr', b: 'cov' }, { a: 'fmt', b: 'prot' }, { a: 'lint', b: 'prot' }, { a: 'cov', b: 'prot' }, { a: 'prot', b: 'main', label: 'all green' }] },
  steps: [
    { t: 'Formatting in check mode', sub: 'Fail the build, don\'t fix it',
      body: `<p>Locally, developers run the formatter to <b>fix</b> files (<code>ruff format .</code>, <code>black .</code>, <code>gofmt -w</code>, <code>prettier --write</code>). In CI you run it in <b>check</b> mode (<code>ruff format --check .</code>), which only reports and exits 1 if anything would change. CI should never silently rewrite code.</p>`,
      analogy: `CI is the <b>proofreader who circles mistakes</b>; it doesn't secretly retype your essay.`,
      hook: `<b>"--check in CI, --write on your laptop."</b>`,
      words: ['formatter', 'ruff format --check', 'black --check', 'gofmt -l', 'exit code 1'],
      flow: { from: 'pr', to: 'fmt', label: 'CHECK', detail: ['1 file would be reformatted', '✕ exit 1'], color: 'red' }, focus: ['pr', 'fmt'],
      cmds: [{ c: 'ruff format --check .', o: 'Would reformat: src/invoice.py\n1 file would be reformatted, 23 files already formatted', k: 'tool' }, { c: 'ruff format . && git commit -am "style: format" && git push', o: '1 file reformatted, 23 files left unchanged\n[feature/login 4c1d2e9] style: format', k: 'git' }] },
    { t: 'Linting', sub: 'Bugs before tests',
      body: `<p>Linters (<b>ruff</b>, flake8, pylint, ESLint, golangci-lint) flag unused imports, undefined names, risky patterns and complexity. Keep the config in the repo (<code>pyproject.toml</code>) so laptops and CI agree, and start with a small rule set you actually enforce.</p>`,
      analogy: `A linter is a <b>spell-checker for code smells</b>: it underlines problems before anyone runs the code.`,
      hook: `<b>"Config in the repo, same rules everywhere."</b>`,
      words: ['linter', 'ruff check', 'pyproject.toml', 'golangci-lint', 'ESLint'],
      flow: { from: 'pr', to: 'lint', label: 'LINT', detail: ['F401 unused import'], color: 'amber' }, focus: ['lint'],
      cmds: [{ c: 'ruff check .', o: 'src/report.py:3:8: F401 [*] `os` imported but unused\nsrc/report.py:41:5: E722 Do not use bare `except`\nFound 2 errors.\n[*] 1 fixable with the `--fix` option.', k: 'tool' }] },
    { t: 'Coverage thresholds', sub: 'Tests that actually run the code',
      body: `<p><code>pytest --cov=src --cov-fail-under=80</code> measures which lines your tests execute and fails if the total is below 80%. Use the threshold as a <b>floor that only goes up</b>; 100% is rarely worth it, and coverage says nothing about assertion quality.</p>`,
      analogy: `Coverage is the <b>map of rooms the inspector actually walked into</b>; it doesn't prove each room is safe.`,
      hook: `<b>"Coverage is a floor, not a goal."</b>`,
      words: ['coverage', 'pytest-cov', '--cov-fail-under', 'threshold', 'ratchet'],
      flow: { from: 'pr', to: 'cov', label: 'COVERAGE', detail: ['86% ≥ 80% ✓'], color: 'green' }, focus: ['cov'],
      cmds: [{ c: 'pytest --cov=src --cov-fail-under=80', o: '12 passed in 0.93s\nTOTAL    412     58    86%\nRequired test coverage of 80% reached. Total coverage: 86.00%', k: 'tool' }] },
    { t: 'Fast feedback: parallel jobs + cache', sub: 'Minutes matter',
      body: `<p>Run style, lint and tests as <b>separate parallel jobs</b> so a formatting slip is reported in seconds and each check shows as its own status. Cache dependencies (<code>setup-python</code> with <code>cache: pip</code>). A slow pipeline gets bypassed; aim for under ~10 minutes.</p>`,
      analogy: `Three <b>checkout lanes</b> open at once instead of one long queue.`,
      hook: `<b>"Parallel jobs, one status each."</b>`,
      words: ['parallel jobs', 'cache: pip', 'fail fast', 'feedback time'],
      cmds: [{ c: 'gh pr checks', o: 'style   pass   12s\nlint    pass   15s\ntest    pass   48s', k: 'gh' }] },
    { t: 'Required status checks', sub: 'Make the gates mandatory',
      body: `<p>In <b>Settings → Branches</b> (or Rulesets), protect <code>main</code>: require a pull request with 1 approval, require status checks <code>style</code>, <code>lint</code>, <code>test</code> to pass, block force-pushes. Now no one, including admins if you enforce it, can merge red code.</p>`,
      analogy: `The <b>turnstile only opens</b> when every light is green.`,
      hook: `<b>"Required checks turn advice into rules."</b>`,
      words: ['branch protection', 'rulesets', 'required status checks', 'CODEOWNERS', 'merge queue'],
      flow: { from: 'prot', to: 'main', label: 'MERGE', detail: ['3/3 required checks passed'], color: 'green' }, focus: ['prot', 'main'],
      cmds: [{ c: 'gh api repos/rmctech-ai/app/branches/main/protection --jq ".required_status_checks.contexts"', o: '[\n  "style",\n  "lint",\n  "test"\n]', k: 'gh' }] }
  ],
  summary: { title: 'Quality is automated', sub: 'Format · lint · coverage · required checks', text: `<p>Run the formatter in <code>--check</code> mode, a linter with repo-level config, and tests with <code>--cov-fail-under</code>, as parallel jobs with caching. Protect main with required status checks so only green code merges.</p>` },
  quiz: [
    { q: 'Which command belongs in CI?', a: ['ruff format .', 'ruff format --check .', 'git push --force', 'black src --write'], c: 1, why: 'CI reports; it should not rewrite code.' },
    { q: 'pytest --cov-fail-under=80 with 74% coverage:', a: ['Passes with a warning', 'Fails the job', 'Skips tests', 'Raises coverage to 80%'], c: 1, why: 'Below the threshold → exit 1.' },
    { q: 'What makes a check mandatory before merging?', a: ['A README note', 'Branch protection with required status checks', 'A cron job', 'continue-on-error'], c: 1, why: 'GitHub enforces required checks.' },
    { q: 'Why separate style, lint and test jobs?', a: ['They must run in order', 'Parallel, faster feedback, one clear status each', 'GitHub requires it', 'To use more secrets'], c: 1, why: 'Fast, independent signals.' }
  ],
  challenge: { task: 'Add a "style" job (checkout, pip install ruff, ruff format --check ., ruff check .) and make "test" run pytest --cov=src --cov-fail-under=80. Deploy must need both. The check re-runs with an unformatted file: then style must FAIL and deploy must be skipped.',
    event: 'push:main',
    hint: Y('name: CI', 'on:', '  push:', '    branches: [main]', '  pull_request:', '    branches: [main]', 'permissions:', '  contents: read', 'jobs:', '  style:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v4', '      - run: pip install ruff', '      - run: ruff format --check .', '      - run: ruff check .', '  test:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v4', '      - run: pip install -r requirements.txt pytest-cov', '      - run: pytest --cov=src --cov-fail-under=80', '  deploy:', '    needs: [style, test]', "    if: github.ref == 'refs/heads/main'", '    runs-on: ubuntu-latest', '    permissions:', '      contents: read', '      id-token: write', '    steps:', '      - uses: actions/checkout@v4', ...OIDC, '      - run: sam deploy --stack-name raul-app --no-confirm-changeset'),
    starter: Y('name: CI', 'on:', '  push:', '    branches: [main]', '  pull_request:', '    branches: [main]', 'permissions:', '  contents: read', 'jobs:', '  test:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v4', '      - run: pip install -r requirements.txt', '      - run: pytest', '  deploy:', '    needs: test', "    if: github.ref == 'refs/heads/main'", '    runs-on: ubuntu-latest', '    permissions:', '      contents: read', '      id-token: write', '    steps:', '      - uses: actions/checkout@v4', ...OIDC, '      - run: sam deploy --stack-name raul-app --no-confirm-changeset'),
    check: (r, run) => { if (r.error) return r.error; const s = (r.wf.jobs || {}).style; if (!s) return 'add a job named style';
      const sc = [].concat(s.steps || []).map(x => String((x && x.run) || '')).join('\n');
      if (!/ruff format --check/.test(sc)) return 'style must run ruff format --check .'; if (!/ruff check/.test(sc)) return 'style must also run ruff check .';
      const tc = [].concat(((r.wf.jobs.test || {}).steps) || []).map(x => String((x && x.run) || '')).join('\n'); if (!/pytest[^\n]*--cov-fail-under=?\s?80/.test(tc)) return 'test must run pytest --cov=src --cov-fail-under=80';
      const needs = [].concat(((r.wf.jobs.deploy || {}).needs) || []); if (!needs.includes('style') || !needs.includes('test')) return 'deploy needs: [style, test]';
      const ok = run('push:main'); if (!['style', 'test', 'deploy'].every(j => RAN(ok, j))) return 'on a clean push to main, style, test and deploy must all succeed';
      const bad = run('push:main', { unformatted: true }); if (RAN(bad, 'style')) return 'with an unformatted file, style must fail (use --check)';
      if (JOBS(bad, 'deploy').some(j => j.status === 'success')) return 'deploy must be skipped when style fails';
      const low = run('push:main', { coverage: 71 }); return RAN(low, 'test') ? 'with 71% coverage the test job must fail' : true; } },
  next: `Code quality is gated. Next: the scariest part of many deploys, <b>database migrations</b>.`,
  cheat: [['ruff format --check .', 'style gate'], ['ruff check .', 'lint'], ['pytest --cov=src --cov-fail-under=80', 'coverage gate'], ['setup-python cache: pip', 'speed'], ['required status checks', 'mandatory gates'], ['gh pr checks', 'see results']]
});

/* ============ 14 DATABASE MIGRATIONS ============ */
LESSONS.push({
  id: 'migrations', num: 14, cat: 'aws', layer: 4, mins: 16,
  title: 'Database Migrations in the Pipeline', short: 'Migrate before deploy, expand/contract, secrets, rollback',
  overview: `<p>Application code and database schema must change together. A <b>migration</b> (Alembic, Flyway, goose, Prisma, Django) is a versioned script like "add column currency". The pipeline runs migrations <b>after</b> tests and <b>before</b> deploying the new code, using a database URL from <b>secrets</b>. Safe teams make every migration <b>backward compatible</b> (expand/contract), so old and new code can run side by side during rolling, blue/green or canary releases.</p>`,
  hook: `<b>"Expand, deploy, contract: never break the running version."</b>`,
  why: `A bad migration is one of the few things you can't roll back by redeploying the previous image. Knowing expand/contract, migration ordering and how to keep DB credentials out of workflows is expected of anyone deploying to RDS or Aurora.`,
  scene: { type: 'graph', nodes: [
    { id: 'test', x: 100, y: 240, icon: 'gear', label: 'test', sub: 'all green' },
    { id: 'mig', x: 330, y: 240, icon: 'disk', label: 'migrate', sub: 'alembic upgrade head' },
    { id: 'sec', x: 330, y: 410, icon: 'vault', label: 'secrets', sub: 'DATABASE_URL', at: 1 },
    { id: 'db', x: 560, y: 110, icon: 'disk', label: 'RDS / Aurora', sub: 'schema v42' },
    { id: 'app', x: 560, y: 330, icon: 'server', label: 'deploy app', sub: 'code v42' },
    { id: 'old', x: 820, y: 240, icon: 'server', label: 'old code v41', sub: 'still works (expand)', at: 2 }
  ], edges: [{ a: 'test', b: 'mig' }, { a: 'sec', b: 'mig', at: 1 }, { a: 'mig', b: 'db' }, { a: 'mig', b: 'app', label: 'then' }, { a: 'db', b: 'old', at: 2 }] },
  steps: [
    { t: 'Migrations are versioned code', sub: 'Schema changes in git',
      body: `<p>Each migration file has an id and an <code>upgrade</code> (and usually <code>downgrade</code>) function. The tool records the current version in a table (<code>alembic_version</code>) and applies only the new ones, in order. Migrations are reviewed in PRs like any other code.</p>`,
      analogy: `Migrations are <b>numbered renovation orders</b> for a building: the site log shows which ones are done, and the next crew starts from there.`,
      hook: `<b>"Schema changes live in git, applied in order."</b>`,
      words: ['migration', 'Alembic', 'Flyway', 'goose', 'alembic_version', 'upgrade/downgrade'],
      focus: ['mig', 'db'],
      cmds: [{ c: 'alembic revision -m "add invoices.currency"\ncat migrations/versions/42b0_add_invoices_currency.py', o: '  Generating migrations/versions/42b0_add_invoices_currency.py ...  done\n\ndef upgrade():\n    op.add_column("invoices", sa.Column("currency", sa.String(3), nullable=True))\n\ndef downgrade():\n    op.drop_column("invoices", "currency")', k: 'cli' }] },
    { t: 'Order: test → migrate → deploy', sub: 'needs: makes it explicit',
      body: `<p>The migrate job <code>needs: test</code> and the deploy job <code>needs: migrate</code>. If the migration fails, the new code never ships. Run migrations <b>once</b> per deploy (a dedicated job or a one-off ECS task), not from every app container at startup.</p>`,
      analogy: `Pour the <b>new foundation</b> before moving the new furniture in.`,
      hook: `<b>"Migrate once, then deploy."</b>`,
      words: ['needs: migrate', 'one-off task', 'ECS run-task', 'fail stops deploy'],
      flow: { from: 'mig', to: 'app', label: 'THEN DEPLOY', detail: ['only if migrate succeeded'], color: 'green' }, focus: ['test', 'mig', 'app'],
      cmds: [{ c: 'jobs:\n  test: { ... }\n  migrate:\n    needs: test\n  deploy:\n    needs: migrate', f: 'deploy.yml', o: '', k: 'yaml' }] },
    { t: 'Database credentials as secrets', sub: 'Never in the YAML',
      body: `<p>Store the connection string as an <b>environment secret</b> (<code>DATABASE_URL</code>) and pass it only to the migration step: <code>env: DATABASE_URL: \${{ secrets.DATABASE_URL }}</code>. Better still, fetch it at runtime from <b>Secrets Manager</b> with the OIDC role, or use IAM database authentication so no password exists at all. The simulator's linter flags a hard-coded <code>postgresql://user:password@</code>.</p>`,
      analogy: `The database key is kept in the <b>building safe</b>, handed to the renovation crew only for the job.`,
      hook: `<b>"DATABASE_URL comes from secrets, scoped to one step."</b>`,
      words: ['environment secret', 'step env', 'Secrets Manager', 'IAM DB auth', 'least privilege DB user'],
      flow: { from: 'sec', to: 'mig', label: 'SECRET', detail: ['env: DATABASE_URL'], color: 'purple' }, focus: ['sec', 'mig'],
      warn: `The migration user needs DDL rights (ALTER TABLE); the application user should not. Use two database roles.`,
      cmds: [{ c: '      - run: alembic upgrade head\n        env:\n          DATABASE_URL: ${{ secrets.DATABASE_URL }}', f: 'deploy.yml', o: '', k: 'yaml' }, { c: 'alembic upgrade head', o: 'INFO  [alembic] Context impl PostgresqlImpl.\nINFO  [alembic] Running upgrade 41a9 -> 42b0, add invoices.currency (nullable)', k: 'cli' }] },
    { t: 'Expand / contract', sub: 'Zero-downtime schema changes',
      body: `<p>During a rolling or canary deploy, <b>old and new code run at the same time</b> against one database. So never rename or drop in one step. <b>Expand</b>: add the new nullable column, deploy code that writes both. <b>Migrate data</b>: backfill. <b>Contract</b>: a later release drops the old column once nothing reads it.</p>`,
      analogy: `Building a <b>new bridge next to the old one</b>, moving traffic over, and only then demolishing the old bridge.`,
      hook: `<b>"Add first, remove last, never rename in place."</b>`,
      words: ['expand/contract', 'backward compatible', 'nullable column', 'backfill', 'parallel change'],
      flow: { from: 'db', to: 'old', label: 'STILL WORKS', detail: ['v41 ignores the new column'], color: 'green' }, focus: ['db', 'old', 'app'],
      cmds: [{ c: 'git log --oneline -- migrations/', o: 'b7c1d2e contract: drop invoices.amount_php (release 2.6)\n9a8f7e6 backfill invoices.currency = \'PHP\' (release 2.5)\n42b0aa1 expand: add nullable invoices.currency (release 2.4)', k: 'git' }] },
    { t: 'When a migration fails', sub: 'Roll forward, rehearse, back up',
      body: `<p>If a migration fails, the deploy stops (good). Fix it with a <b>new</b> migration ("roll forward") rather than editing history. Before risky changes: take an RDS snapshot, rehearse on a staging copy of production data, and set statement timeouts so a long lock doesn't freeze the app.</p>`,
      analogy: `If the renovation hits a pipe, you <b>file a new work order</b>; you don't pretend the old one never existed.`,
      hook: `<b>"Snapshot, rehearse, roll forward."</b>`,
      words: ['roll forward', 'RDS snapshot', 'staging rehearsal', 'lock timeout', 'downgrade risk'],
      cmds: [{ c: 'aws rds create-db-cluster-snapshot --db-cluster-identifier app-prod --db-cluster-snapshot-identifier pre-migration-42b0', o: '{\n    "DBClusterSnapshot": {\n        "DBClusterSnapshotIdentifier": "pre-migration-42b0",\n        "Status": "creating"\n    }\n}', k: 'cli' }] }
  ],
  summary: { title: 'Schema changes, safely', sub: 'Migrations in CD', text: `<p>Version migrations in git; run them once in a job between test and deploy (<code>needs</code>); pass <code>DATABASE_URL</code> from secrets to that step only; use expand/contract so old and new code coexist; snapshot, rehearse and roll forward when things fail.</p>` },
  quiz: [
    { q: 'Correct order for a release with a schema change:', a: ['deploy → migrate → test', 'test → migrate → deploy', 'migrate → deploy → test', 'deploy only'], c: 1, why: 'Schema must be ready before new code.' },
    { q: 'Renaming a column during a canary deploy is risky because…', a: ['SQL forbids renames', 'Old code still running expects the old name', 'Canaries cannot use databases', 'Alembic cannot rename'], c: 1, why: 'Use expand/contract.' },
    { q: 'Where should DATABASE_URL live?', a: ['In deploy.yml', 'In a GitHub/Secrets Manager secret passed via env', 'In the README', 'In the Docker image'], c: 1, why: 'Never in code or images.' },
    { q: 'A merged migration was wrong. Best fix?', a: ['Edit the old migration file', 'Write a new migration that corrects it (roll forward)', 'Delete the alembic_version table', 'Force-push'], c: 1, why: 'Environments already applied the old one.' }
  ],
  challenge: { task: 'Add a "migrate" job that needs test, assumes the OIDC role (id-token: write), and runs alembic upgrade head with env DATABASE_URL: ${{ secrets.DATABASE_URL }} (no hard-coded URL). Deploy must need migrate. If the migration fails, deploy must be skipped.',
    event: 'push:main',
    hint: Y('name: CD', 'on:', '  push:', '    branches: [main]', 'permissions:', '  contents: read', 'jobs:', '  test:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v4', '      - run: pip install -r requirements.txt', '      - run: pytest', '  migrate:', '    needs: test', '    runs-on: ubuntu-latest', '    environment: production', '    permissions:', '      contents: read', '      id-token: write', '    steps:', '      - uses: actions/checkout@v4', ...OIDC, '      - run: pip install -r requirements.txt', '      - run: alembic upgrade head', '        env:', '          DATABASE_URL: ${{ secrets.DATABASE_URL }}', '  deploy:', '    needs: migrate', '    runs-on: ubuntu-latest', '    permissions:', '      contents: read', '      id-token: write', '    steps:', '      - uses: actions/checkout@v4', ...OIDC, '      - run: sam deploy --stack-name raul-app --no-confirm-changeset'),
    starter: Y('name: CD', 'on:', '  push:', '    branches: [main]', 'permissions:', '  contents: read', 'jobs:', '  test:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v4', '      - run: pip install -r requirements.txt', '      - run: pytest', '  deploy:', '    needs: test', '    runs-on: ubuntu-latest', '    env:', '      DATABASE_URL: postgresql://app:Sup3rS3cret@db.internal:5432/app', '    permissions:', '      contents: read', '      id-token: write', '    steps:', '      - uses: actions/checkout@v4', ...OIDC, '      - run: alembic upgrade head', '      - run: sam deploy --stack-name raul-app --no-confirm-changeset'),
    check: (r, run) => { if (r.error) return r.error;
      if (FIND(r, /database URL with a password/).length) return 'remove the hard-coded postgresql://user:password@… URL (use secrets.DATABASE_URL)';
      const m = (r.wf.jobs || {}).migrate; if (!m) return 'add a job named migrate'; if (![].concat(m.needs || []).includes('test')) return 'migrate needs: test';
      const txt = JSON.stringify(m); if (!/alembic upgrade head/.test(txt)) return 'migrate must run alembic upgrade head'; if (!/secrets\.DATABASE_URL/.test(txt)) return 'pass DATABASE_URL: ${{ secrets.DATABASE_URL }} via env';
      if (![].concat(((r.wf.jobs.deploy || {}).needs) || []).includes('migrate')) return 'deploy needs: migrate';
      if (/alembic/.test(JSON.stringify(r.wf.jobs.deploy))) return 'run the migration only in the migrate job, not again in deploy';
      const ok = run('push:main'); if (!RAN(ok, 'migrate')) return 'migrate must succeed on push to main (OIDC credentials + DATABASE_URL)'; if (!RAN(ok, 'deploy')) return 'deploy must succeed after migrate';
      if (!JOBS(ok, 'migrate')[0].migrated) return 'the migration did not run';
      const bad = run('push:main', { migrationFails: true }); return JOBS(bad, 'deploy').some(j => j.status === 'success') ? 'when the migration fails, deploy must be skipped' : true; } },
  next: `Code and schema ship safely. Next: <b>releases</b> people can trust: versions, checksums, SBOMs and signed provenance.`,
  cheat: [['alembic revision -m "msg"', 'new migration'], ['alembic upgrade head', 'apply'], ['test → migrate → deploy', 'order via needs'], ['env: DATABASE_URL: ${{ secrets.DATABASE_URL }}', 'secret to one step'], ['expand → backfill → contract', 'zero downtime'], ['snapshot + roll forward', 'recovery']]
});

/* ============ 15 RELEASES, SBOM, PROVENANCE ============ */
LESSONS.push({
  id: 'releases', num: 15, cat: 'sec', layer: 5, mins: 16,
  title: 'Releases, SBOMs & Provenance', short: 'Tag-triggered releases, checksums, SBOM, signed build attestations',
  overview: `<p>A <b>release</b> turns a commit into a versioned, downloadable artifact. A trustworthy release pipeline triggers on a <b>tag</b> (<code>v1.4.0</code>), builds once, publishes <b>checksums</b>, an <b>SBOM</b> (software bill of materials: every package inside) and a signed <b>provenance attestation</b> proving which workflow, commit and runner built it. These are the core of SLSA supply-chain levels.</p>`,
  hook: `<b>"Tag → build once → checksum + SBOM + attestation → release."</b>`,
  why: `After SolarWinds and xz-utils, buyers and regulators ask "what's in your software and who built it?". SBOMs (US Executive Order 14028, EU Cyber Resilience Act) and provenance (SLSA, Sigstore) are now standard asks for cloud and security teams.`,
  scene: { type: 'graph', nodes: [
    { id: 'tag', x: 100, y: 240, icon: 'key', label: 'git tag v1.4.0', sub: 'push tag' },
    { id: 'build', x: 320, y: 240, icon: 'box', label: 'build once', sub: 'dist/app.tar.gz' },
    { id: 'sum', x: 560, y: 80, icon: 'list', label: 'checksum', sub: 'sha256sum' },
    { id: 'sbom', x: 560, y: 240, icon: 'book', label: 'SBOM', sub: 'syft → SPDX' },
    { id: 'att', x: 560, y: 400, icon: 'shield', label: 'provenance', sub: 'attest-build-provenance' },
    { id: 'rel', x: 830, y: 240, icon: 'pkg', label: 'GitHub Release', sub: 'gh release create' }
  ], edges: [{ a: 'tag', b: 'build' }, { a: 'build', b: 'sum' }, { a: 'build', b: 'sbom' }, { a: 'build', b: 'att' }, { a: 'sum', b: 'rel' }, { a: 'sbom', b: 'rel' }, { a: 'att', b: 'rel' }] },
  steps: [
    { t: 'Tag-triggered releases', sub: 'on: push: tags: ["v*"]',
      body: `<p>Versions follow <b>SemVer</b> (<code>MAJOR.MINOR.PATCH</code>). Pushing an annotated tag triggers the release workflow: <code>on: push: tags: ["v*"]</code>. <code>github.ref_name</code> holds the tag (<code>v1.4.0</code>). Protect tags with a ruleset so only maintainers can create <code>v*</code> tags.</p>`,
      analogy: `The tag is the <b>"ready to ship" stamp</b>; stamping a box is what sends it to the loading dock.`,
      hook: `<b>"Tags trigger releases; ref_name is the version."</b>`,
      words: ['SemVer', 'on: push: tags', 'github.ref_name', 'tag protection', 'annotated tag'],
      flow: { from: 'tag', to: 'build', label: 'TRIGGER', detail: ['refs/tags/v1.4.0'], color: 'blue' }, focus: ['tag', 'build'],
      cmds: [{ c: 'git tag -a v1.4.0 -m "Invoices in multiple currencies"\ngit push origin v1.4.0', o: 'To github.com:rmctech-ai/app.git\n * [new tag]         v1.4.0 -> v1.4.0', k: 'git' }] },
    { t: 'Build once, checksum everything', sub: 'sha256sum',
      body: `<p>Build the artifact <b>once</b> and promote that exact file everywhere (never rebuild per environment). Publish a SHA-256 <b>checksum</b> next to it so anyone can verify the download wasn't corrupted or swapped: <code>sha256sum -c</code>.</p>`,
      analogy: `A checksum is a <b>tamper-evident seal</b>: if the number doesn't match, someone opened the box.`,
      hook: `<b>"Same bytes everywhere, verified by hash."</b>`,
      words: ['build once', 'artifact promotion', 'sha256sum', 'integrity', 'checksums.txt'],
      flow: { from: 'build', to: 'sum', label: 'HASH', detail: ['b5bb9d80…4944c'], color: 'green' }, focus: ['build', 'sum'],
      cmds: [{ c: 'tar czf dist/app.tar.gz src requirements.txt\nsha256sum dist/app.tar.gz > checksums.txt\nsha256sum -c checksums.txt', o: 'dist/app.tar.gz: OK', k: 'cli' }] },
    { t: 'SBOM: what is inside', sub: 'syft → SPDX / CycloneDX',
      body: `<p>An <b>SBOM</b> lists every component and version in your artifact or image. Generate it in the pipeline (<code>syft dir:. -o spdx-json</code>, or <code>docker/build-push-action</code> with <code>sbom: true</code>) and publish it with the release. When the next Log4Shell lands, you search SBOMs instead of guessing.</p>`,
      analogy: `An SBOM is the <b>ingredients label</b> on food: you can check for the allergen in seconds.`,
      hook: `<b>"No SBOM, no idea if you're affected."</b>`,
      words: ['SBOM', 'syft', 'SPDX', 'CycloneDX', 'Grype', 'vulnerability response'],
      flow: { from: 'build', to: 'sbom', label: 'CATALOG', detail: ['142 packages'], color: 'amber' }, focus: ['sbom'],
      cmds: [{ c: 'syft dir:. -o spdx-json=sbom.spdx.json\ngrype sbom:sbom.spdx.json --fail-on high', o: '✔ Cataloged packages [142 packages]\nWrote SBOM to sbom.spdx.json\nNo vulnerabilities found', k: 'tool' }] },
    { t: 'Signed provenance', sub: 'actions/attest-build-provenance',
      body: `<p>A <b>provenance attestation</b> is a signed statement: "this file, with this hash, was built by workflow <code>release.yml</code> at commit X on a GitHub-hosted runner". <code>actions/attest-build-provenance</code> signs it with Sigstore using the job's OIDC token, so it needs <code>id-token: write</code> and <code>attestations: write</code>. Consumers verify with <code>gh attestation verify</code>.</p>`,
      analogy: `Provenance is the <b>notarized certificate of origin</b> that travels with the shipment.`,
      hook: `<b>"Prove who built it, from what."</b>`,
      words: ['provenance', 'SLSA', 'Sigstore', 'attestations: write', 'gh attestation verify'],
      flow: { from: 'build', to: 'att', label: 'SIGN', detail: ['OIDC → Sigstore', 'transparency log'], color: 'purple' }, focus: ['att'],
      cmds: [{ c: 'gh attestation verify dist/app.tar.gz --owner rmctech-ai', o: 'Loaded digest sha256:b5bb9d80…4944c for file://dist/app.tar.gz\n✓ Verification succeeded!\n\nsha256:b5bb9d80…4944c was attested by:\nREPO           PREDICATE_TYPE                  WORKFLOW\nrmctech-ai/app https://slsa.dev/provenance/v1  .github/workflows/release.yml@refs/tags/v1.4.0', k: 'gh' }] },
    { t: 'Publish the release', sub: 'gh release create',
      body: `<p>Finally create the GitHub Release with notes and attach the artifact, checksums and SBOM: <code>gh release create v1.4.0 dist/app.tar.gz checksums.txt sbom.spdx.json --generate-notes</code>. This needs <code>contents: write</code>, granted to the <b>release job only</b>. Deploy pipelines then pull that exact versioned artifact.</p>`,
      analogy: `The release page is the <b>shop window</b>: product, receipt (checksum), ingredients (SBOM) and certificate (attestation) side by side.`,
      hook: `<b>"contents: write only where you release."</b>`,
      words: ['GitHub Release', 'gh release create', '--generate-notes', 'contents: write', 'release assets'],
      flow: { from: 'att', to: 'rel', label: 'PUBLISH', detail: ['3 assets + notes'], color: 'green' }, focus: ['rel'],
      cmds: [{ c: 'gh release create v1.4.0 dist/app.tar.gz checksums.txt sbom.spdx.json --generate-notes', o: 'https://github.com/rmctech-ai/app/releases/tag/v1.4.0', k: 'gh' }] }
  ],
  summary: { title: 'Releases you can trust', sub: 'Tag · checksum · SBOM · provenance', text: `<p>Trigger on <code>v*</code> tags; build once; publish <code>sha256sum</code> checksums, an SBOM (syft) and a signed provenance attestation (<code>id-token: write</code> + <code>attestations: write</code>); create the release with <code>gh release create</code> using <code>contents: write</code> only in that job.</p>` },
  quiz: [
    { q: 'What does an SBOM tell you?', a: ['Who approved the PR', 'Every component and version inside the artifact', 'The build time', 'The AWS bill'], c: 1, why: 'An ingredients list for software.' },
    { q: 'attest-build-provenance needs which permissions?', a: ['contents: write only', 'id-token: write and attestations: write', 'packages: read', 'none'], c: 1, why: 'OIDC signing + attestation storage.' },
    { q: 'Why build once and promote, instead of rebuilding per environment?', a: ['Saves disk', 'The exact tested bytes reach production', 'GitHub requires it', 'Faster tests'], c: 1, why: 'Rebuilds can differ.' },
    { q: 'How does a user check a downloaded file was not swapped?', a: ['File size', 'Compare its SHA-256 with the published checksum / verify the attestation', 'Open it', 'Rename it'], c: 1, why: 'Hashes detect any change.' }
  ],
  challenge: { task: 'Write a release workflow triggered by tags v*: job "release" (contents: write, id-token: write, attestations: write) checks out, builds (tar czf dist/app.tar.gz src), runs sha256sum, generates an SBOM with syft, attests with actions/attest-build-provenance@v2 (subject-path: dist/app.tar.gz) and runs gh release create ${{ github.ref_name }} … It must NOT run on a push to main.',
    event: 'tag:v1.2.0',
    hint: Y('name: Release', 'on:', '  push:', '    tags: ["v*"]', 'permissions:', '  contents: read', 'jobs:', '  release:', '    runs-on: ubuntu-latest', '    permissions:', '      contents: write', '      id-token: write', '      attestations: write', '    steps:', '      - uses: actions/checkout@v4', '      - run: tar czf dist/app.tar.gz src', '      - run: sha256sum dist/app.tar.gz > checksums.txt', '      - run: syft dir:. -o spdx-json=sbom.spdx.json', '      - uses: actions/attest-build-provenance@v2', '        with:', '          subject-path: dist/app.tar.gz', '      - run: gh release create ${{ github.ref_name }} dist/app.tar.gz checksums.txt sbom.spdx.json --generate-notes', '        env:', '          GH_TOKEN: ${{ github.token }}'),
    starter: Y('name: Release', 'on:', '  push:', '    branches: [main]', 'permissions: write-all', 'jobs:', '  release:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v4', '      - run: tar czf dist/app.tar.gz src', '      - run: gh release create v1.0.0 dist/app.tar.gz'),
    check: (r, run) => { if (r.error) return r.error; if (FIND(r, /write-all/).length) return 'drop permissions: write-all; grant contents/id-token/attestations: write on the release job only';
      const t = run('tag:v1.2.0'); if (!t.triggered) return 'trigger on tags matching v*: ' + t.reason;
      if (run('push:main').triggered) return 'the release workflow must NOT run on a push to main';
      const j = JOBS(t, 'release')[0]; if (!j) return 'add a job named release'; if (j.status !== 'success') { const st = j.steps.find(s => s.status === 'failure'); return 'release job failed' + (st ? ': ' + st.log[st.log.length - 1] : ''); }
      if (!j.checksum) return 'publish a checksum with sha256sum'; if (!j.sbom) return 'generate an SBOM with syft'; if (!j.attested) return 'attest with actions/attest-build-provenance (subject-path: dist/app.tar.gz)';
      if (!j.release) return 'create the release with gh release create'; return j.release === 'v1.2.0' ? true : 'use ${{ github.ref_name }} as the release tag (it was ' + j.release + ')'; } },
  next: `You have every building block. Final lesson: wire them into one <b>end-to-end DevSecOps pipeline</b>.`,
  cheat: [['on: push: tags: ["v*"]', 'release trigger'], ['${{ github.ref_name }}', 'the tag'], ['sha256sum f > checksums.txt', 'integrity'], ['syft dir:. -o spdx-json=sbom.spdx.json', 'SBOM'], ['actions/attest-build-provenance@v2', 'provenance'], ['gh release create $TAG files --generate-notes', 'publish']]
});

/* ============ 16 CAPSTONE ============ */
LESSONS.push({
  id: 'capstone', num: 16, cat: 'ops', layer: 6, mins: 25,
  title: 'Capstone: End-to-End DevSecOps Pipeline', short: 'PR gates → image → migrate → dev → approved prod',
  overview: `<p>One workflow, the whole journey. On a <b>pull request</b>: style, test and security gates only. On a <b>push to main</b>: the same gates, then build and push the image to ECR (OIDC), run the database migration, deploy to <b>dev</b>, and finally deploy to <b>production</b> behind an environment with required reviewers. Every job has least-privilege permissions, every action is pinned, and nothing deploys unless every gate is green.</p>`,
  hook: `<b>"Gates on every PR, the full path on main, humans approve prod."</b>`,
  why: `This is the pipeline interviewers ask you to whiteboard, and the one you'd build in your first months as a cloud or DevSecOps engineer. It combines lessons 1–15 into a portfolio-ready project.`,
  scene: { type: 'graph', nodes: [
    { id: 'pr', x: 80, y: 240, icon: 'laptop', label: 'PR / push', sub: 'trigger' },
    { id: 'gates', x: 250, y: 240, icon: 'shield', label: 'gates', sub: 'style · test · security' },
    { id: 'img', x: 430, y: 110, icon: 'box', label: 'image → ECR', sub: 'OIDC, :sha tag' },
    { id: 'mig', x: 430, y: 370, icon: 'disk', label: 'migrate', sub: 'alembic, secret URL' },
    { id: 'dev', x: 640, y: 240, icon: 'server', label: 'deploy dev', sub: 'automatic' },
    { id: 'prod', x: 850, y: 240, icon: 'cloud', label: 'deploy prod', sub: 'environment approval' }
  ], edges: [{ a: 'pr', b: 'gates' }, { a: 'gates', b: 'img' }, { a: 'gates', b: 'mig' }, { a: 'img', b: 'dev' }, { a: 'mig', b: 'dev' }, { a: 'dev', b: 'prod', label: 'approve' }] },
  steps: [
    { t: 'Triggers and global settings', sub: 'PRs and main, read-only by default',
      body: `<p>Trigger on <code>pull_request</code> to main and <code>push</code> to main. Set top-level <code>permissions: contents: read</code>, and a <code>concurrency</code> group so two pushes don't deploy at once. Jobs that need AWS add <code>id-token: write</code> themselves.</p>`,
      analogy: `Set the <b>house rules at the door</b>: read-only for everyone, extra keys only for the people who need them.`,
      hook: `<b>"Read-only by default, write where needed."</b>`,
      words: ['pull_request', 'push', 'permissions', 'concurrency', 'cancel-in-progress'],
      flow: { from: 'pr', to: 'gates', label: 'START', detail: ['PR → gates only', 'main → full path'], color: 'blue' }, focus: ['pr', 'gates'],
      cmds: [{ c: 'on:\n  pull_request:\n    branches: [main]\n  push:\n    branches: [main]\npermissions:\n  contents: read\nconcurrency:\n  group: deploy-${{ github.ref }}\n  cancel-in-progress: false', f: 'pipeline.yml', o: '', k: 'yaml' }] },
    { t: 'Gates in parallel', sub: 'style, test, security',
      body: `<p>Three independent jobs run on every PR and push: <b>style</b> (format check + lint), <b>test</b> (with coverage floor) and <b>security</b> (pip-audit, bandit, checkov, gitleaks). They become the required status checks on main.</p>`,
      analogy: `Three <b>inspectors working side by side</b>; the shipment waits for all three stamps.`,
      hook: `<b>"Three gates, three required checks."</b>`,
      words: ['parallel gates', 'required checks', 'SAST', 'SCA', 'IaC scan', 'secrets scan'],
      focus: ['gates'],
      cmds: [{ c: 'gh pr checks 31', o: 'security  pass  41s\nstyle     pass  11s\ntest      pass  52s', k: 'gh' }] },
    { t: 'Build the image and migrate', sub: 'Only on main',
      body: `<p><b>image</b> and <b>migrate</b> both <code>needs: [style, test, security]</code> and <code>if: github.ref == 'refs/heads/main'</code>. The image is tagged with <code>github.sha</code> and pushed to ECR with OIDC credentials; the migration reads <code>DATABASE_URL</code> from secrets.</p>`,
      analogy: `Only <b>approved designs</b> go to the factory floor and the foundation crew.`,
      hook: `<b>"Main only: build once, migrate once."</b>`,
      words: ['if: refs/heads/main', 'ECR', ':sha tag', 'migration job', 'OIDC'],
      flow: { from: 'gates', to: 'img', label: 'MAIN ONLY', detail: ['image :9f2c1ab'], color: 'green' }, focus: ['img', 'mig'],
      cmds: [{ c: 'aws ecr describe-images --repository-name raul-app --query "imageDetails[0].imageTags"', o: '[\n    "9f2c1ab7e4d3c2b1a0f9e8d7c6b5a4f3e2d1c0b9"\n]', k: 'cli' }] },
    { t: 'Dev, then approved prod', sub: 'Environments',
      body: `<p><b>deploy-dev</b> needs image and migrate and runs automatically. <b>deploy-prod</b> needs deploy-dev and uses <code>environment: production</code>, whose protection rules require a reviewer, so a human approves the exact build that just ran in dev. Use different IAM roles per environment.</p>`,
      analogy: `A <b>dress rehearsal</b> in dev, then the director signs off before opening night.`,
      hook: `<b>"Same artifact, dev first, approval for prod."</b>`,
      words: ['environment: production', 'required reviewers', 'promotion', 'per-env IAM role'],
      flow: { from: 'dev', to: 'prod', label: 'APPROVE', detail: ['reviewer: raul ✓'], color: 'purple' }, focus: ['dev', 'prod'],
      cmds: [{ c: 'gh run view --job deploy-prod', o: 'deploy-prod  Waiting for review: production needs approval to start deploying changes.', k: 'gh' }] },
    { t: 'Operate it', sub: 'Measure and improve',
      body: `<p>Track DORA metrics (deploy frequency, lead time, change failure rate, time to restore), keep the rollback workflow from Lesson 9 tested, let Dependabot update pinned actions, and review the pipeline's IAM roles quarterly. A pipeline is a product: it needs owners and maintenance.</p>`,
      analogy: `A pipeline is a <b>factory line</b>: measure throughput and defects, and service the machines.`,
      hook: `<b>"Measure DORA, rehearse rollback, update pins."</b>`,
      words: ['DORA metrics', 'rollback drill', 'Dependabot', 'IAM review', 'ownership'],
      cloud: `Portfolio idea: build this for a small Flask or FastAPI app with a real ECR repo, an RDS (or Aurora Serverless) database and ECS/Lambda targets, then document the architecture and DORA numbers in your README.`,
      cmds: [{ c: 'gh run list --workflow pipeline.yml --limit 5 --json conclusion,createdAt --jq ".[].conclusion"', o: '"success"\n"success"\n"failure"\n"success"\n"success"', k: 'gh' }] }
  ],
  summary: { title: 'A complete DevSecOps pipeline', sub: 'Capstone', text: `<p>PRs run style, test and security gates. Main adds image → ECR (OIDC, :sha tag), a secret-driven migration, automatic dev deploy and an approval-gated production deploy. Least privilege, pinned actions, concurrency control, DORA metrics and a tested rollback complete it.</p>` },
  quiz: [
    { q: 'On a pull request, which jobs should run?', a: ['Everything including prod deploy', 'Only the gates (style, test, security)', 'Nothing', 'Only deploy-dev'], c: 1, why: 'PRs are validated, not deployed.' },
    { q: 'What makes deploy-prod wait for a human?', a: ['sleep 3600', 'environment: production with required reviewers', 'if: false', 'a cron trigger'], c: 1, why: 'Environment protection rules.' },
    { q: 'Why tag images with github.sha?', a: ['Shorter names', 'Each image maps to exactly one commit and never changes', 'ECR requires it', 'Faster pushes'], c: 1, why: 'Immutable, traceable.' },
    { q: 'Where should id-token: write be granted?', a: ['Top level for all jobs', 'Only on jobs that assume AWS roles', 'Nowhere', 'Only on PRs'], c: 1, why: 'Least privilege.' }
  ],
  challenge: { task: 'Complete the pipeline: on PRs only style, test and security run; on push to main, image and migrate (both needing the 3 gates, main only), then deploy-dev (needs image + migrate), then deploy-prod (needs deploy-dev, environment: production). All AWS jobs use OIDC. No findings above MEDIUM.',
    event: 'push:main',
    hint: Y('name: Pipeline', 'on:', '  pull_request:', '    branches: [main]', '  push:', '    branches: [main]', 'permissions:', '  contents: read', 'concurrency:', '  group: deploy-${{ github.ref }}', '  cancel-in-progress: false', 'jobs:', '  style:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v4', '      - run: pip install ruff', '      - run: ruff format --check .', '      - run: ruff check .', '  test:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v4', '      - run: pip install -r requirements.txt pytest-cov', '      - run: pytest --cov=src --cov-fail-under=80', '  security:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v4', '      - run: pip install pip-audit bandit checkov', '      - run: pip-audit -r requirements.txt', '      - run: bandit -r src', '      - run: checkov -d infra', '  image:', '    needs: [style, test, security]', "    if: github.ref == 'refs/heads/main'", '    runs-on: ubuntu-latest', '    permissions:', '      contents: read', '      id-token: write', '    steps:', '      - uses: actions/checkout@v4', ...OIDC, '      - uses: aws-actions/amazon-ecr-login@v2', '        id: login-ecr', '      - uses: docker/build-push-action@v6', '        with:', '          push: true', '          tags: ${{ steps.login-ecr.outputs.registry }}/raul-app:${{ github.sha }}', '  migrate:', '    needs: [style, test, security]', "    if: github.ref == 'refs/heads/main'", '    runs-on: ubuntu-latest', '    permissions:', '      contents: read', '      id-token: write', '    steps:', '      - uses: actions/checkout@v4', ...OIDC, '      - run: pip install -r requirements.txt', '      - run: alembic upgrade head', '        env:', '          DATABASE_URL: ${{ secrets.DATABASE_URL }}', '  deploy-dev:', '    needs: [image, migrate]', '    runs-on: ubuntu-latest', '    environment: dev', '    permissions:', '      contents: read', '      id-token: write', '    steps:', ...OIDC, '      - run: aws ecs update-service --cluster dev --service raul-app --force-new-deployment', '  deploy-prod:', '    needs: deploy-dev', '    runs-on: ubuntu-latest', '    environment: production', '    permissions:', '      contents: read', '      id-token: write', '    steps:', ...OIDC, '      - run: aws ecs update-service --cluster prod --service raul-app --force-new-deployment'),
    starter: Y('name: Pipeline', 'on:', '  pull_request:', '    branches: [main]', '  push:', '    branches: [main]', 'permissions:', '  contents: read', 'jobs:', '  test:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v4', '      - run: pip install -r requirements.txt', '      - run: pytest', '  deploy-prod:', '    needs: test', '    runs-on: ubuntu-latest', '    permissions:', '      contents: read', '      id-token: write', '    steps:', ...OIDC, '      - run: aws ecs update-service --cluster prod --service raul-app --force-new-deployment'),
    check: (r, run) => { if (r.error) return r.error; const jobs = r.wf.jobs || {};
      for (const j of ['style', 'test', 'security', 'image', 'migrate', 'deploy-dev', 'deploy-prod']) if (!jobs[j]) return 'add a job named ' + j;
      if (FIND(r, /^(HIGH|CRITICAL)/).length) return 'fix the security findings: ' + FIND(r, /^(HIGH|CRITICAL)/)[0].msg;
      const need = (j, list) => list.every(n => [].concat(jobs[j].needs || []).includes(n));
      if (!need('image', ['style', 'test', 'security']) || !need('migrate', ['style', 'test', 'security'])) return 'image and migrate need: [style, test, security]';
      if (!need('deploy-dev', ['image', 'migrate'])) return 'deploy-dev needs: [image, migrate]'; if (!need('deploy-prod', ['deploy-dev'])) return 'deploy-prod needs: deploy-dev';
      const envOf = j => { const e = jobs[j].environment; return e && typeof e === 'object' ? e.name : e; }; if (envOf('deploy-prod') !== 'production') return 'deploy-prod must use environment: production';
      const pr = run('pull_request:main'); for (const g of ['style', 'test', 'security']) if (!RAN(pr, g)) return `on a pull request, ${g} must succeed`;
      for (const d of ['image', 'migrate', 'deploy-dev', 'deploy-prod']) if (JOBS(pr, d).some(x => x.status === 'success')) return `on a pull request, ${d} must NOT run (add if: github.ref == 'refs/heads/main')`;
      const m = run('push:main'); for (const j of ['style', 'test', 'security', 'image', 'migrate', 'deploy-dev', 'deploy-prod']) if (!RAN(m, j)) { const J = JOBS(m, j)[0]; const st = J && J.steps.find(s => s.status === 'failure'); return `on push to main, ${j} must succeed` + (st ? ': ' + st.log[st.log.length - 1] : J && J.reason ? ' (' + J.reason + ')' : ''); }
      if (!['image', 'migrate', 'deploy-dev', 'deploy-prod'].every(j => (JOBS(m, j)[0].aws || {}).mode === 'oidc')) return 'every AWS job must use OIDC (role-to-assume)';
      if (!JOBS(m, 'image')[0].pushed) return 'image must push to ECR'; if (!JOBS(m, 'migrate')[0].migrated) return 'migrate must run alembic upgrade head';
      const bad = run('push:main', { failTests: true }); return ['image', 'migrate', 'deploy-dev', 'deploy-prod'].some(j => JOBS(bad, j).some(x => x.status === 'success')) ? 'when tests fail, nothing may deploy' : true; } },
  next: `🎉 You finished CI/CD Explorer! Next: <b>Docker & Kubernetes Explorer</b>, where the images you push here get built and orchestrated.`,
  cheat: [['PR: style · test · security', 'gates'], ["if: github.ref == 'refs/heads/main'", 'main-only jobs'], ['image ⟂ migrate → deploy-dev → deploy-prod', 'order'], ['environment: production', 'approval'], ['id-token: write per AWS job', 'least privilege'], ['DORA + rollback drill', 'operate']]
});
