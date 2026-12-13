#!/usr/bin/env node
// Vérifie les règles YouTube et le comportement du script sur un lecteur simulé.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';
import { checkSurveyClicks } from './check-surveys.mjs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const activeRules = text => text.split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('!'));

const youtube = activeRules(read('../youtube/youtube-filters.txt'));
const optional = activeRules(read('../youtube/youtube-interface-optionnel.txt'));
const twitch = activeRules(read('../twitch/twitch-filters.txt'));
const combined = activeRules(read('../filtres-complets.txt'));
const surveyRule = 'youtube.com##+js(streamclean-skip-surveys)';
const cosmetics = youtube.filter(rule => rule !== surveyRule);
const lite = activeRules(read('../youtube/youtube-lite.txt'));

assert.deepEqual(lite, cosmetics, 'Lite doit reprendre uniquement les règles cosmétiques YouTube');
assert.ok(cosmetics.length >= 6 && cosmetics.length <= 20, 'Nombre de règles non prévu');
assert.ok(optional.length >= 2 && optional.length <= 10, 'Liste optionnelle incomplète');
assert.equal(new Set(youtube).size, youtube.length, 'Doublons YouTube');
assert.equal(new Set(combined).size, combined.length, 'Doublons liste combinée');
assert.deepEqual(combined, [...twitch, ...youtube], 'La liste complète doit réunir Twitch et YouTube seulement');
assert.ok(youtube.includes(surveyRule), 'Activation du script d’enquête absente');
for (const rule of [...cosmetics, ...optional]) {
    assert.match(rule, /^(?:youtube\.com|m\.youtube\.com)##(?:#|\.|ytd-|ytm-|yt-lockup-view-model:has\()/,
      'Règle non cosmétique ou domaine inattendu : ' + rule);
    assert.doesNotMatch(rule, /\+js\(|googlevideo|#movie_player|#player-ads|ytp-ad|playerResponse|ytInitialPlayerResponse/i,
      'Interception vidéo ou règle risquée : ' + rule);
}
const [resourceName, world, ...resource] = read('../youtube/skip-surveys.js').trimEnd().split(/\r?\n/);
assert.equal(resourceName, '/// streamclean-skip-surveys.js');
assert.equal(world, '/// world ISOLATED');
assert.ok(resource.length && resource.every(line => line.trim()), 'Une ligne vide termine prématurément la ressource uBO');
checkSurveyClicks(new Script(resource.join('\n'), { filename: 'skip-surveys.js' }));
assert.ok(read('../youtube/README.md').includes('Quick fixes'), 'Instructions uBO manquantes');
console.log('OK: filtres YouTube, clics sur les enquêtes simulées, liste optionnelle et liste combinée.');
