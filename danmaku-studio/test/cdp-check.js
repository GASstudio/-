/* 用 CDP 驱动无头 Edge，把工坊真点一遍（针对 巅峰之作_战斗 版）。
 *
 * 启动 Edge（需提权，临时 profile 不要放工作区外不可写目录）：
 *   msedge --headless=new --disable-gpu --remote-debugging-port=9333 ^
 *     --user-data-dir=%TEMP%\danmaku-edge file:///D:/work_on_use/danmaku-studio/index.html
 * 再运行：
 *   set CDP_PORT=9333 && node test/cdp-check.js
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const assert = require('assert');

const ROOT = path.join(__dirname, '..');
const PORT = process.env.CDP_PORT || 9333;
const SHOT_DIR = path.join(ROOT, '_shots');
const PROJECT_ENEMIES = path.join(ROOT, '..', '巅峰之作_战斗', 'scripts', 'enemies');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getJson(url) {
  return new Promise((resolve, reject) => {
    const req = http.get(url, (res) => {
      let data = '';
      res.on('data', (c) => { data += c; });
      res.on('end', () => { try { resolve(JSON.parse(data)); } catch (e) { reject(e); } });
    });
    req.on('error', reject);
    req.setTimeout(2000, () => { req.destroy(new Error('timeout')); });
  });
}

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.nextId = 0;
    this.pending = new Map();
    this.consoleErrors = [];
    this.exceptions = [];
    this.logErrors = [];
    this.consoleWarns = [];
  }
  ready() {
    return new Promise((resolve, reject) => {
      this.ws.onopen = () => resolve();
      this.ws.onerror = () => reject(new Error('WebSocket 连接失败'));
      this.ws.onmessage = (ev) => this._onMessage(ev);
    });
  }
  _onMessage(ev) {
    const msg = JSON.parse(ev.data);
    if (msg.id) {
      const p = this.pending.get(msg.id);
      if (!p) return;
      this.pending.delete(msg.id);
      if (msg.error) p.reject(new Error(msg.error.message + ' ' + (msg.error.data || '')));
      else p.resolve(msg.result);
      return;
    }
    if (msg.method === 'Runtime.consoleAPICalled') {
      const text = msg.params.args.map((a) => a.value || a.description || a.type).join(' ');
      if (msg.params.type === 'error') this.consoleErrors.push(text);
      if (msg.params.type === 'warning') this.consoleWarns.push(text);
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      this.exceptions.push((d.exception && (d.exception.description || d.exception.value)) || d.text);
    }
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
      this.logErrors.push(msg.params.entry.text + ' ' + (msg.params.entry.url || ''));
    }
    /* 恢复样张 / 恢复备份都要过 confirm：无头环境没人点，这里一律确认，免得脚本卡死 */
    if (msg.method === 'Page.javascriptDialogOpening') {
      this.send('Page.handleJavaScriptDialog', { accept: true });
    }
  }
  send(method, params) {
    const id = ++this.nextId;
    this.ws.send(JSON.stringify({ id, method, params: params || {} }));
    return new Promise((resolve, reject) => {
      /* 页面在后台标签页时 rAF 不跑，awaitPromise 会一直挂着：给每个请求加个上限，别让脚本无限等 */
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error('CDP 超时（30 秒）：' + method));
      }, 30000);
      this.pending.set(id, {
        resolve: (v) => { clearTimeout(timer); resolve(v); },
        reject: (e) => { clearTimeout(timer); reject(e); }
      });
    });
  }
  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) {
      throw new Error('页面脚本异常: ' + JSON.stringify(r.exceptionDetails.exception && r.exceptionDetails.exception.description || r.exceptionDetails.text));
    }
    return r.result.value;
  }
  async setFiles(selector, files) {
    const doc = await this.send('DOM.getDocument', { depth: -1 });
    const node = await this.send('DOM.querySelector', { nodeId: doc.root.nodeId, selector });
    if (!node || !node.nodeId) throw new Error('找不到文件输入框 ' + selector);
    await this.send('DOM.setFileInputFiles', { nodeId: node.nodeId, files });
  }
  async shot(name) {
    const r = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.mkdirSync(SHOT_DIR, { recursive: true });
    fs.writeFileSync(path.join(SHOT_DIR, name), Buffer.from(r.data, 'base64'));
  }
}

let passed = 0;
function check(name, cond, detail) {
  if (!cond) throw new Error('FAIL ' + name + (detail ? ' — ' + detail : ''));
  passed += 1;
  console.log('  ok  ' + name);
}

async function findPage() {
  for (let i = 0; i < 12; i++) {
    try {
      const list = await getJson('http://127.0.0.1:' + PORT + '/json/list');
      const page = list.find((p) => p.type === 'page' && p.url.indexOf('danmaku-studio') >= 0);
      if (page) return page;
    } catch (e) { /* retry */ }
    await sleep(300);
  }
  throw new Error('连不上 Edge 调试端口 ' + PORT);
}

