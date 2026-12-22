const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const srcDir = path.join(__dirname, 'src');
console.log('=== АВТОТЕСТЫ АРХИТЕКТУРЫ GOTODMP v9.0 ===');

const storage = {};
const sandbox = {
    console, require, Buffer,
    setTimeout: (fn) => fn, setInterval: () => 1, clearTimeout: () => {}, clearInterval: () => {},
    localStorage: { getItem: (k) => storage[k] || null, setItem: (k, v) => { storage[k] = String(v); }, get length() { return Object.keys(storage).length; }, key: (i) => Object.keys(storage)[i] },
    WebSocket: function () { this.readyState = 1; this.send = () => {}; },
    Notification: function () {},
    GameManager: {
        company: {
            name: 'ZedexCorp', cash: 1000000, fans: 5000, researchPoints: 500, currentWeek: 50,
            engines: [{ name: 'ZedexEngine', parts: [1, 2] }], notifications: [],
            currentGame: { title: 'TestGame', genre: { name: 'RPG' }, progress: 0.5, bugs: 0, hype: 10, designPoints: 10, technologyPoints: 10 },
            adjustCash: function (d) { this.cash += d; }
        }
    },
    GDT: { eventKeys: { gameplay: { weekProceeded: 'w', afterReleaseGame: 'r' } }, on: () => {}, loadJs: () => {}, addPlatform: (p) => { sandbox._plats.push(p); } },
    _plats: [],
    document: {
        head: { appendChild: () => {} }, body: { appendChild: () => {} },
        getElementById: () => ({ style: {}, onclick: null, value: '', textContent: '', innerHTML: '', appendChild: () => {}, querySelectorAll: () => [] }),
        querySelectorAll: () => [],
        createElement: () => ({ style: {}, classList: { add: () => {}, remove: () => {} }, appendChild: () => {}, querySelectorAll: () => [], setAttribute: () => {}, getAttribute: () => '' })
    }
};
sandbox.window = sandbox;
sandbox.window.WebSocket.OPEN = 1;
vm.createContext(sandbox);

['core.js', 'net.js', 'economy.js', 'hardware.js', 'ui.js'].forEach(f => {
    vm.runInContext(fs.readFileSync(path.join(srcDir, f), 'utf8'), sandbox, { filename: f });
    console.log('[OK] Модуль загружен: ' + f);
});

const App = sandbox.window.GOTODMP;
assert(App, 'window.GOTODMP не создан!');
App.UI.initHUD();
App.Eco.buyShare('rival_1');
assert.strictEqual(App.State.shares['rival_1'], 10);
App.Eco.sellShare('rival_1');
assert.strictEqual(App.State.shares['rival_1'], 0);
console.log('[OK] Биржа акций и HUD работают корректно');
console.log('=== ВСЕ ТЕСТЫ v9.0 ПРОЙДЕНЫ ===');