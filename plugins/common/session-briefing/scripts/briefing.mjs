// 세션 시작 브리핑. 출력은 매 세션 맥락(토큰)에 들어가므로 평소엔 한 줄, 기준과 다를 때만 펼친다.
// 사용: node briefing.mjs          → 세션 시작용(요약/펼침)
//       node briefing.mjs --full   → 요청 시 전체 표(하는 일 포함)
//       node briefing.mjs --guideline → 대화가 요약되거나 비워진 뒤 지침만 다시 싣기
//       node briefing.mjs --selftest
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFileSync, readdirSync, writeFileSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LABEL = {
  synced: '계정 연동', session: '환경 자동설치', project: '이 리포 전용',
  local: '이 리포(나만)', user: '내 PC 설정', managed: '관리자 지정',
};
const FAIL = '[세션 브리핑] 첫 답변 맨 위에 "플러그인 목록을 가져오지 못함" 한 줄만 쓸 것.';

export function parseCost(text) {
  const m = /Always-on:\s*~?([\d.]+)(k?)\s*tok/.exec(text);
  return m ? Math.round(parseFloat(m[1]) * (m[2] ? 1000 : 1)) : null;
}

// 실제 목록(list)과 기준(expected.plugins)을 비교해 문제 줄 목록을 돌려준다.
export function diagnose(list, expected) {
  const byName = {};
  for (const p of list) (byName[String(p.id).split('@')[0]] ??= []).push(p);
  const issues = [];
  for (const [name, want] of Object.entries(expected)) {
    const got = byName[name] ?? [];
    const on = got.filter(p => p.enabled !== false);
    if (!got.length) { if (!want.optional) issues.push(`⚠ 빠짐: ${name}`); }
    else if (!on.length) issues.push(`⏸ 꺼짐: ${name}`);
    if (got.length > 1) issues.push(`🔁 중복: ${name} (${got.map(p => LABEL[p.scope] ?? p.scope).join(' + ')})`);
    for (const p of on) if (want.version && p.version !== want.version)
      issues.push(`🔄 버전 다름: ${name} 기준 ${want.version} → 실제 ${p.version}`);
  }
  for (const name of Object.keys(byName)) if (!(name in expected)) issues.push(`➕ 기준에 없음: ${name}`);
  return issues;
}

// 파일 경로들 중 가장 최근 날짜의 작업 기록(이름 형식: 날짜-주제.md 또는 session-날짜[-주제].md).
// 같은 날 여러 개면 선후를 알 수 없어 모두 돌려준다.
export function latestRecords(paths) {
  const day = p => /(?:^|\/)(?:session-)?(\d{4}-\d{2}-\d{2})[^/]*\.md$/.exec(p)?.[1] ?? '';
  const last = paths.map(day).sort().at(-1);
  return last ? paths.filter(p => day(p) === last).sort() : [];
}

// 새 세션이 지난 작업을 이어받도록 기록 위치만 알려준다(내용은 필요할 때만 읽어 토큰을 아낀다).
function printRecords() {
  // shortcut: 세션을 연 리포 하나만 봄, 기록을 다른 리포에 두는 프로젝트까지 자동으로 잇고 싶어지면 확장.
  const latest = latestRecords(['sessions', 'docs/sessions'].flatMap(dir => {
    try { return readdirSync(join(process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), dir)).map(n => `${dir}/${n}`); } catch { return []; }
  }));
  if (latest.length) console.log(`\n[지난 작업] 이 리포의 최근 작업 기록: ${latest.join(', ')}
이전 작업과 이어지는 요청이면 답하기 전에 읽고 결정 사항·남은 일을 이어받을 것(사용자에게 다시 묻지 않기). 기록은 작성 당시 상태이므로 현재 파일과 다르면 현재를 따를 것. 읽었으면 답변에 "📒 이어받음: 파일이름" 한 줄을 붙일 것.`);
}

