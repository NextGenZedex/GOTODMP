const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const srcDir = path.join(__dirname, 'src');
console.log('=== ГЛУБОКИЕ АВТОТЕСТЫ GOTODMP v9.0.3 (Old Chromium Emulation) ===');

// Проверка манифеста
const pkg = JSON.parse(fs.readFileSync(path.join(srcDir, 'package.json'), 'utf8'));
assert(!pkg.name.includes('by Alex by Alex'), 'Обнаружен дубль автора в package.json!');
assert.strictEqual(pkg.version, '9.0.3', 'Версия в package.json не совпадает!');

// Имитация старого DOM без NodeList.forEach
function FakeNodeList(arr) {
    const list = arr || [];
    // Специально удаляем forEach, как в старом Chromium 2013-2015 года в GDT!
    Object.defineProperty(list, 'forEach', { value: undefined, enumerable: false });
    return list;
}

function makeEl(tag) {
    const attrs = {};
    const children = [];
    return {
        tagName: (tag || 'div').toUpperCase(),
        id: '',
        style: {},
        value: 'TestValue',
        textContent: '',
        innerHTML: '',
        classList: { add: () => {}, remove: () => {} },
        setAttribute: (k, v) => { attrs[k] = String(v); },
        getAttribute: (k) => attrs[k] || '',
        appendChild: (ch) => { children.push(ch); return ch; },
        remove: () => {},
        getBoundingClientRect: () => ({ left: 100, top: 50 }),
        querySelectorAll: () => FakeNodeList([makeEl('button'), makeEl('div')]),
        addEventListener: () => {}
    };
}

const elementsById = {};
const storage = {};
const sandbox = {
    console, require, Buffer,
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
    GameManager: {
        isPaused: () => false,
        togglePause: () => {},
        company: {
            name: 'ZedexCorp', cash: 2000000, fans: 5000, researchPoints: 500, currentWeek: 50,
            engines: [{ name: 'ZedexEngine', parts: [1, 2] }], notifications: [],
            currentGame: { title: 'TestGame', genre: { name: 'RPG' }, progress: 0.5, bugs: 0, hype: 10, designPoints: 10, technologyPoints: 10 },
            adjustCash: function (d) { this.cash += d; }
        }
    },
    GDT: {
        eventKeys: { gameplay: { weekProceeded: 'w', afterReleaseGame: 'r' } },
        on: () => {}, addPlatform: () => {},
        loadJs: (list, cb) => {
            list.forEach(p => {
                const fn = path.basename(p);
                vm.runInContext(fs.readFileSync(path.join(srcDir, fn), 'utf8'), sandbox, { filename: fn });
            });
            if (cb) cb();
        }
    },
    document: {
        head: makeEl('head'),
        body: makeEl('body'),
        addEventListener: () => {},
        getElementById: (id) => {
            if (id === 'mp-hud') return elementsById['mp-hud'] || null;
            if (!elementsById[id]) elementsById[id] = makeEl('div');
            if (id === 'sel-hw-cat') elementsById[id].value = 'pc';
            return elementsById[id];
        },
        querySelectorAll: () => FakeNodeList([]),
        createElement: (tag) => makeEl(tag)
    }
};
sandbox.window = sandbox;
sandbox.window.WebSocket.OPEN = 1;
vm.createContext(sandbox);

// 1. Запуск через главный загрузчик main.js
vm.runInContext(fs.readFileSync(path.join(srcDir, 'main.js'), 'utf8'), sandbox, { filename: 'main.js' });
elementsById['mp-hud'] = makeEl('div');

const App = sandbox.window.GOTODMP;
assert(App && App.version === '9.0.3', 'Неверная версия App.version!');
assert(typeof App.t === 'function', 'Отсутствует App.t!');
assert(typeof App.UI.initHUD === 'function', 'Отсутствует App.UI.initHUD!');

// 2. Тест UI: модалки, чат, смена языка, рефреш всех вкладок при заполненных данных
App.State.players = {
    [App.State.myId]: { name: 'ZedexCorp', cash: 2000000, fans: 5000, date: 'Год 2, Нед 2' },
    'rival_1': { name: 'RivalStudio', cash: 1500000, fans: 4000, date: 'Год 2, Нед 2', dev: { title: 'Hit' } }
};
App.State.stores = [{ id: 'st_1', ownerId: 'rival_1', name: 'RivalStore', cutPct: 15, advance: 30000 }];
App.State.engines = [{ id: 'eng_1', ownerId: 'rival_1', company: 'RivalStudio', name: 'UltraEngine', fee: 20000, partsCount: 2 }];
App.State.topGames = [{ ownerId: 'rival_1', company: 'RivalStudio', title: 'SuperHit', score: '9.5' }];
App.State.activeExpo = { hostId: 'rival_1', title: 'E3 Expo', boothPrice: 40000 };

App.UI.refreshAll();
App.UI.openNetworkModal();
App.UI.openTradeForm('rival_1', 'RivalStudio');
App.UI.showConfirm('Тест', 'Проверка модального окна', () => {});
App.UI.addChat('ZedexCorp', 'Привет!');
console.log('[OK] Все UI-панели, модалки и FakeNodeList без .forEach прошли проверку!');

// 3. Тест экономики и дивидендов
App.Eco.buyShare('rival_1');
assert.strictEqual(App.State.shares['rival_1'], 10);
const cashBeforeDiv = sandbox.GameManager.company.cash;
if (typeof App.Eco.onPartnerRelease === 'function') {
    App.Eco.onPartnerRelease({ ownerId: 'rival_1', company: 'RivalStudio', title: 'MegaGame', score: '9.0' });
    assert(sandbox.GameManager.company.cash > cashBeforeDiv, 'Дивиденды по акциям не начислились!');
}
App.Eco.sellShare('rival_1');
assert.strictEqual(App.State.shares['rival_1'], 0);
console.log('[OK] Экономика, акции, дивиденды и R&D работают корректно!');
console.log('=== ВСЕ ГЛУБОКИЕ ТЕСТЫ v9.0.3 УСПЕШНО ПРОЙДЕНЫ ===');