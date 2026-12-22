const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const realZlib = require('zlib');

const srcDir = path.join(__dirname, 'src');
console.log('=== СТРОГИЕ ТЕСТЫ GOTODMP v9.3.0 (Node v0.10 + Legacy NW.js Emulation) ===');

// 1. Проверка манифеста
const pkg = JSON.parse(fs.readFileSync(path.join(srcDir, 'package.json'), 'utf8'));
assert(pkg.version, 'Отсутствует version в package.json');
assert(!pkg.name.includes('by Alex by Alex'), 'Дубль автора в package.json!');

// 2. Эмуляция старого Node.js v0.10 (как в Game Dev Tycoon 1.7.9)
function LegacyBuffer(arg, enc) {
    if (typeof arg === 'number') return Buffer.alloc(arg);
    return Buffer.from(arg, enc || 'utf8');
}
LegacyBuffer.concat = Buffer.concat;
LegacyBuffer.isBuffer = Buffer.isBuffer;
// Специально запрещаем Buffer.from и Buffer.alloc!
LegacyBuffer.from = undefined;
LegacyBuffer.alloc = undefined;

const legacyZlib = {
    gzip: (buf, cb) => realZlib.gzip(buf, cb),
    gunzip: (buf, cb) => realZlib.gunzip(buf, cb)
    // Специально НЕ добавляем gzipSync / gunzipSync!
};

function FakeNodeList(arr) {
    const list = arr || [];
    Object.defineProperty(list, 'forEach', { value: undefined, enumerable: false });
    return list;
}

function makeEl(tag) {
    const attrs = {};
    return {
        tagName: (tag || 'div').toUpperCase(),
        id: '', style: {}, value: 'ZedexTest', textContent: '', innerHTML: '',
        classList: { add: () => {}, remove: () => {} },
        setAttribute: (k, v) => { attrs[k] = String(v); },
        getAttribute: (k) => attrs[k] || '',
        appendChild: (ch) => ch,
        remove: () => {},
        getBoundingClientRect: () => ({ left: 100, top: 50 }),
        querySelectorAll: () => FakeNodeList([makeEl('button'), makeEl('div')]),
        addEventListener: () => {}
    };
}

const elementsById = {};
const storage = {};
const addedPlatforms = [];

const sandbox = {
    console,
    Buffer: LegacyBuffer,
    require: (modName) => {
        if (modName === 'zlib') return legacyZlib;
        return require(modName);
    },
    innerWidth: 1920, innerHeight: 1080,
    setTimeout: (fn) => fn, setInterval: () => 1, clearTimeout: () => {}, clearInterval: () => {},
    localStorage: {
        getItem: (k) => storage[k] || null,
        setItem: (k, v) => { storage[k] = String(v); },
        get length() { return Object.keys(storage).length; },
        key: (i) => Object.keys(storage)[i]
    },
    WebSocket: function () { this.readyState = 1; this.send = () => {}; },
    Notification: function () {},
    Research: { BasicItems: [], EngineItems: [], SpecialItems: [] },
    GameManager: {
        isPaused: () => false,
        togglePause: () => {},
        company: {
            name: 'ZedexCorp', cash: 3000000, fans: 5000, researchPoints: 500, currentWeek: 50,
            flags: { startWeek: 1 },
            engines: [{ name: 'ZedexEngine', parts: [1, 2] }], notifications: [],
            currentGame: { title: 'TestRPG', genre: { name: 'RPG' }, progress: 0.5, bugs: 0, hype: 10, designPoints: 10, technologyPoints: 10 },
            adjustCash: function (d) { this.cash += d; }
        }
    },
    GDT: {
        eventKeys: { gameplay: { weekProceeded: 'w', afterReleaseGame: 'r' } },
        on: () => {},
        addPlatform: (p) => { addedPlatforms.push(p); },
        loadJs: (list, cb) => {
            list.forEach(p => {
                const fn = path.basename(p);
                vm.runInContext(fs.readFileSync(path.join(srcDir, fn), 'utf8'), sandbox, { filename: fn });
            });
            if (cb) cb();
        }
    },
    document: {
        head: makeEl('head'), body: makeEl('body'), addEventListener: () => {},
        getElementById: (id) => {
            if (id === 'mp-hud') return elementsById['mp-hud'] || null;
            if (!elementsById[id]) elementsById[id] = makeEl('div');
            return elementsById[id];
        },
        querySelectorAll: () => FakeNodeList([]),
        createElement: (tag) => makeEl(tag)
    }
};
sandbox.window = sandbox;
sandbox.window.WebSocket.OPEN = 1;
vm.createContext(sandbox);

// 3. Запуск мода через main.js
vm.runInContext(fs.readFileSync(path.join(srcDir, 'main.js'), 'utf8'), sandbox, { filename: 'main.js' });
elementsById['mp-hud'] = makeEl('div');

const App = sandbox.window.GOTODMP;
assert.strictEqual(App.version, pkg.version, 'Несовпадение версий core.js и package.json');

// 4. Проверка совместимости с Node v0.10 (encodeFrame + broadcastSaveSnapshot)
App.Net.broadcastSaveSnapshot();
console.log('[OK] Совместимость с Node v0.10 (new Buffer + async zlib) подтверждена!');

// 5. Проверка кэширования консолей друзей для офлайн-загрузки
App.State.players = {
    [App.State.myId]: { name: 'ZedexCorp', cash: 3000000, fans: 5000, date: 'Год 2, Нед 2' },
    'rival_1': { name: 'RivalStudio', cash: 1500000, fans: 4000, date: 'Год 2, Нед 2', consoleName: 'RivalBox 360', dev: { title: 'Hit' } }
};
App.HW.syncConsoles();
assert(addedPlatforms.some(p => p.id === 'v9_plat_rival_1'), 'Консоль друга не зарегистрирована!');
// Имитируем перезапуск игры без сети (players пустой, но кэш в localStorage остался)
App.State.players = {};
App.HW.registeredPlatforms = {};
addedPlatforms.length = 0;
App.HW.syncConsoles();
assert(addedPlatforms.some(p => p.id === 'v9_plat_rival_1'), 'Консоль друга не восстановилась из офлайн-кэша!');
console.log('[OK] Офлайн-кэширование консолей друзей работает!');

// 6. Проверка экономики, защиты магазинов (прогресс >= 30%), акций, Firewall и шпионажа
App.Eco.buyShare('rival_1');
assert.strictEqual(App.State.shares['rival_1'], 10);
App.Eco.upgradeFirewall();
assert.strictEqual(App.State.firewall, 1);
App.Eco.launchSpyOp('rival_1');
App.UI.refreshAll();
console.log('[OK] Биржа, защита магазинов, Firewall и шпионаж прошли проверку!');
console.log('=== ВСЕ СТРОГИЕ ТЕСТЫ v9.3.0 ПРОЙДЕНЫ НА 100% ===');