// 클라우드는 준비 스크립트 결과를 며칠 재사용해 지침 파일이 옛것일 수 있다 → 저장소의 최신 원본을 직접 받아 비교한다.
const RAW = 'https://raw.githubusercontent.com';
const REPO = process.env.BRIEFING_REPO_URL ?? `${RAW}/CastleQ/sunggyu_ai_setup/main`;
const PLUGIN = `${REPO}/plugins/common/session-briefing`;
// 이 제목으로 시작하는 파일엔 그 PC에만 필요한 규칙만 있다 → 저장소 지침을 함께 싣고, 부딪히면 PC 규칙을 우선한다.
const PC_RULES = '# 사용자(CastleQ) 지침 — 회사 PC용';
// 주소들을 한 번에 받아 순서대로 돌려준다(못 받은 것은 null). Node의 fetch는 클라우드 프록시를 쓰지 않아 curl로 받는다.
async function get(urls, seconds) {
  const end = '\n--briefing-end--';
  try {
    const { stdout } = await run('curl', ['-sSL', '-m', String(seconds), '-w', `${end}%{http_code}\n`, ...urls],
      { encoding: 'utf8', timeout: seconds * 1000, maxBuffer: 1 << 25 }).catch(e => e.killed ? { stdout: '' } : e);
    const parts = stdout.split(/\n--briefing-end--(\d+)\n/);
    return urls.map((_, i) => parts[i * 2 + 1] === '200' ? parts[i * 2] : null);
  } catch { return urls.map(() => null); }
}

async function liveGuideline() {
  const [text] = await get([`${PLUGIN}/guidelines/CLAUDE.md`], 5);
  return text?.startsWith('# 사용자(CastleQ) 개인 지침') ? text.trimEnd() : null;
}

// have: 이 환경의 지침 파일(없으면 null), live: 저장소 최신본(못 받으면 null), bundled: 플러그인 안 사본.
// apply가 있으면 이 대화에 그 지침을 적용한다. 사본은 파일보다 옛것일 수 있어 비교만 하고, PC에 저장소 지침 파일이 없을 때(파일 없음, PC 전용 규칙만 있음)만 적용한다.
export function judgeGuideline({ have, live, bundled, setup, cloud }) {
  // PC에 지침 파일이 없으면 저장소 지침을 싣는다 → PC마다 파일을 만들 필요가 없다.
  if (have === null && !cloud) return { status: '✓(저장소에서 받음)', apply: live ?? bundled };
  // 일반 대화(claude.ai)엔 준비 스크립트가 없어 파일이 원래 없다 → my-guidelines 스킬이 담당.
  // 준비 스크립트가 돌았는지는 그 스크립트가 먼저 쓰는 settings.json(언어)으로 판단(CLAUDE_CODE_REMOTE는 대화에서도 true였음).
  if (have === null && !setup) return { status: '대화 설정' };
  if (have?.startsWith(PC_RULES)) return { status: '✓(PC 전용 규칙 포함)', apply: live ?? bundled, pcRules: have };
  if (have === (live ?? bundled)) return { status: '✓' };
  const status = have === null ? '없음' : '다름';
  if (live === null) return { status };
  return cloud ? { status: '✓(최신으로 갱신)', apply: live, write: true } : { status, apply: live };
}

async function checkGuideline() {
  const read = p => { try { return readFileSync(p, 'utf8').trimEnd(); } catch { return null; } };
  const home = join(homedir(), '.claude');
  return judgeGuideline({
    have: read(join(home, 'CLAUDE.md')),
    live: await liveGuideline(),
    bundled: read(join(ROOT, 'guidelines', 'CLAUDE.md')),
    setup: /"language":\s*"korean"/.test(read(join(home, 'settings.json')) ?? ''),
    cloud: process.env.CLAUDE_CODE_REMOTE === 'true',
  });
}

