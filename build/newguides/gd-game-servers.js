'use strict';

const p1 = require('./gd-game-servers-p1');
const p2 = require('./gd-game-servers-p2');
const p3 = require('./gd-game-servers-p3');
const p4 = require('./gd-game-servers-p4');

module.exports = {
  key: 'game-servers',
  chapters: [...p1, ...p2, ...p3, ...p4],
};
