window.MyMP = window.MyMP || {};

(function (MP) {
    var fs = require('fs');
    var path = require('path');
    var empireSavePath = path.join('mods', 'GOTODMP', 'mp_hw_empire.json');

    MP.activeChallenge = null; // { id, title, targetType, minVal, reward }
    MP.yearlyGames = [];       // Игры, вышедшие за текущий год (для премии Awards)
    MP.takeoverMasters = {};   // Кто выкупил 100% моих акций: { buyerId: true }

    var challengeTemplates = [
        { title: 'Шедевр индустрии: выпустить игру с оценкой 8.5+', type: 'game_score', min: 8.5, reward: 200000 },
        { title: 'Гонка вооружений: выпустить железо мощностью 7+', type: 'hw_power', min: 7, reward: 220000 },
        { title: 'Народный хит: выпустить игру с оценкой 8.0+', type: 'game_score', min: 8.0, reward: 160000 }
    ];

    // Сохранение и загрузка выпущенного железа и выкупленных ИИ-корпораций
    MP.saveEmpire = function () {
        try {
            var payload = {
                myHardware: MP.myHardware || [],
                ownedAiCorps: MP.ownedAiCorps || [],
                officeHardwareBonus: MP.officeHardwareBonus || 0,
                takeoverMasters: MP.takeoverMasters || {}
            };
            if (MP.writeJsonAsync) MP.writeJsonAsync(empireSavePath, payload); else fs.writeFileSync(empireSavePath, JSON.stringify(payload), 'utf8');
        } catch (e) {}
    };

    MP.loadEmpire = function () {
        try {
            if (fs.existsSync(empireSavePath)) {
                var data = JSON.parse(fs.readFileSync(empireSavePath, 'utf8'));
                if (data) {
                    MP.myHardware = data.myHardware || [];
                    MP.ownedAiCorps = data.ownedAiCorps || [];
                    MP.officeHardwareBonus = data.officeHardwareBonus || 0;
                    MP.takeoverMasters = data.takeoverMasters || {};
                }
            }
        } catch (e) {}
    };

    // Еженедельная проверка премии GOTODMP Awards (раз в 48 недель) и челленджей (раз в 96 недель)
    MP.v3WeeklyTick = function () {
        if (typeof GameManager === 'undefined' || !GameManager.company) return;
        var c = GameManager.company;
        var w = c.currentWeek || 1;

        // Только Хост управляет запуском глобальных событий
        if (!MP.server) return;

        // 1. Запуск нового сетевого челленджа раз в 2 игровых года (96 недель)
        if ((w % 96) === 12) {
            var tpl = challengeTemplates[Math.floor(Math.random() * challengeTemplates.length)];
            var ch = {
                id: 'ch_' + Date.now(),
                title: tpl.title,
                type: tpl.type,
                min: tpl.min,
                reward: tpl.reward
            };
            MP.send({ type: 'v3_event', sub: 'new_challenge', challenge: ch });
        }

        // 2. Подведение итогов премии GOTODMP Awards в конце каждого года (48-я неделя)
        if ((w % 48) === 0 && MP.yearlyGames.length > 0) {
            MP.yearlyGames.sort(function (a, b) { return parseFloat(b.score) - parseFloat(a.score); });
            var winner = MP.yearlyGames[0];
            MP.yearlyGames = [];
            MP.send({
                type: 'v3_event',
                sub: 'awards_winner',
                winnerId: winner.ownerId,
                company: winner.company,
                gameTitle: winner.title,
                score: winner.score,
                prize: 150000
            });
        }
    };

    MP.checkChallengeComplete = function (evType, val) {
        if (!MP.activeChallenge) return;
        if (MP.activeChallenge.type === evType && val >= MP.activeChallenge.min) {
            var chId = MP.activeChallenge.id;
            var reward = MP.activeChallenge.reward;
            var title = MP.activeChallenge.title;
            MP.activeChallenge = null;
            if (GameManager && GameManager.company) {
                GameManager.company.adjustCash(reward, 'Награда за сетевой челлендж');
            }
            MP.send({ type: 'v3_event', sub: 'challenge_won', chId: chId, winnerName: GameManager.company.name, title: title, reward: reward });
            MP.notify('Челлендж выполнен!', 'Вы первым выполнили контракт «' + title + '» и получили ' + MP.fmtMoney(reward) + '!');
        }
    };

    MP.handleV3Event = function (msg) {
        var c = (typeof GameManager !== 'undefined') ? GameManager.company : null;
        if (msg.sub === 'new_challenge') {
            MP.activeChallenge = msg.challenge;
            MP.addChat('Контракт', 'Новый челлендж: ' + msg.challenge.title + ' (Приз: ' + MP.fmtMoney(msg.challenge.reward) + ')');
            MP.notify('Новый сетевой контракт!', msg.challenge.title);
            if (MP.renderV3Banner) MP.renderV3Banner();
        } else if (msg.sub === 'challenge_won') {
            MP.activeChallenge = null;
            MP.addChat('Контракт', 'Студия ' + msg.winnerName + ' выполнила челлендж «' + msg.title + '» и забрала ' + MP.fmtMoney(msg.reward) + '!');
            if (MP.renderV3Banner) MP.renderV3Banner();
        } else if (msg.sub === 'awards_winner') {
            MP.addChat('GOTODMP Awards', '🏆 Игра года: «' + msg.gameTitle + '» от ' + msg.company + ' (' + msg.score + '/10)! Приз: $150,000');
            if (msg.winnerId === MP.myId && c) {
                c.adjustCash(msg.prize, 'Премия GOTODMP Awards: Игра года');
                c.fans += 5000;
                MP.notify('🏆 ПОБЕДА В GOTODMP AWARDS!', 'Ваша игра «' + msg.gameTitle + '» стала Игрой года! (+$150,000 и +5000 фанатов)');
            } else {
                MP.notify('GOTODMP Awards', 'Игрой года стала «' + msg.gameTitle + '» (' + msg.company + ')');
            }
        } else if (msg.sub === 'hostile_takeover' && msg.targetId === MP.myId) {
            MP.takeoverMasters[msg.senderId] = true;
            MP.saveEmpire();
            MP.notify('ВРАЖДЕБНОЕ ПОГЛОЩЕНИЕ!', 'Студия ' + msg.senderName + ' скупила 100% ваших акций и теперь забирает 25% выручки с ваших игр!');
        } else if (msg.sub === 'takeover_royalty' && msg.targetId === MP.myId && c) {
            c.adjustCash(msg.amount, 'Доля поглощённой студии: ' + msg.gameTitle);
            MP.notify('Доход дочерней студии', 'Получено ' + MP.fmtMoney(msg.amount) + ' (25% от релиза «' + msg.gameTitle + '»)');
        } else if (msg.sub === 'whisper' && msg.targetId === MP.myId) {
            MP.addChat('[Шёпот от ' + msg.senderName + ']', msg.text);
        }
    };

    MP.loadEmpire();
    setInterval(MP.saveEmpire, 12000);
})(window.MyMP);