function applyGuideline({ apply, write, pcRules }) {
  if (!apply) return;
  // 클라우드의 파일은 저장소에서 받은 복사본이라 덮어써도 된다. PC의 파일은 직접 고친 것일 수 있어 건드리지 않는다.
  if (write) try { writeFileSync(join(homedir(), '.claude', 'CLAUDE.md'), apply + '\n'); } catch {}
  const why = pcRules ? '이 PC의 ~/.claude/CLAUDE.md에는 PC 전용 규칙만 있어 저장소의 개인 지침을 싣는다. 둘 다 지키고, 부딪히면 맨 아래의 PC 전용 규칙을 따를 것'
    : '이 환경의 ~/.claude/CLAUDE.md가 없거나 저장소와 달라 최신본을 싣는다. 두 내용이 다르면 아래를 따를 것';
  console.log(`\n[최신 개인 지침] ${why}(사용자에게 따로 설명하지 않기).\n${apply}`);
  // 우선이라고 말로만 적으면 AI가 놓쳐서(시험 3번 모두) PC 규칙을 저장소 지침 뒤에 한 번 더 싣는다.
  if (pcRules) console.log(`\n[PC 전용 규칙 — 위 개인 지침과 부딪히면 이 규칙이 우선]\n${pcRules}`);
}

async function cost(name) {
  try {
    const { stdout } = await run('claude', ['plugin', 'details', name], { encoding: 'utf8', timeout: 10000 });
    return parseCost(stdout);
  } catch { return null; }
}

// 데스크톱 앱은 계정 플러그인을 대화에 직접 넣어 `claude plugin list`에 안 나온다 → 앱이 이 플러그인 옆에 둔 목록을 읽는다.
export function appPlugins(list, expected, dir = join(ROOT, '..')) {
  const read = (...p) => JSON.parse(readFileSync(join(dir, ...p), 'utf8'));
  const known = new Set(list.filter(p => p.scope === 'synced').map(p => String(p.id).split('@')[0]));
  try {
    return read('manifest.json').plugins.flatMap(({ id }) => {
      try {
        const { name, version } = read(id, '.claude-plugin', 'plugin.json');
        return name in expected && !known.has(name) ? [{ id: `${name}@synced`, version, scope: 'synced', enabled: true }] : [];
      } catch { return []; }
    });
  } catch { return []; }
}

// 켜진 것 중 하나라도 못 구했으면 합계를 숫자로 말하지 않는다(null).
export function totalCost(list, costs) {
  const on = costs.filter((_, i) => list[i].enabled !== false);
  return on.includes(null) ? null : on.reduce((s, c) => s + c, 0);
}

export function newer(a, b) {
  const [x, y] = [a, b].map(v => String(v).split('.').map(Number));
  if ([...x, ...y].some(Number.isNaN)) return false;
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0);
  return false;
}

// 새 버전 알림. latest: { 이름: 만든 곳의 최신 버전 }. 돌려주는 값은 { 이름: 알림 문구 }.
// 버전을 저장소에 고정한 플러그인은 저장소를 먼저 고쳐야 하고, 저장소가 이미 새 버전이면 업데이트만 누르면 된다.
export function updateNotices(list, expected, latest) {
  const out = {};
  for (const p of list) {
    const name = String(p.id).split('@')[0];
    if (p.enabled === false || !expected[name]?.latest || out[name]) continue;
    const pinned = expected[name].version;
    const ready = pinned ?? latest[name];
    const to = newer(ready, p.version) ? ready : latest[name];
    if (!newer(to, p.version)) continue;
    const how = to !== ready ? `\`sunggyu_ai_setup\` 저장소로 새 대화를 열고 "${name} 업데이트해줘"라고 말씀하세요.`
      : p.scope === 'synced' ? `Claude 앱에서 설정 → 플러그인 → ${name} → 업데이트를 누르세요.`
      : `이 대화에 "${name} 업데이트해줘"라고 말씀하세요.`;
    out[name] = `⚠️ ${name} 플러그인을 최신 버전으로 업데이트할 수 있습니다(${p.version} → ${to}). 업데이트를 원하시면 ${how}`;
  }
  return out;
}

// 꺼내 쓰는 도구 목록(catalog.md)에서 도구 이름과 고정 주소를 뽑는다.
export function catalogTools(md) {
  const sha = /고정 sha `([0-9a-f]{40})`/.exec(md)?.[1];
  return md.split('\n').flatMap(line => {
    const name = /^\| ([a-z][a-z0-9-]*) \|/.exec(line)?.[1];
    if (!name) return [];
    const url = /`(https:\/\/raw\.githubusercontent\.com\/[^`]*\/[0-9a-f]{40}\/[^`]*)`/.exec(line)?.[1];
    return url ? [{ name, url }] : sha ? [{ name, url: `${RAW}/NomaDamas/k-skill/${sha}/${name}/instruction.md` }] : [];
  });
}

