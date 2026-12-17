/* 从《巅峰之作_战斗》的敌人文件同步默认数据（js/defaults.js）。
 * 用法：node tools/sync-defaults.js              只同步 5 只正式敌人（默认）
 *       node tools/sync-defaults.js --with-tests  连 test_*.gd 一起同步（默认不带，测试敌人用「导入 .gd」读）
 * 需要 Node 18+；只在你想重新快照工程数据时跑。
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const toolRoot = path.join(__dirname, '..');
const projectEnemies = path.join(toolRoot, '..', '巅峰之作_战斗', 'scripts', 'enemies');
const sandbox = { console, Math, Number, JSON, Array, Object, String, Boolean, Infinity, NaN, isFinite, isNaN, parseInt, parseFloat };
vm.createContext(sandbox);
for (const f of ['js/sim.js', 'js/scriptgen.js']) {
  vm.runInContext(fs.readFileSync(path.join(toolRoot, f), 'utf8'), sandbox, { filename: f });
}
const SG = vm.runInContext('DanmakuScriptGen', sandbox);

const FORMAL = ['slime_a', 'slime_b', 'slime_c', 'elite', 'boss'];
const withTests = process.argv.indexOf('--with-tests') >= 0;
const ids = FORMAL.slice();
if (withTests) {
  for (const f of fs.readdirSync(projectEnemies).sort()) {
    if (/^test_.*\.gd$/.test(f)) ids.push(f.replace(/\.gd$/, ''));
  }
}

/* 导入时弹幕段 / 发射器的 id 是随机生成的，每次同步都会把 defaults.js 整个改一遍，diff 没法看。
 * 这里按「敌人 id + 下标」重写成固定的：工程数据没变时，同步出来就是零改动。 */
function fixIds(enc) {
  const gid = enc.godot.id;
  enc.patterns.forEach(function (p, pi) {
    p.id = 'pat_' + gid + '_' + (pi + 1);
    p.emitters.forEach(function (e, ei) {
      e.id = 'em_' + gid + '_' + (pi + 1) + '_' + (ei + 1);
    });
  });
}

const encounters = [];
const warnings = [];
for (const id of ids) {
  const file = path.join(projectEnemies, id + '.gd');
  if (!fs.existsSync(file)) {
    console.error('缺少敌人文件:', file);
    process.exit(1);
  }
  const data = SG.parseEnemyFile(fs.readFileSync(file, 'utf8'));
  const enc = SG.encounterFromData(data, id);
  for (const w of (enc.importWarnings || [])) warnings.push(w);
  delete enc.importWarnings;
  fixIds(enc);
  encounters.push(enc);
}
const out = {
  version: 2,
  name: '巅峰之作_战斗 · 敌人数据快照',
  encounters: encounters
};
const header = '/* =========================================================\n' +
  ' * 弹幕工坊 · 默认数据\n' +
  ' * 来源：D:\\work_on_use\\巅峰之作_战斗\\scripts\\enemies\\*.gd\n' +
  ' * 由 tools/sync-defaults.js 自动生成；改工程数据后重新跑一次即可同步。\n' +
  ' * ========================================================= */\n';
const footer = '\nif (typeof module !== \'undefined\' && module.exports) module.exports = DEFAULT_DATA;\n';
const outFile = path.join(toolRoot, 'js', 'defaults.js');
const text = header + 'const DEFAULT_DATA = ' + JSON.stringify(out, null, 2) + ';\n' + footer;
const before = fs.existsSync(outFile) ? fs.readFileSync(outFile, 'utf8') : null;
fs.writeFileSync(outFile, text, 'utf8');
console.log('已同步 ' + encounters.length + ' 只敌人、' + encounters.reduce((n, e) => n + e.patterns.length, 0) + ' 段弹幕' +
  (withTests ? '（含测试敌人）' : '') + (before === text ? '，内容没变' : ''));
if (warnings.length) console.log('导入提示：\n- ' + warnings.map(w => w.text).join('\n- '));