(async () => {
  const page = await findPage();
  const cdp = new CDP(page.webSocketDebuggerUrl);
  await cdp.ready();
  await cdp.send('Runtime.enable');
  await cdp.send('Log.enable');
  await cdp.send('Page.enable');
  await cdp.send('DOM.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

  /* 页面现在会在卸载前把没落盘的改动写回缓存，所以不能"先清空再刷新"：
   * 改成让新文档在跑页面脚本之前清空，卸载时的补写也就一并清掉了 */
  async function freshReload() {
    const added = await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: 'try { localStorage.clear(); } catch (e) {}'
    });
    await cdp.send('Page.reload', { ignoreCache: true });
    await sleep(900);
    await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: added.identifier });
  }

  await cdp.send('Page.reload', { ignoreCache: true });
  await sleep(700);
  await freshReload();

  console.log('\n[1] 默认数据 = 工程 5 只正式敌人');
  const base = await cdp.eval(`(() => {
    const q = (s) => document.querySelector(s);
    const out = [];
    const eids = [...document.querySelectorAll('#encounterTabs [data-eid]')].map(e => e.dataset.eid);
    for (const eid of eids) {
      const tab = document.querySelector('#encounterTabs [data-eid="' + eid + '"]');
      tab.click();
      out.push({
        id: q('#godotId').value,
        hp: Number(q('#godotHp').value),
        name: q('#godotName').value,
        kind: q('#godotKind').value,
        patterns: new Set([...document.querySelectorAll('#patternList [data-pid]')].map(e => e.dataset.pid)).size,
      });
    }
    return {
      title: document.title,
      tabs: eids.length,
      out,
      hasCanvas: !!q('#stageCanvas'),
      scriptFormats: [...q('#scriptFormat').options].map(o => o.value),
      hasImportGd: !!q('#btnImportGd'),
    };
  })()`);
  check('页面加载、3 个剧本格式、导入 .gd 按钮', base.title.indexOf('弹幕工坊') >= 0 && base.hasCanvas && base.hasImportGd && base.scriptFormats.join(',') === 'file,dataJson,allJson');
  check('默认 5 个敌人', base.tabs === 5 && base.out.length === 5);
  assert.strictEqual(base.out.map(e => e.id).join(','), 'slime_a,slime_b,slime_c,elite,boss');
  assert.strictEqual(base.out.map(e => e.hp).join(','), '40,56,72,90,140');
  assert.strictEqual(base.out.map(e => e.patterns).join(','), '3,2,5,3,3');
  assert.strictEqual(base.out.map(e => e.kind).join(','), 'normal,normal,normal,elite,boss');
  check('5 个敌人：ID / 血量 / 体型 / 段数（3,2,5,3,3）', true);

  console.log('\n[2] 导出 .gd');
  const bossScript = await cdp.eval(`(() => {
    const q = (s) => document.querySelector(s);
    const last = [...document.querySelectorAll('#encounterTabs [data-eid]')].pop();
    last.click();
    q('#btnScript').click();
    const out = q('#scriptOutput').value;
    const res = {
      hidden: q('#scriptModal').hidden,
      stats: q('#scriptStats').textContent,
      warn: q('#scriptWarn').innerText,
      hasHeader: out.indexOf('extends RefCounted') === 0 && out.indexOf('const DATA := {') > 0,
      hasBoss: out.indexOf('"kind": "boss"') >= 0 && out.indexOf('"requires": ["slime_a", "slime_b", "slime_c"]') >= 0,
      hasRounds: out.indexOf('"rounds": [[0, 1, 2], [2, 1, 0], [0, 2]]') >= 0,
      hasAim: out.indexOf('"do": "aimed"') >= 0 && out.indexOf('"do": "fan"') >= 0 && out.indexOf('"do": "burst"') >= 0,
      noSpeed: out.indexOf('"speed":') < 0,
      dl: q('#scriptDownload').textContent,
      format: q('#scriptFormat').value,
    };
    q('[data-close-script]').click();
    return res;
  })()`);
  check('BOSS .gd 标题 / kind / requires / rounds', bossScript.hasHeader && bossScript.hasBoss && bossScript.hasRounds, JSON.stringify(bossScript));
  check('BOSS 动作 aimed/fan/burst 与自动速度（不写 speed）', bossScript.hasAim && bossScript.noSpeed);
  check('下载按钮给 boss.gd、默认格式 file、零警告', bossScript.dl === '下载 boss.gd' && bossScript.format === 'file' && bossScript.warn.indexOf('全部动作都能对上') >= 0);

  const jsonScript = await cdp.eval(`(() => {
    const q = (s) => document.querySelector(s);
    q('#btnScript').click();
    const fmt = q('#scriptFormat');
    fmt.value = 'dataJson';
    fmt.dispatchEvent(new Event('change', { bubbles: true }));
    const one = JSON.parse(q('#scriptOutput').value);
    fmt.value = 'allJson';
    fmt.dispatchEvent(new Event('change', { bubbles: true }));
    const all = JSON.parse(q('#scriptOutput').value);
    const res = {
      onePos: one.modules[0].pos.join(','),
      oneActions: one.modules[0].script.length,
      allKeys: Object.keys(all).join(','),
      dlAll: q('#scriptDownload').textContent,
    };
    q('[data-close-script]').click();
    return res;
  })()`);
  check('DATA JSON：BOSS 位置 600,180 / 第 1 段 5 个动作', jsonScript.onePos === '600,180' && jsonScript.oneActions === 5, JSON.stringify(jsonScript));
  check('全部敌人 JSON：5 个 id 都在', jsonScript.allKeys === 'slime_a,slime_b,slime_c,elite,boss');

  console.log('\n[3] 改数值覆盖，预览速度跟着变');
  const speedSync = await cdp.eval(`(() => {
    const q = (s) => document.querySelector(s);
    const tab = document.querySelector('#encounterTabs [data-eid="' + document.querySelector('#encounterTabs [data-eid]').dataset.eid + '"]');
    // 直接点第二个敌人（普通兵 · 乙）
    [...document.querySelectorAll('#encounterTabs [data-eid]')][1].click();
    const before = q('#inspector input[type=number][data-k="speed"]').value;
    const stats = q('#godotStats');
    stats.value = '{"bullet_speed": 300}';
    stats.dispatchEvent(new Event('change', { bubbles: true }));
    const after = q('#inspector input[type=number][data-k="speed"]').value;
    void tab;
    // 再清空，确认回到基础值
    const stats2 = q('#godotStats');
    stats2.value = '';
    stats2.dispatchEvent(new Event('change', { bubbles: true }));
    const back = q('#inspector input[type=number][data-k="speed"]').value;
    return { before, after, back };
  })()`);
  check('bullet_speed 300 → 首发射器预览速度 300 → 清空后回 210', speedSync.before === '210' && speedSync.after === '300' && speedSync.back === '210', JSON.stringify(speedSync));

  console.log('\n[4] 导入工程 .gd（新增 test_snipe / test_show / test_laser / test_lightning）');
  const snipeFile = path.join(PROJECT_ENEMIES, 'test_snipe.gd');
  const showFile = path.join(PROJECT_ENEMIES, 'test_show.gd');
  const laserFile = path.join(PROJECT_ENEMIES, 'test_laser.gd');
  const lightningFile = path.join(PROJECT_ENEMIES, 'test_lightning.gd');
  assert.ok(fs.existsSync(snipeFile), '缺少 ' + snipeFile);
  assert.ok(fs.existsSync(showFile), '缺少 ' + showFile);
  assert.ok(fs.existsSync(laserFile), '缺少 ' + laserFile);
  assert.ok(fs.existsSync(lightningFile), '缺少 ' + lightningFile);
  await cdp.setFiles('#gdInput', [snipeFile, showFile, laserFile, lightningFile]);
  await sleep(1600);
  const imported = await cdp.eval(`(() => {
    const q = (s) => document.querySelector(s);
    const tabs = [...document.querySelectorAll('#encounterTabs [data-eid]')].map(e => e.textContent.trim().replace(/\\s+/g, ' '));
    const findTab = (text) => [...document.querySelectorAll('#encounterTabs [data-eid]')].find(e => e.textContent.indexOf(text) >= 0);

    findTab('测试 · 考官').click();
    const id = q('#godotId').value;
    [...document.querySelectorAll('#patternList [data-pid]')][3].click();
    const raw = q('#patRaw') ? q('#patRaw').value : '';
    q('#btnScript').click();
    const out = q('#scriptOutput').value;
    const warn = q('#scriptWarn').innerText;
    q('[data-close-script]').click();

    findTab('测试 · 锁定弹').click();
    const type = q('#inspector select[data-k="type"]') ? q('#inspector select[data-k="type"]').value : '';
    const extra = q('#emExtra') ? q('#emExtra').value : '';
    const charge = q('#inspector input[type=number][data-k="charge"]') ? q('#inspector input[type=number][data-k="charge"]').value : '';

    findTab('测试 · 激光').click();
    const laserType = q('#inspector select[data-k="type"]') ? q('#inspector select[data-k="type"]').value : '';
    q('#btnScript').click();
    const laserOut = q('#scriptOutput').value;
    const laserWarn = q('#scriptWarn').innerText;
    q('[data-close-script]').click();
    /* 源文件没写颜色 → 不写 color；改过颜色才写 */
    const laserColor = q('#inspector input[data-k="color"]');
    laserColor.value = '#34d399';
    laserColor.dispatchEvent(new Event('input', { bubbles: true }));
    q('#btnScript').click();
    const laserColorOut = q('#scriptOutput').value;
    q('[data-close-script]').click();

    findTab('测试 · 闪电').click();
    const lightType = q('#inspector select[data-k="type"]') ? q('#inspector select[data-k="type"]').value : '';
    const lightCount = q('#inspector input[type=number][data-k="count"]') ? q('#inspector input[type=number][data-k="count"]').value : '';
    const lightWidth = q('#inspector input[type=number][data-k="width"]') ? q('#inspector input[type=number][data-k="width"]').value : '';
    const lightTele = q('#inspector input[type=number][data-k="telegraph"]') ? q('#inspector input[type=number][data-k="telegraph"]').value : '';
    q('#btnScript').click();
    const lightOut = q('#scriptOutput').value;
    const lightWarn = q('#scriptWarn').innerText;
    q('[data-close-script]').click();

    return {
      tabs, id, raw, hasArena: out.indexOf('"do": "arena"') >= 0, hasSwap: out.indexOf('"do": "swap"') >= 0, warn,
      type, extra, charge,
      laserType, laserOut, laserWarn, laserColorOut,
      lightType, lightCount, lightWidth, lightTele, lightOut, lightWarn,
    };
  })()`);
  check('导入后 9 个敌人（新增 4 只测试敌人）', imported.tabs.length === 9 && imported.id === 'test_show', JSON.stringify(imported.tabs));
  check('test_show 第 4 段保留 arena 特殊动作，导出也带回去', imported.raw.indexOf('"arena"') >= 0 && imported.hasArena && imported.hasSwap, imported.raw.slice(0, 120));
  check('test_snipe 导入成 snipe 发射器，保留 track/shield 与蓄力', imported.type === 'snipe' && imported.extra.indexOf('track') >= 0 && imported.extra.indexOf('shield') >= 0 && imported.charge === '1.4', JSON.stringify({ type: imported.type, extra: imported.extra, charge: imported.charge }));
  check('test_laser 导入成 laser 发射器并导出 beam_life（源文件没写颜色就不写 color）', imported.laserType === 'laser' && imported.laserOut.indexOf('"do": "laser"') >= 0 && imported.laserOut.indexOf('"beam_life": 0.6') >= 0 && imported.laserOut.indexOf('"color"') < 0, imported.laserWarn);
  check('改过激光颜色才写 color', imported.laserColorOut.indexOf('"color": "#34d399"') >= 0, imported.laserColorOut.slice(0, 200));
  check('test_lightning 导入成 lightning 发射器（count/width/telegraph）', imported.lightType === 'lightning' && imported.lightCount === '3' && imported.lightWidth === '30' && imported.lightTele === '0.8', JSON.stringify({ t: imported.lightType, c: imported.lightCount, w: imported.lightWidth, te: imported.lightTele }));
  check('闪电导出动作带 positions/width/telegraph/life，零警告', imported.lightOut.indexOf('"do": "lightning"') >= 0 && imported.lightOut.indexOf('"positions": [120, 320, 520]') >= 0 && imported.lightOut.indexOf('"life": 0.18') >= 0 && imported.lightWarn.indexOf('全部动作都能对上') >= 0, imported.lightOut.slice(0, 120));

  await cdp.shot('ui-check.png');
  await freshReload();
  const afterReset = await cdp.eval(`(() => ({ tabs: document.querySelectorAll('#encounterTabs [data-eid]').length, name: document.querySelector('#godotName').value }))()`);
  check('清空 localStorage 后回到默认 5 只', afterReset.tabs === 5 && afterReset.name === '普通兵 · 甲', JSON.stringify(afterReset));

  console.log('\n[5] 批量删除弹幕段');
  const bulk = await cdp.eval(`(() => {
    const q = (s) => document.querySelector(s);
    const uniq = () => new Set([...document.querySelectorAll('#patternList [data-pid]')].map(e => e.dataset.pid)).size;
    [...document.querySelectorAll('#encounterTabs [data-eid]')].pop().click();
    const before = uniq();
    const checks = [...document.querySelectorAll('#patternList .pat-check')];
    checks[0].click();
    checks[1].click();
    const btn = q('#btnBulkDelete');
    const label = btn.textContent;
    btn.click();
    const after = uniq();
    const remainName = q('#patternList [data-pid] b') ? q('#patternList [data-pid] b').textContent : '';
    q('#btnPatSelectAll').click();
    const disabledAll = q('#btnBulkDelete').disabled;
    const allLabel = q('#btnPatSelectAll').textContent;
    const checkedNow = new Set([...document.querySelectorAll('#patternList .pat-check:checked')].map(e => e.dataset.checkPid)).size;
    return { before, after, label, remainName, disabledAll, allLabel, checkedNow };
  })()`);
  check('BOSS 3 段：勾前 2 段 → 删除勾选 → 剩 1 段', bulk.before === 3 && bulk.after === 1 && bulk.label.indexOf('(2)') >= 0, JSON.stringify(bulk));
  check('全选后禁止删除最后一段（按钮禁用并显示取消全选）', bulk.allLabel === '取消全选' && bulk.checkedNow === 1 && bulk.disabledAll === true, JSON.stringify(bulk));
  await freshReload();

  console.log('\n[6] 回合编排：标题 / 回合内拖动 / 跨回合拖动 / 增删回合');
  const roundsRes = await cdp.eval(`(() => {
    const q = (s) => document.querySelector(s);
    const titles = () => [...document.querySelectorAll('#patternList .round-group[data-round]')].map(g => g.querySelector('.round-title').textContent);
    const rowsOf = (ri) => [...document.querySelectorAll('#patternList .round-group[data-round="' + ri + '"] .pat-row')];
    const namesOf = (ri) => rowsOf(ri).map(r => r.querySelector('b').textContent);
    const dt = new DataTransfer();
    const drag = (handle, target, top) => {
      const rect = target.getBoundingClientRect();
      const y = top ? rect.top + 2 : rect.bottom - 2;
      handle.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }));
      target.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: rect.left + 12, clientY: y }));
      target.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: rect.left + 12, clientY: y }));
      handle.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true, dataTransfer: dt }));
    };
    [...document.querySelectorAll('#encounterTabs [data-eid]')].pop().click();
    const before = titles();
    const beforeNames = namesOf(0);

    /* 回合 1 里把第 3 段拖到最前面 */
    const handle = rowsOf(0)[2].querySelector('.pat-drag');
    drag(handle, rowsOf(0)[0], true);
    const afterDrag = titles();
    const afterDragNames = namesOf(0);

    /* 行内 ↑：回合 1 的第 2 位上移 */
    rowsOf(0)[1].querySelector('[data-act="up"]').click();
    const afterUp = titles();

    /* 跨回合：把回合 3 的第一段拖进回合 2 的末尾 */
    drag(rowsOf(2)[0].querySelector('.pat-drag'), q('#patternList .round-group[data-round="1"]'), false);
    const afterCross = titles();

    q('#btnAddRound').click();
    const afterAddRound = titles();
    q('#patternList .round-group[data-round="3"] [data-round-act="del"]').click();
    const afterDelRound = titles();

    return {
      hasDrag: !!handle && handle.getAttribute('draggable') === 'true',
      before, beforeNames, afterDrag, afterDragNames, afterUp, afterCross, afterAddRound, afterDelRound,
    };
  })()`);
  check('BOSS 初始回合表：回合1（1，2，3）/ 回合2（3，2，1）/ 回合3（1，3）',
    roundsRes.before.join('|') === '回合1（弹幕段1，弹幕段2，弹幕段3）|回合2（弹幕段3，弹幕段2，弹幕段1）|回合3（弹幕段1，弹幕段3）' &&
    roundsRes.beforeNames.join(',') === '第 1 段,第 2 段,第 3 段', JSON.stringify(roundsRes));
  check('回合内拖动：第 3 段拖到回合 1 最前 → 回合1（3，1，2），别的回合不动',
    roundsRes.hasDrag && roundsRes.afterDrag[0] === '回合1（弹幕段3，弹幕段1，弹幕段2）' &&
    roundsRes.afterDrag[1] === roundsRes.before[1] && roundsRes.afterDrag[2] === roundsRes.before[2] &&
    roundsRes.afterDragNames.join(',') === '第 3 段,第 1 段,第 2 段', JSON.stringify(roundsRes));
  check('行内 ↑：回合 1 第 2 位上移 → 回合1（弹幕段1，弹幕段3，弹幕段2）',
    roundsRes.afterUp[0] === '回合1（弹幕段1，弹幕段3，弹幕段2）', JSON.stringify(roundsRes));
  check('跨回合拖动：回合 3 的第 1 段拖进回合 2 末尾 → 回合 2 多一段，回合 3 只剩第 3 段',
    roundsRes.afterCross[1] === '回合2（弹幕段3，弹幕段2，弹幕段1，弹幕段1）' && roundsRes.afterCross[2] === '回合3（弹幕段3）', JSON.stringify(roundsRes));
  check('「＋ 新回合」加出回合4（空），回合 ✕ 把它删掉',
    roundsRes.afterAddRound.length === 4 && roundsRes.afterAddRound[3] === '回合4（空）' &&
    roundsRes.afterDelRound.join('|') === roundsRes.afterCross.join('|'), JSON.stringify(roundsRes));

  console.log('\n[7] 发射器批量编辑');
  await freshReload();
  const batch = await cdp.eval(`(() => {
    const q = (s) => document.querySelector(s);
    [...document.querySelectorAll('#encounterTabs [data-eid]')].pop().click();
    const beforeCount = document.querySelectorAll('#inspector .em-row').length;
    const checks = [...document.querySelectorAll('#inspector .em-check')];
    checks[0].click();
    checks[1].click();
    const editBtn = q('#inspector [data-em-bulk="edit"]');
    const editLabel = editBtn.textContent;
    const editDisabled = editBtn.disabled;
    editBtn.click();
    const modalOpen = q('#emBatchModal').hidden === false;
    const modalTitle = q('#emBatchTitle').textContent;
    const grid = q('#emBatchGrid');
    grid.querySelector('[data-batch-enable="duration"]').click();
    grid.querySelector('[data-batch-value="duration"]').value = '4';
    grid.querySelector('[data-batch-enable="enabled"]').click();
    grid.querySelector('[data-batch-value="enabled"]').value = 'false';
    q('#btnEmBatchApply').click();
    const afterModalHidden = q('#emBatchModal').hidden;
    const rows = [...document.querySelectorAll('#inspector .em-row')];
    const offClasses = rows.map(r => r.classList.contains('off'));
    const durations = [];
    for (let i = 0; i < 3; i++) {
      document.querySelectorAll('#inspector .em-row')[i].click();
      durations.push(q('#inspector input[type=number][data-k="duration"]').value);
    }
    q('#inspector [data-em-bulk="del"]').click();
    const afterDelete = document.querySelectorAll('#inspector .em-row').length;
    return { beforeCount, editLabel, editDisabled, modalOpen, modalTitle, afterModalHidden, offClasses, durations, afterDelete };
  })()`);
  check('勾选两个发射器后批量栏显示批量编辑 (2)，弹窗打开', batch.beforeCount === 5 && batch.editDisabled === false && batch.editLabel.indexOf('(2)') >= 0 && batch.modalOpen && batch.modalTitle.indexOf('2') >= 0, JSON.stringify(batch));
  check('批量改 duration=4、enabled=关：只影响勾选的两个', batch.afterModalHidden === true && batch.durations[0] === '4' && batch.durations[1] === '4' && batch.durations[2] === '0.05' && batch.offClasses[0] && batch.offClasses[1] && !batch.offClasses[2], JSON.stringify(batch));
  check('批量删除勾选的两个发射器：5 → 3', batch.afterDelete === 3, JSON.stringify(batch));
  await freshReload();

  console.log('\n[8] 弹幕墙字段 / 数量上限 / HUD / 数值覆盖进模拟');
  const stage2 = await cdp.eval(`(() => {
    const q = (s) => document.querySelector(s);
    const num = (k) => { const el = q('#inspector input[type=number][data-k="' + k + '"]'); return el ? el.value : null; };
    const has = (k) => !!q('#inspector input[data-k="' + k + '"]');
    const out = {};
    q('#inspector [data-add-em="wall"]').click();
    out.wall = {
      type: q('#inspector select[data-k="type"]').value,
      count: num('count'), wallSpacing: num('wallSpacing'), gapIndex: num('gapIndex'), gapWidth: num('gapWidth'),
      hasLegacyGap: has('gap'), hasGapAim: has('gapAim'), hasAim: has('aim'), hasOffsetY: has('offsetY')
    };
    q('#inspector [data-add-em="ring"]').click();
    out.ring = { countMax: q('#inspector input[type=number][data-k="count"]').max, hasOffsetX: has('offsetX') };
    q('#inspector [data-add-em="lightning"]').click();
    out.lightning = { countMax: q('#inspector input[type=number][data-k="count"]').max, lengthMin: q('#inspector input[type=number][data-k="length"]').min };
    out.bossXMax = q('#bossX').max;
    out.bossYMax = q('#bossY').max;
    out.hud = q('#stageHearts').textContent.replace(/\\s+/g, ' ').trim();
    out.pips = document.querySelectorAll('#stageHearts .pip').length;
    const stats = q('#godotStats');
    stats.value = '{"bullet_damage": 5, "laser_telegraph": 1.2}';
    stats.dispatchEvent(new Event('change', { bubbles: true }));
    out.tuneDamage = window.__DANMAKU__.sim.t('bullet_damage');
    out.tuneLaserTele = window.__DANMAKU__.sim.t('laser_telegraph');
    return out;
  })()`);
  check('新弹幕墙：子弹间距 / 缺口起始 / 缺口宽度；旧的像素缺口和「缺口跟玩家」都没了',
    stage2.wall.type === 'wall' && stage2.wall.wallSpacing === '28' && stage2.wall.gapIndex === '6' && stage2.wall.gapWidth === '4' &&
    stage2.wall.hasLegacyGap === false && stage2.wall.hasGapAim === false && stage2.wall.hasAim === true && stage2.wall.hasOffsetY === false,
    JSON.stringify(stage2.wall));
  check('数量上限按类型夹：环形 48 / 闪电 16；环形不显示偏移；闪电 length 可以填 0',
    stage2.ring.countMax === '48' && stage2.ring.hasOffsetX === false && stage2.lightning.countMax === '16' && stage2.lightning.lengthMin === '0',
    JSON.stringify({ ring: stage2.ring, lightning: stage2.lightning }));
  check('敌人位置输入框夹在 640×360 场地内', stage2.bossXMax === '620' && stage2.bossYMax === '340', stage2.bossXMax + '/' + stage2.bossYMax);
  check('HUD：生命 20/20 + 3 个冲刺格', stage2.hud.indexOf('生命 20/20') >= 0 && stage2.pips === 3, stage2.hud);
  check('数值覆盖进了模拟（bullet_damage 5 / laser_telegraph 1.2）', stage2.tuneDamage === 5 && stage2.tuneLaserTele === 1.2, JSON.stringify({ d: stage2.tuneDamage, t: stage2.tuneLaserTele }));
  await freshReload();

  console.log('\n[9] 撤销 / 自动备份 / 工作流');
  const undoRes = await cdp.eval(`(() => {
    const q = (s) => document.querySelector(s);
    const nameEl = q('#patName');
    const before = nameEl.value;
    nameEl.value = '撤销测试';
    nameEl.dispatchEvent(new Event('input', { bubbles: true }));
    nameEl.dispatchEvent(new Event('change', { bubbles: true }));
    const edited = q('#patName').value;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }));
    const afterUndo = q('#patName').value;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'y', ctrlKey: true, bubbles: true }));
    const afterRedo = q('#patName').value;
    return { before, edited, afterUndo, afterRedo };
  })()`);
  check('检视器里改名后按一次 Ctrl+Z 就回到原名，Ctrl+Y 能重做',
    undoRes.edited === '撤销测试' && undoRes.afterUndo === undoRes.before && undoRes.afterRedo === '撤销测试', JSON.stringify(undoRes));

  const backupRes = await cdp.eval(`(() => {
    const q = (s) => document.querySelector(s);
    const enc = q('#encName');
    enc.value = '备份前的名字';
    enc.dispatchEvent(new Event('input', { bubbles: true }));
    const hiddenBefore = q('#btnRestoreBak').hidden;
    q('#btnRestore').click();
    const afterRestore = q('#encName').value;
    const hiddenAfter = q('#btnRestoreBak').hidden;
    const hasBak = !!localStorage.getItem('danmaku-studio.v3.bak');
    q('#btnRestoreBak').click();
    const afterBak = q('#encName').value;
    return { hiddenBefore, afterRestore, hiddenAfter, hasBak, afterBak };
  })()`);
  check('恢复样张前自动备份，「恢复备份」能把覆盖前的工坊拿回来',
    backupRes.hiddenBefore === true && backupRes.afterRestore !== '备份前的名字' && backupRes.hiddenAfter === false &&
    backupRes.hasBak === true && backupRes.afterBak === '备份前的名字', JSON.stringify(backupRes));

  const encOrder = await cdp.eval(`(() => {
    const q = (s) => document.querySelector(s);
    const ids = () => [...document.querySelectorAll('#encounterTabs [data-eid]')].map(e => e.dataset.eid);
    const before = ids();
    q('#btnEncDown').click();
    const afterDown = ids();
    q('#btnEncUp').click();
    const afterUp = ids();
    return { before, afterDown, afterUp };
  })()`);
  check('敌人卡片有「下移」：顶栏顺序换位，再上移回来',
    encOrder.afterDown[0] === encOrder.before[1] && encOrder.afterDown[1] === encOrder.before[0] &&
    encOrder.afterUp.join(',') === encOrder.before.join(','), JSON.stringify(encOrder));

  const clipRes = await cdp.eval(`(() => {
    const q = (s) => document.querySelector(s);
    const rows = () => document.querySelectorAll('#inspector .em-row').length;
    const pats = [...document.querySelectorAll('#patternList [data-pid]')];
    pats[0].click();
    const srcType = q('#inspector select[data-k="type"]').value;
    q('#inspector [data-em-bulk="copy"]').click();
    pats[1].click();
    const dstBefore = rows();
    q('#inspector [data-em-bulk="paste"]').click();
    const dstAfter = rows();
    const pastedType = q('#inspector select[data-k="type"]').value;
    return { srcType, dstBefore, dstAfter, pastedType };
  })()`);
  check('发射器复制 / 粘贴：贴到另一段弹幕里，类型不变',
    clipRes.dstAfter === clipRes.dstBefore + 1 && clipRes.pastedType === clipRes.srcType, JSON.stringify(clipRes));

  const typeRes = await cdp.eval(`(() => {
    const q = (s) => document.querySelector(s);
    const num = (k) => { const el = q('#inspector input[type=number][data-k="' + k + '"]'); return el ? el.value : null; };
    const has = (k) => !!q('#inspector input[data-k="' + k + '"]');
    const setType = (t) => {
      const sel = q('#inspector select[data-k="type"]');
      sel.value = t;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    };
    q('#inspector [data-add-em="ring"]').click();
    const dur = q('#inspector input[type=number][data-k="duration"]');
    dur.value = '3.5';
    dur.dispatchEvent(new Event('input', { bubbles: true }));
    dur.dispatchEvent(new Event('change', { bubbles: true }));
    const countRing = num('count');
    setType('wall');
    const out = { countRing, durWall: num('duration'), countWall: num('count'), hasSpeedWall: has('speed') };
    setType('laser');
    out.durLaser = num('duration');
    out.hasSpeedAutoLaser = has('speedAuto');
    setType('snipe');
    out.durSnipe = num('duration');
    out.hasCountSnipe = has('count');
    return out;
  })()`);
  check('换类型保留时间 / 数量 / 速度，不支持的字段不硬塞',
    typeRes.durWall === '3.5' && typeRes.countWall === typeRes.countRing && typeRes.hasSpeedWall === true &&
    typeRes.durLaser === '3.5' && typeRes.hasSpeedAutoLaser === false &&
    typeRes.durSnipe === '3.5' && typeRes.hasCountSnipe === false, JSON.stringify(typeRes));

  const roundSync = await cdp.eval(`(() => {
    const q = (s) => document.querySelector(s);
    const titles = () => [...document.querySelectorAll('#patternList .round-group[data-round]')].map(g => g.querySelector('.round-title').textContent);
    const uniq = () => new Set([...document.querySelectorAll('#patternList [data-pid]')].map(e => e.dataset.pid)).size;
    [...document.querySelectorAll('#encounterTabs [data-eid]')].pop().click();
    const before = titles();
    const beforeCount = uniq();
    q('#btnAddPattern').click();
    const afterAdd = titles();
    const afterAddCount = uniq();
    q('#patternList .pat-row.on [data-act="del"]').click();
    const afterDel = titles();
    const afterDelCount = uniq();
    return { before, afterAdd, afterDel, beforeCount, afterAddCount, afterDelCount };
  })()`);
  check('新增弹幕段：放进当前回合（回合 1）末尾，段号 4',
    roundSync.afterAddCount === roundSync.beforeCount + 1 && roundSync.afterAdd[0] === '回合1（弹幕段1，弹幕段2，弹幕段3，弹幕段4）' &&
    roundSync.afterAdd[1] === roundSync.before[1] && roundSync.afterAdd[2] === roundSync.before[2], JSON.stringify(roundSync));
  check('行内 ✕ 移除最后一处引用：整段删除，回合表回到原样',
    roundSync.afterDelCount === roundSync.beforeCount && roundSync.afterDel.join('|') === roundSync.before.join('|'), JSON.stringify(roundSync));

  await cdp.send('Page.bringToFront');
  const redrawRes = await cdp.eval(`(async () => {
    const q = (s) => document.querySelector(s);
    const c = q('#stageCanvas');
    const ctx = c.getContext('2d');
    const sum = () => {
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      let s = 0;
      for (let i = 0; i < d.length; i += 4) s = (s * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) >>> 0;
      return s;
    };
    const frames = (n) => Promise.race([
      new Promise((r) => {
        let i = 0;
        const step = () => (++i >= n ? r() : requestAnimationFrame(step));
        requestAnimationFrame(step);
      }),
      new Promise((r) => setTimeout(r, 1500))
    ]);
    /* 每次重画都以 clearRect 开头，数它就等于数重画次数 */
    let draws = 0;
    const orig = ctx.clearRect;
    ctx.clearRect = function () { draws += 1; return orig.apply(this, arguments); };

    const S = window.__DANMAKU__.state;
    if (S.playing) q('#btnPlay').click();
    await frames(3);
    draws = 0;
    await frames(8);
    const pausedDraws = draws;

    draws = 0;
    const before = sum();
    q('#chkHitbox').click();
    await frames(2);
    const afterOff = sum();
    const drawOnChange = draws;
    q('#chkHitbox').click();
    await frames(2);
    const afterOn = sum();

    q('#btnPlay').click();
    await frames(3);
    draws = 0;
    await frames(8);
    const playingDraws = draws;
    if (S.playing) q('#btnPlay').click();
    ctx.clearRect = orig;
    return { pausedDraws, drawOnChange, playingDraws, before, afterOff, afterOn, visible: document.visibilityState };
  })()`);
  check('暂停时没变化不重画（8 帧 ≤1 次），改了界面立刻重画，播放时每帧都画',
    redrawRes.visible === 'visible' && redrawRes.pausedDraws <= 1 && redrawRes.drawOnChange >= 1 &&
    redrawRes.afterOff !== redrawRes.before && redrawRes.afterOn !== redrawRes.afterOff && redrawRes.playingDraws >= 5,
    JSON.stringify(redrawRes));
  await freshReload();

  console.log('\n[10] 一次性弹幕与玩家出生点开关');
  await freshReload();
  const onceRes = await cdp.eval(`(async () => {
    const q = (s) => document.querySelector(s);
    const D = window.__DANMAKU__;
    const pat = () => {
      const enc = D.data.encounters.find(e => e.id === D.state.encId) || D.data.encounters[0];
      return enc.patterns.find(p => p.id === D.state.patId) || enc.patterns[0];
    };
    const frames = (n) => Promise.race([
      new Promise((r) => { let i = 0; const step = () => (++i >= n ? r() : requestAnimationFrame(step)); requestAnimationFrame(step); }),
      new Promise((r) => setTimeout(r, 1500))
    ]);
    const out = {};
    const pause = () => { if (D.state.playing) q('#btnPlay').click(); };
    /* 默认数据里 slime_a 的第 1 段自带「一次性」：换 BOSS 的第 1 段（没勾一次性）来测 */
    [...document.querySelectorAll('#encounterTabs [data-eid]')].pop().click();
    q('#patternList .pat-row').click();
    out.hasOnce = !!q('#patOnce');
    out.hasSpawnControls = !!q('#spawnOn') && !!q('#spawnX') && !!q('#spawnY');
    out.once0 = q('#patOnce').checked;
    out.spawn0 = q('#spawnOn').checked;
    out.spawnDisabled0 = q('#spawnX').disabled && q('#spawnY').disabled;
    out.badge0 = q('#patternList .pat-row.on small').textContent.replace(/\\s+/g, ' ');
    out.hint0 = q('#toolHint').textContent;
    pause();
    await frames(2);
    /* 默认数据的段都关闭出生点；预览里玩家在默认站位 */
    out.spawnOffByDefault = D.data.encounters.every((e) => e.patterns.every((p) => p.spawnOn === false));
    out.simStart = Math.round(D.sim.player.x) + ',' + Math.round(D.sim.player.y);

    /* 开启玩家出生点，输入 260,120 */
    q('#spawnOn').click();
    const setNum = (id, v) => {
      const el = q('#' + id);
      el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    setNum('spawnX', '260');
    setNum('spawnY', '120');
    await frames(2);
    pause();
    out.spawn1 = q('#spawnOn').checked;
    out.spawnDisabled1 = q('#spawnX').disabled;
    out.spawnBadge = q('#patternList .pat-row.on small').textContent.replace(/\\s+/g, ' ');
    out.spawnHint = q('#toolHint').textContent;
    out.spawnSim = Math.round(D.sim.player.x) + ',' + Math.round(D.sim.player.y);
    q('#btnScript').click();
    out.spawnScript = q('#scriptOutput').value;
    q('[data-close-script]').click();

    /* 关掉出生点：预览回默认站位，导出不写 player_spawn */
    q('#spawnOn').click();
    await frames(2);
    pause();
    out.spawn2 = q('#spawnOn').checked;
    out.spawnDisabled2 = q('#spawnX').disabled && q('#spawnY').disabled;
    out.spawnBadgeOff = q('#patternList .pat-row.on small').textContent.replace(/\\s+/g, ' ');
    out.hintAfterOff = q('#toolHint').textContent;
    out.simAfterOff = Math.round(D.sim.player.x) + ',' + Math.round(D.sim.player.y);

    /* 勾一次性：列表徽标 + 预览不再循环 */
    const loopBefore = D.sim.loop;
    q('#patOnce').click();
    await frames(2);
    pause();
    await frames(2);
    out.once1 = q('#patOnce').checked;
    out.loopBefore = loopBefore;
    out.loopAfter = D.sim.loop;
    out.badgeOnce = q('#patternList .pat-row.on small').textContent.replace(/\\s+/g, ' ');

    /* 导出：once 写出来，关闭的 player_spawn 不写 */
    q('#btnScript').click();
    out.script = q('#scriptOutput').value;
    out.warn = q('#scriptWarn').innerText;
    q('[data-close-script]').click();
    return out;
  })()`);
  check('检视器有「一次性」和玩家出生点开关（默认关，坐标框禁用）；默认预览玩家在 120,180',
    onceRes.hasOnce && onceRes.hasSpawnControls && onceRes.once0 === false && onceRes.spawn0 === false &&
    onceRes.spawnDisabled0 === true && onceRes.spawnOffByDefault === true &&
    onceRes.simStart === '120,180' && onceRes.badge0.indexOf('一次性') < 0 && onceRes.badge0.indexOf('出生点') < 0,
    JSON.stringify(onceRes));
  check('开启玩家出生点并输入 260,120：徽标 / 提示 / 预览生效，导出写 player_spawn',
    onceRes.spawn1 === true && onceRes.spawnDisabled1 === false &&
    onceRes.spawnBadge.indexOf('出生点 260,120') >= 0 && onceRes.spawnHint.indexOf('青色出生点') >= 0 &&
    onceRes.spawnSim === '260,120' &&
    onceRes.spawnScript.indexOf('"player_spawn": Vector2(260, 120),') >= 0 &&
    onceRes.spawnScript.split('player_spawn').length - 1 === 1, JSON.stringify({ b: onceRes.spawnBadge, s: onceRes.spawnSim, h: onceRes.spawnHint }));
  check('关闭玩家出生点：徽标 / 提示消失，预览回 120,180，导出不写 player_spawn',
    onceRes.spawn2 === false && onceRes.spawnDisabled2 === true &&
    onceRes.spawnBadgeOff.indexOf('出生点') < 0 && onceRes.hintAfterOff.indexOf('青色出生点') < 0 &&
    onceRes.simAfterOff === '120,180' && onceRes.script.indexOf('player_spawn') < 0,
    JSON.stringify({ b: onceRes.spawnBadgeOff, s: onceRes.simAfterOff, h: onceRes.hintAfterOff }));
  check('勾一次性：列表打上「一次性」，预览不再循环',
    onceRes.once1 === true && onceRes.loopBefore === true && onceRes.loopAfter === false &&
    onceRes.badgeOnce.indexOf('一次性') >= 0 && onceRes.badgeOnce.indexOf('出生点') < 0,
    JSON.stringify({ b: onceRes.badgeOnce, l: [onceRes.loopBefore, onceRes.loopAfter] }));
  check('导出 .gd 只写 once，关闭的 player_spawn 不写，且零警告',
    onceRes.script.indexOf('"once": true') >= 0 &&
    onceRes.script.split('"once": true').length - 1 === 1 &&
    onceRes.script.indexOf('player_spawn') < 0 && onceRes.script.indexOf('playerSpawn') < 0 &&
    onceRes.warn.indexOf('全部动作都能对上') >= 0, onceRes.warn);

  await cdp.shot('ui-once.png');
  await freshReload();

  console.log('\n[11] 段名自动编号与双击改名');
  await freshReload();
  await cdp.send('Page.bringToFront');

  /* 页面里的取数小工具：段名按段号（下标）排好，锁定状态直接从数据里读 */
  const PRELUDE = `
    const q = (s) => document.querySelector(s);
    const rows = () => [...document.querySelectorAll('#patternList .pat-row')];
    const names = () => {
      const seen = {};
      rows().forEach((r) => { seen[r.dataset.index] = r.querySelector('.pat-main b').textContent; });
      return Object.keys(seen).sort((a, b) => Number(a) - Number(b)).map((k) => seen[k]);
    };
    const locks = () => {
      const D = window.__DANMAKU__;
      const enc = D.data.encounters.find((e) => e.id === D.state.encId) || D.data.encounters[0];
      return enc.patterns.map((p) => p.nameLocked === true);
    };
    const rowOf = (idx) => rows().find((r) => Number(r.dataset.index) === idx);
  `;

  /* 真鼠标双击：第一次点击会把列表重画，所以第二次点击前重新量一次坐标 */
  async function clickOnce(x, y, clickCount) {
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x, y: y });
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x, y: y, button: 'left', buttons: 1, clickCount: clickCount });
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x, y: y, button: 'left', buttons: 0, clickCount: clickCount });
  }

  async function pressKey(key, code, vk) {
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: key, code: code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: key, code: code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk });
    await sleep(60);
  }

  const labelPoint = (idx) => cdp.eval(`(() => {
    ${PRELUDE}
    const b = rowOf(${idx}).querySelector('.pat-main b');
    b.scrollIntoView({ block: 'center' });
    const rect = b.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, name: b.textContent, title: b.title };
  })()`);

  async function dblClickLabel(idx) {
    const p1 = await labelPoint(idx);
    await clickOnce(p1.x, p1.y, 1);
    await sleep(60);
    const p2 = await labelPoint(idx);
    await clickOnce(p2.x, p2.y, 2);
    await sleep(80);
    return p1;
  }

  const renameOpen = () => cdp.eval(`(() => {
    const el = document.activeElement;
    return {
      tag: el ? el.tagName : '',
      cls: el ? el.className : '',
      value: el && el.value !== undefined ? el.value : '',
      count: document.querySelectorAll('#patternList .pat-rename').length,
    };
  })()`);

  const autoRes = await cdp.eval(`(() => {
    ${PRELUDE}
    [...document.querySelectorAll('#encounterTabs [data-eid]')].pop().click();
    const before = names();
    q('#btnAddPattern').click();
    return { before, afterAdd: names(), locksAfterAdd: locks() };
  })()`);
  check('段名默认按顺序自动编号；新建一段后新段是「第 4 段」，四段都没被锁',
    autoRes.before.join(',') === '第 1 段,第 2 段,第 3 段' && autoRes.afterAdd.join(',') === '第 1 段,第 2 段,第 3 段,第 4 段' &&
    autoRes.locksAfterAdd.join(',') === 'false,false,false,false', JSON.stringify(autoRes));

  const target = await dblClickLabel(1);
  const opened = await renameOpen();
  check('双击段名：行内出现输入框、拿到焦点、原名在里面',
    opened.tag === 'INPUT' && opened.cls === 'pat-rename' && opened.value === target.name && opened.count === 1 &&
    target.title.indexOf('双击改名') >= 0, JSON.stringify({ opened, title: target.title }));
  await cdp.shot('ui-rename.png');
  await cdp.send('Input.insertText', { text: '终幕弹幕' });
  await pressKey('Enter', 'Enter', 13);
  const renamed = await cdp.eval(`(() => {
    ${PRELUDE}
    return { names: names(), locks: locks(), inputs: document.querySelectorAll('#patternList .pat-rename').length };
  })()`);
  check('回车提交：段名变成「终幕弹幕」并被记成手动名',
    renamed.names.join(',') === '第 1 段,终幕弹幕,第 3 段,第 4 段' && renamed.locks.join(',') === 'false,true,false,false' && renamed.inputs === 0,
    JSON.stringify(renamed));

  const afterBulk = await cdp.eval(`(() => {
    ${PRELUDE}
    rowOf(0).querySelector('.pat-check').click();
    q('#btnBulkDelete').click();
    return { names: names(), locks: locks() };
  })()`);
  check('删除第 1 段：自动名的段跟着重新编号，手动名一个字不动',
    afterBulk.names.join(',') === '终幕弹幕,第 2 段,第 3 段' && afterBulk.locks.join(',') === 'true,false,false', JSON.stringify(afterBulk));

  const dupRes = await cdp.eval(`(() => {
    ${PRELUDE}
    rowOf(0).querySelector('[data-act="dup"]').click();
    const afterManualDup = names();
    const locksAfterManualDup = locks();
    rowOf(3).querySelector('[data-act="dup"]').click();
    return { afterManualDup, locksAfterManualDup, afterAutoDup: names(), locksAfterAutoDup: locks() };
  })()`);
  check('复制手动命名的段：副本也是手动名；复制自动命名的段：副本跟着重新编号',
    dupRes.afterManualDup.join(',') === '终幕弹幕,终幕弹幕 · 副本,第 3 段,第 4 段' && dupRes.locksAfterManualDup.join(',') === 'true,true,false,false' &&
    dupRes.afterAutoDup.join(',') === '终幕弹幕,终幕弹幕 · 副本,第 3 段,第 4 段,第 5 段' && dupRes.locksAfterAutoDup.join(',') === 'true,true,false,false,false',
    JSON.stringify(dupRes));

  const escTarget = await dblClickLabel(2);
  const escOpened = await renameOpen();
  await cdp.send('Input.insertText', { text: '不该留下' });
  await pressKey('Escape', 'Escape', 27);
  const afterEsc = await cdp.eval(`(() => {
    ${PRELUDE}
    return { names: names(), locks: locks(), inputs: document.querySelectorAll('#patternList .pat-rename').length };
  })()`);
  check('Esc 取消：输入框关掉，段名和锁定状态都没变',
    escOpened.count === 1 && afterEsc.inputs === 0 && afterEsc.names[2] === escTarget.name &&
    afterEsc.locks.join(',') === 'true,true,false,false,false', JSON.stringify({ opened: escOpened, after: afterEsc }));

  const clearTarget = await dblClickLabel(0);
  const clearOpened = await renameOpen();
  await cdp.eval(`(() => { document.querySelector('#patternList .pat-rename').value = ''; })()`);
  await pressKey('Enter', 'Enter', 13);
  const afterClear = await cdp.eval(`(() => {
    ${PRELUDE}
    return { names: names(), locks: locks(), inputs: document.querySelectorAll('#patternList .pat-rename').length };
  })()`);
  check('把段名清空再回车：交回自动编号',
    clearOpened.count === 1 && clearOpened.value === clearTarget.name && afterClear.inputs === 0 &&
    afterClear.names.join(',') === '第 1 段,终幕弹幕 · 副本,第 3 段,第 4 段,第 5 段' &&
    afterClear.locks.join(',') === 'false,true,false,false,false', JSON.stringify({ opened: clearOpened, after: afterClear }));

  const inspRes = await cdp.eval(`(() => {
    ${PRELUDE}
    rowOf(2).click();
    const el = q('#patName');
    el.value = '检查器改名';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    const afterRename = { names: names(), locks: locks(), field: q('#patName').value };
    q('#btnAddPattern').click();
    const afterAdd = names();
    rowOf(2).click();
    const el2 = q('#patName');
    el2.value = '';
    el2.dispatchEvent(new Event('input', { bubbles: true }));
    el2.dispatchEvent(new Event('change', { bubbles: true }));
    return { afterRename, afterAdd, afterClear: names(), locksAfterClear: locks(), field: q('#patName').value };
  })()`);
  check('右栏「名称」里改名同样算手动名：之后新建一段也不会被自动编号覆盖',
    inspRes.afterRename.names[2] === '检查器改名' && inspRes.afterRename.locks[2] === true && inspRes.afterRename.field === '检查器改名' &&
    inspRes.afterAdd[2] === '检查器改名' && inspRes.afterAdd[5] === '第 6 段', JSON.stringify(inspRes.afterRename));
  check('右栏里把名称清空：交回自动编号，输入框里写回「第 3 段」',
    inspRes.afterClear[2] === '第 3 段' && inspRes.locksAfterClear[2] === false && inspRes.field === '第 3 段', JSON.stringify({ n: inspRes.afterClear, l: inspRes.locksAfterClear, f: inspRes.field }));

  /* 老数据迁移：没有锁定标记的工程，段名长得像「第 N 段」的当自动，其余当手动 */
  const legacy = {
    version: 2,
    name: '老工程',
    encounters: [{
      id: 'enc_legacy', name: '老敌人', kind: 'mob', theme: '#a78bfa',
      patterns: [
        { id: 'lp1', name: '第 3 段', color: '#a78bfa', emitters: [{ type: 'ring' }] },
        { id: 'lp2', name: '第 2 段', color: '#a78bfa', emitters: [{ type: 'ring' }] },
        { id: 'lp3', name: '第 2 段', color: '#a78bfa', emitters: [{ type: 'ring' }] },
        { id: 'lp4', name: '终幕', color: '#a78bfa', emitters: [{ type: 'ring' }] }
      ],
      godot: { id: 'legacy', name: '老敌人', kind: 'normal', rounds: [[0], [1], [2], [3]] }
    }]
  };
  /* 页面卸载前会把改动写回缓存：新文档在跑页面脚本之前把老数据塞回去 */
  const legacyAdd = await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: 'try { localStorage.setItem("danmaku-studio.v3", ' + JSON.stringify(JSON.stringify(legacy)) + '); } catch (e) {}'
  });
  await cdp.send('Page.reload', { ignoreCache: true });
  await sleep(900);
  await cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: legacyAdd.identifier });
  const legacyRes = await cdp.eval(`(() => {
    ${PRELUDE}
    const before = names();
    const locksBefore = locks();
    q('#btnAddPattern').click();
    return { before, locksBefore, afterAdd: names() };
  })()`);
  check('老工程（没有锁定标记）：像「第 N 段」的按段号重排，其它段名当手动名保留',
    legacyRes.before.join(',') === '第 1 段,第 2 段,第 3 段,终幕' && legacyRes.locksBefore.join(',') === 'false,false,false,true' &&
    legacyRes.afterAdd.join(',') === '第 1 段,第 2 段,第 3 段,终幕,第 5 段', JSON.stringify(legacyRes));
  await freshReload();

  console.log('\n[12] 回合只用一次 / 每回合模式');
  await freshReload();
  const roundMetaRes = await cdp.eval(`(() => {
    const q = (s) => document.querySelector(s);
    const D = window.__DANMAKU__;
    const groups = () => [...document.querySelectorAll('#patternList .round-group[data-round]')];
    const checks = () => groups().map(g => g.querySelector('[data-round-once]').checked);
    const modes = () => groups().map(g => g.querySelector('[data-round-mode]').value);
    [...document.querySelectorAll('#encounterTabs [data-eid]')][2].click();
    const enc = D.data.encounters.find(e => e.id === D.state.encId);
    const scriptOf = () => {
      q('#btnScript').click();
      const v = q('#scriptOutput').value;
      q('[data-close-script]').click();
      return v;
    };
    const out = {};
    out.hasControls = groups().length === 3 && groups().every(g => !!g.querySelector('[data-round-once]') && !!g.querySelector('[data-round-mode]'));
    out.before = { rounds: enc.godot.rounds.length, once: enc.godot.roundOnce.slice(), modes: enc.godot.roundModes.slice(), checks: checks(), uiModes: modes() };
    const s0 = scriptOf();
    out.s0 = { hasOnce: s0.includes('round_once'), modes: (s0.match(/"round_modes": "[^"]*"/) || [''])[0] };
    groups()[1].querySelector('[data-round-once]').click();
    out.afterOnce = { once: enc.godot.roundOnce.slice(), checks: checks(), defined: enc.godot.roundOnceDefined };
    const s1 = scriptOf();
    out.s1 = {
      once: (s1.match(/"round_once": "[^"]*"/) || [''])[0],
      modes: (s1.match(/"round_modes": "[^"]*"/) || [''])[0],
      onceCount: (s1.match(/round_once/g) || []).length,
      topLevel: s1.indexOf('"round_once"') >= 0 && s1.indexOf('"round_once"') < s1.indexOf('"modules"'),
    };
    const sel = groups()[0].querySelector('[data-round-mode]');
    sel.value = 'loop';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    out.afterMode = { modes: enc.godot.roundModes.slice(), uiModes: modes(), defined: enc.godot.roundModesDefined };
    const s2 = scriptOf();
    out.s2modes = (s2.match(/"round_modes": "[^"]*"/) || [''])[0];
    q('#btnAddRound').click();
    out.afterAdd = { rounds: enc.godot.rounds.length, onceLen: enc.godot.roundOnce.length, modesLen: enc.godot.roundModes.length, checks: checks(), uiModes: modes() };
    q('#patternList .round-group[data-round="3"] [data-round-act="del"]').click();
    out.afterDel = { rounds: enc.godot.rounds.length, onceLen: enc.godot.roundOnce.length, modesLen: enc.godot.roundModes.length, checks: checks(), uiModes: modes() };
    [...document.querySelectorAll('#encounterTabs [data-eid]')].pop().click();
    const s3 = scriptOf();
    out.boss = { hasOnce: s3.includes('round_once'), hasModes: s3.includes('round_modes') };
    return out;
  })()`);
  check('slime_c 默认：三个回合模式为 chase / loop / chase，「只用一次」全关且导出带 round_modes',
    roundMetaRes.hasControls && roundMetaRes.before.rounds === 3 &&
    roundMetaRes.before.once.join(',') === 'false,false,false' &&
    roundMetaRes.before.modes.join(',') === 'chase,loop,chase' &&
    roundMetaRes.before.uiModes.join(',') === 'chase,loop,chase' &&
    roundMetaRes.before.checks.every(v => v === false) &&
    roundMetaRes.s0.hasOnce === false && roundMetaRes.s0.modes === '"round_modes": "chase,loop,chase"', JSON.stringify(roundMetaRes));
  check('第 2 回合勾「只用一次」：导出顶层 round_once = "false,true,false"，round_modes 不变',
    roundMetaRes.afterOnce.once.join(',') === 'false,true,false' &&
    roundMetaRes.afterOnce.checks.join(',') === 'false,true,false' && roundMetaRes.afterOnce.defined === true &&
    roundMetaRes.s1.once === '"round_once": "false,true,false"' &&
    roundMetaRes.s1.modes === '"round_modes": "chase,loop,chase"' &&
    roundMetaRes.s1.onceCount === 1 && roundMetaRes.s1.topLevel === true, JSON.stringify(roundMetaRes));
  check('把第 1 回合模式改为 loop：导出 round_modes = "loop,loop,chase"',
    roundMetaRes.afterMode.modes.join(',') === 'loop,loop,chase' &&
    roundMetaRes.afterMode.uiModes.join(',') === 'loop,loop,chase' &&
    roundMetaRes.afterMode.defined === true && roundMetaRes.s2modes === '"round_modes": "loop,loop,chase"', JSON.stringify(roundMetaRes));
  check('新增 / 删除回合：roundOnce、roundModes 数组与 rounds 同长度，默认项 false / 空',
    roundMetaRes.afterAdd.rounds === 4 && roundMetaRes.afterAdd.onceLen === 4 && roundMetaRes.afterAdd.modesLen === 4 &&
    roundMetaRes.afterAdd.checks.join(',') === 'false,true,false,false' &&
    roundMetaRes.afterAdd.uiModes.join(',') === 'loop,loop,chase,' &&
    roundMetaRes.afterDel.rounds === 3 && roundMetaRes.afterDel.onceLen === 3 && roundMetaRes.afterDel.modesLen === 3 &&
    roundMetaRes.afterDel.checks.join(',') === 'false,true,false' &&
    roundMetaRes.afterDel.uiModes.join(',') === 'loop,loop,chase', JSON.stringify(roundMetaRes));
  check('没有回合级字段的 BOSS：导出不含 round_once / round_modes',
    roundMetaRes.boss.hasOnce === false && roundMetaRes.boss.hasModes === false, JSON.stringify(roundMetaRes));

  await freshReload();
  const seqRes = await cdp.eval(`(async () => {
    const q = (s) => document.querySelector(s);
    const D = window.__DANMAKU__;
    const frames = (n) => Promise.race([
      new Promise((r) => { let i = 0; const step = () => (++i >= n ? r() : requestAnimationFrame(step)); requestAnimationFrame(step); }),
      new Promise((r) => setTimeout(r, 1500))
    ]);
    const onceBoxes = () => [...document.querySelectorAll('#patternList .round-group[data-round] [data-round-once]')];
    [...document.querySelectorAll('#encounterTabs [data-eid]')].pop().click();
    const seqBox = q('#chkSequence');
    const out = {};
    onceBoxes()[1].click();
    out.labels = [...document.querySelectorAll('#patternList .round-once')].map(el => el.textContent.trim());
    if (!D.state.playing) q('#btnPlay').click();
    seqBox.click();
    const run = async () => {
      const seen = [D.state.roundIndex];
      for (let i = 0; i < 14; i++) {
        D.sim.finished = true;
        D.state.advTimer = 10;
        await frames(2);
        if (D.state.seqStopped) break;
        const ri = D.state.roundIndex;
        if (ri !== seen[seen.length - 1]) seen.push(ri);
      }
      return seen;
    };
    out.run1 = await run();
    if (D.state.sequence) seqBox.click();
    onceBoxes()[1].click();
    q('#patternList .round-group[data-round="0"] .pat-row').click();
    if (!D.state.playing) q('#btnPlay').click();
    seqBox.click();
    out.run2 = await run();
    if (D.state.sequence) seqBox.click();
    out.afterUnchecked = onceBoxes()[1].checked;
    return out;
  })()`);
  check('连播预览：第 2 回合勾「只用一次」后只出现一次（0→1→2→0→2→0）',
    seqRes.labels.join(',') === '只用一次,只用一次,只用一次' &&
    seqRes.run1.join(',') === '0,1,2,0,2,0' && seqRes.run1.filter(v => v === 1).length === 1,
    JSON.stringify(seqRes));
  check('取消勾选「只用一次」后重新连播：第 2 回合每轮都回来（0→1→2→0→1→2）',
    seqRes.afterUnchecked === false && seqRes.run2.join(',') === '0,1,2,0,1,2' && seqRes.run2.filter(v => v === 1).length === 2,
    JSON.stringify(seqRes));
  await freshReload();

  check('无 console error', cdp.consoleErrors.length === 0, cdp.consoleErrors.join('\n'));
  check('无未捕获异常', cdp.exceptions.length === 0, cdp.exceptions.join('\n'));
  check('无 Log error', cdp.logErrors.length === 0, cdp.logErrors.join('\n'));

  console.log('\nUI 验收全部通过：' + passed + ' 项\n');
  cdp.ws.close();
})().catch((err) => {
  console.error('\nUI 验收失败：' + (err && err.stack ? err.stack : err));
  process.exit(1);
});