// 꺼내 쓰는 도구는 버전이 없어, 고정한 안내서와 최신 안내서의 내용이 다를 때만 알린다. 두 번 합쳐 최대 5초.
async function toolNotice() {
  const [md] = await get([`${REPO}/plugins/optional/catalog.md`], 2);
  const tools = catalogTools(md ?? '');
  if (!tools.length) return [];
  const texts = await get(tools.flatMap(t => [t.url, t.url.replace(/[0-9a-f]{40}/, 'HEAD')]), 3);
  const changed = tools.filter((_, i) => texts[i * 2] !== null && texts[i * 2 + 1] !== null && texts[i * 2] !== texts[i * 2 + 1]).map(t => t.name);
  return changed.length ? [`⚠️ 꺼내 쓰는 도구 ${changed.length}개를 최신 버전으로 업데이트할 수 있습니다(${changed.join(', ')}). 업데이트를 원하시면 \`sunggyu_ai_setup\` 저장소로 새 대화를 열고 "꺼내 쓰는 도구 업데이트해줘"라고 말씀하세요.`] : [];
}

// 기준 목록도 저장소 최신본을 먼저 쓴다(플러그인 안 사본은 이 플러그인을 업데이트하기 전까지 옛것).
async function loadExpected() {
  const bundled = JSON.parse(readFileSync(join(ROOT, 'expected.json'), 'utf8')).plugins;
  const [text] = await get([`${PLUGIN}/expected.json`], 2);
  try { return JSON.parse(text).plugins ?? bundled; } catch { return bundled; }
}

async function latestVersions(expected) {
  const names = Object.keys(expected).filter(n => expected[n].latest);
  const texts = await get(names.map(n => `${RAW}/${expected[n].latest}`), 3);
  return Object.fromEntries(names.map((n, i) => {
    try { return [n, JSON.parse(texts[i]).version]; } catch { return [n, null]; }
  }));
}

async function main(full, checking) {
  const loading = loadExpected();
  // 새 버전 알림은 대화를 시작할 때만 확인한다.
  const newest = full ? {} : loading.then(latestVersions);
  const tools = full ? [] : toolNotice();
  const { stdout } = await run('claude', ['plugin', 'list', '--json'], { encoding: 'utf8', timeout: 15000 });
  const all = JSON.parse(stdout);
  if (!Array.isArray(all)) throw new Error('not an array');
  const list = all.filter(p => !String(p.id).endsWith('@builtin')); // 앱 기본 내장은 사용자가 관리하는 도구가 아님
  const expected = await loading;
  list.push(...appPlugins(list, expected));
  const names = list.map(p => String(p.id).split('@')[0]);
  const costs = await Promise.all(names.map(cost));
  const total = totalCost(list, costs);
  const updates = full ? {} : updateNotices(list, expected, await newest);
  const notices = [...Object.values(updates), ...await tools];
  // 업데이트 알림이 있는 플러그인은 "버전 다름"을 또 말하지 않는다.
  const issues = diagnose(list, expected).filter(s => !Object.keys(updates).some(n => s.startsWith(`🔄 버전 다름: ${n} `)));
  const { status: guide } = await checking;
  if (guide === '없음' || guide === '다름') issues.push(`📄 개인 지침: ${guide}`);
  const head = full ? '' : `[세션 브리핑] 첫 답변 맨 위에 아래 내용을 그대로 보여줄 것(이후 답변엔 반복 금지).${notices.length ? ' ⚠️ 업데이트 알림은 보여주기만 하고, 사용자가 말하기 전에는 업데이트하지 말 것.' : ''}\n`;

  if (!issues.length && !full) {
    console.log(`${head}🧰 공통 도구 ${list.length}개 정상 · 개인 지침 ${guide} · 상시 ${total === null ? '토큰 확인 못 함' : `약 ${total}토큰`}${notices.map(n => `\n${n}`).join('')}`);
    return;
  }
  const rows = list.map((p, i) => {
    const off = p.enabled === false ? ' (꺼짐)' : '';
    const why = full ? `|${expected[names[i]]?.why ?? '-'}` : '';
    return `|${names[i]}${off}|${LABEL[p.scope] ?? p.scope}|${costs[i] ?? '?'}${why}|`;
  });
  console.log([
    head + (issues.length ? `🧰 기준과 다른 점 ${issues.length}개 · 개인 지침 ${guide}` : `🧰 공통 도구 ${list.length}개 정상 · 개인 지침 ${guide}`),
    ...issues.map(s => `- ${s}`),
    ...notices,
    '',
    full ? '|플러그인|출처|상시 토큰|하는 일|' : '|플러그인|출처|상시 토큰|',
    full ? '|:-|:-|-:|:-|' : '|:-|:-|-:|',
    ...rows,
    `|합계(켜진 것)||${total ?? '확인 못 함'}|${full ? '|' : ''}`,
  ].join('\n'));
}

