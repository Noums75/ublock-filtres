#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { Script, createContext } from 'node:vm';

const source = readFileSync(new URL('../twitch/vaft-ublock-origin-corrige.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const header = 'twitch-videoad.js text/javascript\n';
assert.ok(source.startsWith(header), 'En-tête uBlock Origin invalide');
// Comme uBlock Origin, arrêter la lecture de la ressource à la première ligne vide.
const [resource] = source.split(/\n[ \t]*\n/, 1);
const scriptlet = new Script(resource.slice(header.length), { filename: 'vaft-ublock-origin-corrige.js' });

const gql = 'https://gql.twitch.tv/gql';
const masterUrl = 'https://usher.ttvnw.net/api/v2/channel/hls/fixture.m3u8';
const nativeUrl = 'https://video.example/native/index.m3u8?signature=primary';
const hevcUrl = 'https://video.example/native/hevc.m3u8';
const backupUrl = 'https://usher.ttvnw.net/api/v2/channel/hls/backup/index.m3u8';
const live = '#EXTM3U\n#EXT-X-MEDIA-SEQUENCE:42\n#EXTINF:2.0,live\nclip.m4s\n';
const alternate = '#EXTM3U\n#EXT-X-MAP:URI="init.mp4"\n#EXTINF:2.0,\nclip.m4s\n#EXT-X-TWITCH-PREFETCH:next.m4s\n';
const ad = live + '#EXT-X-DATERANGE:ID="stitched-ad-1",X-TV-TWITCH-AD-URL="https://ads.example/"\n' +
    '#EXTINF:2.0,Advertisement\n#EXT-X-BYTERANGE:256@0\nad.m4s\n#EXT-X-TWITCH-PREFETCH:ad-next.m4s\n';
const avc = '#EXT-X-STREAM-INF:BANDWIDTH=2000000,RESOLUTION=1280x720,FRAME-RATE=60,CODECS="avc1.4D401F,mp4a.40.2"\n';
const hevc = '#EXT-X-STREAM-INF:BANDWIDTH=4000000,RESOLUTION=1280x720,FRAME-RATE=60,CODECS="hvc1.1.6.L120,mp4a.40.2"\n';
const nativeMaster = '#EXTM3U\n#EXT-X-SESSION-DATA:DATA-ID="SERVER-TIME",VALUE="1733484671.2"\n' + avc + nativeUrl + '\n';
const backupMaster = '#EXTM3U\n' + hevc + 'hevc.m3u8\n' +
    avc.replace('FRAME-RATE=60', 'FRAME-RATE=30') + '30fps.m3u8\n' + avc + 'backup/index.m3u8\n';
const token = type => Response.json({
    data: { streamPlaybackAccessToken: { signature: type, value: 'fixture' } }
});
const playerType = options => JSON.parse(options.body).variables.playerType;

function createRuntime(route, { withPlayer = false } = {}) {
    const calls = [];
    const toPage = [];
    const toWorker = [];
    const warnings = [];
    const playerActions = [];
    const location = new URL('https://www.twitch.tv/fixture');
    const blobLocation = 'blob:' + location.origin;
    const blobs = new Map();
    const timers = new Map();
    let now = 100000;
    let timerId = 0;
    let blobId = 0;

    class TestDate extends Date {
        static now() { return now; }
    }
    class TestURL extends URL {
        static createObjectURL(blob) {
            const url = blobLocation + '/' + ++blobId;
            blobs.set(url, blob.text);
            return url;
        }
        static revokeObjectURL(url) { blobs.delete(url); }
    }
    class TestBlob {
        constructor(parts) { this.text = parts.join(''); }
    }
    class TestXHR {
        open(_, url) { this.url = url; }
        overrideMimeType() {}
        send() { this.responseText = blobs.get(this.url); }
    }

    async function network(input, options) {
        const url = input instanceof Request ? input.url : String(input);
        calls.push({ url, options });
        return await route(url, options);
    }

    const globals = {
        URL: TestURL, URLSearchParams, Request, Response, Headers, AbortSignal, AbortController,
        Date: TestDate, fetch: network,
        console: { log() {}, warn(...args) { warnings.push(args); }, error: console.error },
        setTimeout(callback, delay) {
            const id = ++timerId;
            timers.set(id, { callback, at: now + delay });
            return id;
        },
        clearTimeout(id) { timers.delete(id); }
    };
    class NativeWorker {
        constructor(url) {
            this.pageListeners = [];
            this.workerListeners = [];
            const scope = createContext({
                ...globals,
                location: new TestURL(url),
                XMLHttpRequest: TestXHR,
                addEventListener: (_, listener) => this.workerListeners.push(listener),
                postMessage: data => {
                    toPage.push(data);
                    queueMicrotask(() => this.pageListeners.forEach(listener => listener({ data })));
                }
            });
            scope.self = scope;
            new Script(blobs.get(url), { filename: 'generated-vaft-worker.js' }).runInContext(scope);
            this.fetch = (input, options) => scope.fetch(input, options);
        }
        addEventListener(_, listener) { this.pageListeners.push(listener); }
        postMessage(data) {
            toWorker.push(data);
            queueMicrotask(() => this.workerListeners.forEach(listener => listener({ data })));
        }
        terminate() {}
    }

    const video = { currentTime: 10, paused: false, readyState: 4 };
    const player = {
        core: { state: { path: masterUrl, bufferedPosition: 15 } },
        status: 'Playing',
        getHTMLVideoElement: () => video,
        getState() { return this.status; },
        getBufferDuration: () => 0.5,
        isPaused: () => video.paused,
        pause() { playerActions.push('pause'); },
        play() { playerActions.push('play'); }
    };
    const mediaState = {
        props: { content: { type: 'live' } },
        setInitialPlaybackSettings() {},
        setSrc() { playerActions.push('reload'); }
    };
    const react = {
        stateNode: { setPlayerActive() {}, props: { mediaPlayerInstance: player } },
        child: { stateNode: mediaState }
    };
    const root = { _reactRootContainer: { _internalRoot: { current: react } } };
    const document = {
        location,
        readyState: 'loading',
        querySelector(selector) {
            if (!withPlayer) return null;
            if (selector === '#root') return root;
            if (selector === 'video') return video;
            return null;
        }
    };
    const page = createContext({ ...globals, document, location, Worker: NativeWorker, Blob: TestBlob, addEventListener() {} });
    page.window = page;
    scriptlet.runInContext(page);
    const worker = new page.Worker(TestURL.createObjectURL(new TestBlob(['/* Synthetic Twitch worker */'])));
    return {
        page, worker, calls, toPage, toWorker, warnings, video, player, playerActions,
        advance(ms) {
            now += ms;
            for (const [id, timer] of timers) {
                if (timer.at > now) continue;
                timers.delete(id);
                timer.callback();
            }
        }
    };
}

async function until(predicate) {
    for (let attempt = 0; attempt < 300; attempt++) {
        if (predicate()) return;
        await sleep(2);
    }
    assert.fail('Le hook réseau n’a pas émis la requête attendue');
}

async function text(fetchPromise) {
    return (await fetchPromise).text();
}

{
    const runtime = createRuntime(url => {
        if (url === masterUrl) return new Response(nativeMaster);
        if (url === nativeUrl) return new Response(ad);
        return new Response(null, { status: 503 });
    });
    await runtime.page.fetch(gql);
    await runtime.page.fetch(gql, { headers: [['X-Device-Id', 'dev1']] });
    await runtime.page.fetch(new Request(gql, {
        headers: { Authorization: 'OAuth fixture', 'Client-Session-Id': 'session1', 'Client-Version': 'v1' }
    }));
    await runtime.page.fetch('https://not-twitch.example/gql', { headers: { 'X-Device-Id': 'outside' } });
    await runtime.page.fetch('https://gql.twitch.tv:8443/gql', { headers: { 'X-Device-Id': 'outside' } });
    assert.deepEqual(runtime.toWorker, [], 'Les en-têtes de session ne doivent pas être diffusés aux workers');
    assert.equal(runtime.page.AuthorizationHeader, undefined, 'La session reste privée au script');
    await runtime.worker.fetch(masterUrl);
    await runtime.worker.fetch(nativeUrl);
    assert.equal(runtime.calls.at(-1).url, gql);
    const headers = new Headers(runtime.calls.at(-1).options.headers);
    assert.equal(headers.get('X-Device-Id'), 'dev1');
    assert.equal(headers.get('Client-Session-Id'), 'session1');
    assert.equal(headers.get('Authorization'), 'OAuth fixture');
    assert.equal(headers.get('Client-Version'), 'v1');
    assert.doesNotMatch(JSON.stringify([runtime.toPage, runtime.toWorker]), /OAuth fixture|session1|dev1/);

    await runtime.page.fetch(new Request(gql, {
        headers: { Authorization: 'OAuth ignored' }
    }), { headers: new Headers({ 'Client-Version': 'v2' }) });
    runtime.advance(600);
    await runtime.worker.fetch(nativeUrl);
    const guest = new Headers(runtime.calls.at(-1).options.headers);
    assert.equal(guest.get('Client-Version'), 'v2');
    assert.equal(guest.has('Authorization'), false, 'Une session effacée ne doit pas être réutilisée');
    assert.equal(guest.has('Client-Session-Id'), false);

    const request = { body: JSON.stringify([
        { operationName: 'PlaybackAccessToken_Template', variables: { isLive: true, playerType: 'site' } },
        { operationName: 'PlaybackAccessToken', variables: { isVod: true, playerType: 'site' } },
        { operationName: 'OtherOperation', variables: { playerType: 'site' } }
    ]) };
    await runtime.page.fetch(gql, request);
    assert.deepEqual(JSON.parse(runtime.calls.at(-1).options.body).map(op => op.variables.playerType), ['popout', 'site', 'site']);
    assert.equal(JSON.parse(request.body)[0].variables.playerType, 'site', 'Requête appelante modifiée');
    await runtime.page.fetch(gql, { body: 'invalid PlaybackAccessToken JSON' });
    assert.equal(runtime.warnings.length, 1);
}

{
    const rotatedUrl = nativeUrl.replace('primary', 'rotated');
    const freshMaster = nativeMaster.replace('1733484671.2', '1733484676.1').replace(nativeUrl, rotatedUrl);
    const runtime = createRuntime(url => new Response(
        url === masterUrl ? nativeMaster : url.startsWith(masterUrl + '?') ? freshMaster : live,
        { headers: { 'Content-Type': 'application/vnd.apple.mpegurl', 'X-Fixture': 'origin' } }
    ));
    assert.equal(await text(runtime.worker.fetch(masterUrl)), nativeMaster);
    assert.equal(await text(runtime.worker.fetch(new Request(masterUrl + '?sig=fresh&parent_domains=example'))), freshMaster);
    const nativeResponse = await runtime.worker.fetch(new runtime.page.URL(rotatedUrl));
    assert.equal(nativeResponse.headers.get('X-Fixture'), 'origin', 'Les réponses sans pub restent intactes');
    assert.equal(await nativeResponse.text(), live);
    assert.deepEqual(runtime.calls.map(call => call.url), [masterUrl, masterUrl + '?sig=fresh', rotatedUrl],
        'Le chargement du direct ne déclenche aucune requête supplémentaire');
}

{
    let primary = ad;
    let finishBackup;
    const runtime = createRuntime((url, options) => {
        if (url === gql) return token(playerType(options));
        if (url === masterUrl) return new Response(nativeMaster);
        if (url.startsWith(masterUrl + '?sig=')) return new Response(backupMaster);
        if (url.startsWith(nativeUrl)) return new Response(primary);
        assert.equal(url, backupUrl, 'Le flux de secours conserve le codec, la résolution et la fréquence');
        if (finishBackup) return new Response(alternate);
        return new Promise(resolve => { finishBackup = () => resolve(new Response(alternate)); });
    });
    await runtime.worker.fetch(masterUrl);
    const controller = new AbortController();
    const cancelled = runtime.worker.fetch(new Request(nativeUrl, { signal: controller.signal }));
    const polls = [
        text(runtime.worker.fetch(new Request(nativeUrl))),
        text(runtime.worker.fetch(nativeUrl + '&_HLS_msn=42&_HLS_part=0'))
    ];
    await until(() => finishBackup && runtime.calls.filter(call => call.url.startsWith(nativeUrl)).length === 3);
    controller.abort();
    await assert.rejects(cancelled, { name: 'AbortError' }, 'Chaque lecture peut être annulée indépendamment du secours partagé');
    finishBackup();
    const [first, second] = await Promise.all(polls);
    assert.equal(first, second, 'Les lectures simultanées partagent une recherche');
    assert.match(first, /https:\/\/usher\.ttvnw\.net\/api\/v2\/channel\/hls\/backup\/clip\.m4s/);
    assert.match(first, /URI="https:\/\/usher\.ttvnw\.net\/api\/v2\/channel\/hls\/backup\/init\.mp4"/);
    assert.match(first, /#EXT-X-TWITCH-PREFETCH:https:\/\/usher\.ttvnw\.net\/api\/v2\/channel\/hls\/backup\/next\.m4s/);
    assert.equal(runtime.calls.filter(call => call.url === backupUrl).length, 1);
    assert.equal(await text(runtime.worker.fetch(nativeUrl)), first);
    assert.equal(runtime.calls.filter(call => call.url === gql).length, 1, 'Réutilise le manifeste de secours');
    assert.equal(runtime.toPage.filter(event => event.key === 'UpdateAdBlockBanner').length, 1);
    primary = live;
    assert.equal(await text(runtime.worker.fetch(nativeUrl)), live);
    assert.equal(runtime.toPage.at(-1).hasAds, false);
    assert.ok(!runtime.toPage.some(event => event.key === 'ReloadPlayer'), 'Reprise sans rechargement à codec identique');
}

{
    const mixed = '#EXTM3U\n#EXTINF:2.0,\nclip.m4s\n#EXTINF:2.0,Direct\n#EXT-X-BYTERANGE:256@0\nshared.m4s\n' +
        '#EXTINF:2.0,stitched-ad\n#EXT-X-BYTERANGE:256\nshared.m4s\n#EXTINF:2.0,Advertisement\nad.m4s\n';
    const runtime = createRuntime(url => {
        if (url === masterUrl) return new Response(nativeMaster);
        if (url === nativeUrl) return new Response(mixed);
        if (url === gql) return new Response(null, { status: 503 });
        return new Response(url.startsWith('data:video/mp4') ? 'placeholder' : 'stream');
    });
    await runtime.worker.fetch(masterUrl);
    await runtime.worker.fetch(nativeUrl);
    const segment = (name, range) => text(runtime.worker.fetch(new runtime.page.URL(name, nativeUrl),
        range ? { headers: { Range: range } } : undefined));
    assert.equal(await segment('clip.m4s'), 'stream', 'Un titre vide ne signale pas une publicité');
    assert.equal(await segment('shared.m4s', 'bytes=0-255'), 'stream', 'Un titre inconnu est préservé');
    assert.equal(await segment('shared.m4s', 'bytes=256-511'), 'placeholder', 'La plage publicitaire implicite reste filtrée');
    assert.equal(await segment('ad.m4s'), 'placeholder');
    runtime.advance(120000);
    assert.equal(await segment('ad.m4s'), 'stream', 'Le filtrage expire si une URL est réutilisée');
}

{
    const attempted = [];
    let completeSlowToken;
    const runtime = createRuntime((url, options) => {
        if (url === gql) {
            const type = playerType(options);
            attempted.push(type);
            return type === 'embed' ? new Promise(resolve => { completeSlowToken = resolve; }) : token(type);
        }
        if (url === masterUrl) return new Response(nativeMaster);
        if (url.startsWith(masterUrl + '?sig=')) return new Response(backupMaster);
        if (url === nativeUrl) return new Response(ad);
        if (url === backupUrl) return new Response(alternate);
        return new Response(url.startsWith('data:video/mp4') ? 'placeholder' : 'stream');
    });
    await runtime.worker.fetch(masterUrl);
    const slow = text(runtime.worker.fetch(nativeUrl));
    await until(() => completeSlowToken);
    runtime.advance(1500);
    const filtered = await slow;
    assert.match(filtered, /#EXT-X-MEDIA-SEQUENCE:42/);
    assert.match(filtered, /#EXTINF:2\.0,live/);
    assert.doesNotMatch(filtered, /TWITCH-PREFETCH|ads\.example/);
    const adSegmentUrl = 'https://video.example/native/ad.m4s';
    const adSegment = new Request(adSegmentUrl, { headers: { Range: 'bytes=0-255' } });
    assert.equal(await text(runtime.worker.fetch(adSegment)), 'placeholder');
    assert.equal(await text(runtime.worker.fetch(adSegmentUrl, { headers: { Range: 'bytes=256-511' } })), 'stream');
    assert.equal(await text(runtime.worker.fetch('https://video.example/native/clip.m4s')), 'stream');

    await runtime.worker.fetch(nativeUrl);
    assert.deepEqual(attempted, ['embed'], 'Évite une nouvelle recherche durant le délai de reprise');
    runtime.advance(600);
    assert.match(await text(runtime.worker.fetch(nativeUrl)), /backup\/clip\.m4s/);
    assert.deepEqual(attempted, ['embed', 'popout'], 'Une source lente ne bloque pas la suivante');
    completeSlowToken(token('embed'));
}

{
    let primary = ad;
    let slowSignal;
    const runtime = createRuntime((url, options) => {
        if (url === gql) return token(playerType(options));
        if (url === masterUrl) return new Response(nativeMaster);
        if (url.startsWith(masterUrl + '?sig=')) return new Response(backupMaster);
        if (url === nativeUrl) return new Response(primary);
        return new Promise((_, reject) => {
            slowSignal = options.signal;
            slowSignal.addEventListener('abort', () => reject(slowSignal.reason), { once: true });
        });
    });
    await runtime.worker.fetch(masterUrl);
    const pending = text(runtime.worker.fetch(nativeUrl));
    await until(() => slowSignal);
    primary = live;
    assert.equal(await text(runtime.worker.fetch(nativeUrl)), live);
    assert.equal(slowSignal.aborted, true, 'La fin de la coupure annule le flux de secours en cours');
    assert.doesNotMatch(await pending, /TWITCH-PREFETCH/);
    assert.ok(!runtime.toPage.some(event => event.hasAds), 'Une réponse obsolète ne réactive pas la coupure');
}

{
    let primary = ad;
    const masterWithHevc = nativeMaster + hevc + hevcUrl + '\n';
    const runtime = createRuntime((url, options) => {
        if (url === gql) return token(playerType(options));
        if (url === masterUrl) return new Response(masterWithHevc);
        if (url.startsWith(masterUrl + '?sig=')) return new Response('#EXTM3U\n' + avc + 'backup/index.m3u8\n');
        if (url === nativeUrl || url === hevcUrl) return new Response(primary);
        if (url === backupUrl) return new Response(alternate);
        assert.fail('Flux inattendu : ' + url);
    }, { withPlayer: true });
    assert.equal(await text(runtime.worker.fetch(masterUrl)), masterWithHevc);
    await Promise.all([runtime.worker.fetch(hevcUrl), runtime.worker.fetch(hevcUrl)]);
    assert.deepEqual(runtime.playerActions, ['reload', 'play'], 'Une seule bascule de codec');
    assert.doesNotMatch(await text(runtime.worker.fetch(masterUrl)), /hvc1/);
    assert.match(await text(runtime.worker.fetch(nativeUrl)), /backup\/clip\.m4s/);
    primary = live;
    await runtime.worker.fetch(nativeUrl);
    assert.deepEqual(runtime.playerActions, ['reload', 'play', 'reload', 'play']);
    assert.equal(await text(runtime.worker.fetch(masterUrl)), masterWithHevc, 'Restaure le codec d’origine');
}

{
    let primary = ad;
    const runtime = createRuntime(url => {
        if (url === masterUrl) return new Response(nativeMaster);
        if (url === nativeUrl) return new Response(primary);
        return new Response(null, { status: 503 });
    }, { withPlayer: true });
    await runtime.worker.fetch(masterUrl);
    await runtime.worker.fetch(nativeUrl);
    for (let sample = 0; sample < 5; sample++) runtime.advance(600);
    assert.deepEqual(runtime.playerActions, [], 'Le lecteur ne redémarre pas pendant le filtrage des segments');

    runtime.player.core.state.path = masterUrl.replace('fixture', 'autre');
    runtime.video.currentTime++;
    runtime.advance(600);
    primary = ad.replace('ID="stitched-ad-1"', 'ID="stitched-ad-1",X-TV-TWITCH-AD-POSITION="midroll"');
    await runtime.worker.fetch(nativeUrl);
    assert.equal(runtime.toPage.at(-1).isMidroll, true, 'L’ancienne chaîne a envoyé un nouvel état');
    runtime.player.status = 'Buffering';
    for (let sample = 0; sample < 4; sample++) runtime.advance(600);
    assert.deepEqual(runtime.playerActions, ['pause', 'play'], 'La coupure de l’ancienne chaîne ne bloque pas la reprise');
}

{
    const runtime = createRuntime(() => new Response(null), { withPlayer: true });
    for (let sample = 0; sample < 5; sample++) {
        runtime.video.currentTime += 0.3;
        runtime.advance(600);
    }
    assert.deepEqual(runtime.playerActions, [], 'Une lecture qui avance reste fluide même avec une petite réserve');
    runtime.player.status = 'Buffering';
    for (let sample = 0; sample < 4; sample++) runtime.advance(600);
    assert.deepEqual(runtime.playerActions, ['pause', 'play'], 'Le lecteur ne redémarre qu’après un gel persistant');
    for (let sample = 0; sample < 40; sample++) runtime.advance(600);
    assert.deepEqual(runtime.playerActions, ['pause', 'play', 'reload', 'play'], 'Un gel durable déclenche un seul rechargement');
    runtime.video.paused = true;
    for (let sample = 0; sample < 20; sample++) runtime.advance(600);
    assert.deepEqual(runtime.playerActions, ['pause', 'play', 'reload', 'play'], 'La pause manuelle est respectée');
}

console.log('OK: requêtes Twitch, flux de secours, délais, codecs et reprise du lecteur simulés.');
