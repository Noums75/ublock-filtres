#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import assert from 'node:assert/strict';

const file = readFileSync(new URL('../twitch/vaft-ublock-origin-corrige.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const header = 'twitch-videoad.js text/javascript\n';
assert.ok(file.startsWith(header), 'En-tête de scriptlet uBO manquant');
const body = file.slice(header.length).trimEnd();
assert.doesNotMatch(body, /^[ \t]*$/m, 'Une ligne vide termine prématurément la ressource VAFT dans uBlock Origin');
new Script(body, { filename: 'vaft-ublock-origin-corrige.js' });
assert.match(file, /const ourTwitchAdSolutionsVersion = \d+;/);
assert.ok(file.includes('MIT License'));
const filters = readFileSync(new URL('../twitch/twitch-filters.txt', import.meta.url), 'utf8');
assert.ok(filters.split(/\r?\n/).some(line => line.trim() === 'twitch.tv##+js(twitch-videoad)'));
console.log('OK : syntaxe du scriptlet, version, licence et liste de filtres.');