if (process.argv[2] === '--selftest') {
  const assert = (await import('node:assert')).strict;
  assert.equal(parseCost('  Always-on:   ~641 tok   added'), 641);
  assert.equal(parseCost('Always-on: ~1.2k tok'), 1200);
  assert.equal(parseCost('nothing'), null);
  const exp = { a: { version: '1.0' }, b: { version: null }, c: { version: null }, d: { version: null, optional: true } };
  assert.deepEqual(diagnose([
    { id: 'a@x', scope: 'synced', version: '1.0' }, { id: 'b@x', scope: 'synced' }, { id: 'c@y', scope: 'session' },
  ], exp), []);
  assert.deepEqual(diagnose([
    { id: 'a@inline', scope: 'session', version: '2.0' }, { id: 'a@synced', scope: 'synced', version: '1.0' },
    { id: 'b@x', scope: 'synced', enabled: false }, { id: 'z@x', scope: 'synced' },
  ], exp), ['🔁 중복: a (환경 자동설치 + 계정 연동)', '🔄 버전 다름: a 기준 1.0 → 실제 2.0', '⏸ 꺼짐: b', '⚠ 빠짐: c', '➕ 기준에 없음: z']);
  assert.deepEqual(latestRecords(['2026-11-09-a.md', '2026-12-01-c.md', 'README.md', '2026-12-01-b.md', '2026-12-31-x.txt']), ['2026-12-01-b.md', '2026-12-01-c.md']);
  assert.deepEqual(latestRecords(['sessions/2026-11-01-a.md', 'docs/sessions/session-2026-11-23.md']), ['docs/sessions/session-2026-11-23.md']);
  assert.deepEqual(latestRecords(['README.md']), []);
  const g = { have: '옛', live: '새', bundled: '옛', setup: true, cloud: true };
  assert.deepEqual(judgeGuideline(g), { status: '✓(최신으로 갱신)', apply: '새', write: true });
  assert.deepEqual(judgeGuideline({ ...g, cloud: false }), { status: '다름', apply: '새' });
  assert.deepEqual(judgeGuideline({ ...g, have: '새' }), { status: '✓' });
  assert.deepEqual(judgeGuideline({ ...g, live: null }), { status: '✓' });
  assert.deepEqual(judgeGuideline({ ...g, have: '더 새것', live: null }), { status: '다름' });
  assert.deepEqual(judgeGuideline({ ...g, have: null, setup: false }), { status: '대화 설정' });
  assert.deepEqual(judgeGuideline({ ...g, have: null, setup: false, cloud: false }), { status: '✓(저장소에서 받음)', apply: '새' });
  assert.equal(judgeGuideline({ ...g, have: null, live: null, cloud: false }).apply, '옛');
  const pc = { ...g, cloud: false, have: `${PC_RULES}\n내용` };
  assert.deepEqual(judgeGuideline(pc), { status: '✓(PC 전용 규칙 포함)', apply: '새', pcRules: pc.have });
  assert.equal(judgeGuideline({ ...pc, live: null }).apply, '옛'); // 인터넷이 안 되면 플러그인 안 사본
  assert.deepEqual([newer('7.1.0', '7.0.2'), newer('7.10', '7.9.9'), newer('1.0', '1.0.0'), newer('1.0', '1.1'), newer(null, '1.0'), newer('2.0', undefined)], [true, true, false, false, false, false]);
  {
    const want = { a: { version: '1.0', latest: 'x' }, b: { version: null, latest: 'x' }, c: { version: '1.0' } };
    const say = (id, version, latest, more) => Object.values(updateNotices([{ id, version, scope: 'synced', ...more }], want, latest))[0] ?? '';
    assert.match(say('a@synced', '1.0', { a: '2.0' }), /1\.0 → 2\.0.*sunggyu_ai_setup/); // 저장소를 먼저 고쳐야 함
    assert.match(say('a@synced', '0.9', { a: '2.0' }), /0\.9 → 1\.0.*설정 → 플러그인/); // 저장소는 이미 새 버전
    assert.match(say('a@synced', '0.9', { a: null }), /0\.9 → 1\.0/); // 만든 곳을 못 봐도 저장소 기준으로 알림
    assert.match(say('a@m', '0.9', { a: '1.0' }, { scope: 'user' }), /이 대화에/);
    assert.match(say('b@synced', '1.0', { b: '1.1' }), /1\.0 → 1\.1.*설정 → 플러그인/); // 고정하지 않는 플러그인
    assert.equal(say('a@synced', '1.0', { a: '1.0' }) + say('a@synced', '1.0', { a: null }) + say('c@synced', '0.1', {}) + say('a@synced', '0.9', { a: '2.0' }, { enabled: false }), '');
  }
  const s40 = 'a'.repeat(40);
  assert.deepEqual(catalogTools(`고정 sha \`${s40}\`\n| 스킬 | 언제 |\n| k-one | x | curl |\n| two | x | \`${RAW}/o/r/${s40}/S.md\` |`),
    [{ name: 'k-one', url: `${RAW}/NomaDamas/k-skill/${s40}/k-one/instruction.md` }, { name: 'two', url: `${RAW}/o/r/${s40}/S.md` }]);
  assert.equal(totalCost([{}, { enabled: false }, {}], [100, null, 20]), 120);
  assert.equal(totalCost([{}, {}], [100, null]), null);
  // 데스크톱 앱처럼 manifest.json 옆에 id 이름의 폴더를 두고, 실제 이름은 plugin.json에서 읽는지 본다.
  const dir = mkdtempSync(join(tmpdir(), 'briefing-'));
  try {
    const want = { a: { version: '1.0' } };
    const check = list => diagnose([...list, ...appPlugins(list, want, dir)], want);
    const manifest = plugins => writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ plugins }));
    assert.deepEqual(check([]), ['⚠ 빠짐: a']); // manifest.json 없음
    manifest([{ id: 'p1', name: '임의의-긴-문자열' }, { id: '폴더-없음' }]);
    mkdirSync(join(dir, 'p1', '.claude-plugin'), { recursive: true });
    writeFileSync(join(dir, 'p1', '.claude-plugin', 'plugin.json'), '{"name":"a","version":"1.0"}');
    assert.deepEqual(check([]), []); // 계정에 있음
    assert.deepEqual(check([{ id: 'a@x', scope: 'user', version: '1.0' }]), ['🔁 중복: a (내 PC 설정 + 계정 연동)']);
    assert.deepEqual(check([{ id: 'a@synced', scope: 'synced', version: '1.0' }]), []); // 이미 목록에 있으면 두 번 세지 않음
    manifest([{ pluginId: 'p1', name: 'a' }]); // 클라우드의 manifest.json은 id가 없다 → 지금처럼 list만 쓴다
    assert.deepEqual(appPlugins([], want, dir), []);
    manifest([]);
    assert.deepEqual(check([]), ['⚠ 빠짐: a']); // 계정에도 PC에도 없음
  } finally { rmSync(dir, { recursive: true, force: true }); }
  console.log('selftest ok');
} else if (process.argv[2] === '--guideline') {
  applyGuideline(await checkGuideline());
} else {
  const full = process.argv[2] === '--full';
  const checking = checkGuideline();
  await main(full, checking).catch(() => console.log(FAIL));
  if (!full) { applyGuideline(await checking); printRecords(); } // 플러그인 목록을 못 가져와도 최신 지침은 적용한다
}
