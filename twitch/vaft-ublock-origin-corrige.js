twitch-videoad.js text/javascript

/*
 * MIT License
 * 
 * Copyright (c) 2020-present TwitchAdSolutions Contributors
 * 
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * 
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * 
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 * 
 * Source: https://github.com/pixeltris/TwitchAdSolutions
 * Revision: f8f86706daf90daa534b26bce5b2f01238667d5f
 * Modifications: bounded HLS fallback and playback recovery, 2026-12-01
 */
(function() {
    'use strict';
    if (!/(^|\.)twitch\.tv$/.test(document.location.hostname)) return;
    const ourTwitchAdSolutionsVersion = 26;// Used to prevent conflicts with outdated versions of the scripts
    if (typeof window.twitchAdSolutionsVersion !== 'undefined' && window.twitchAdSolutionsVersion >= ourTwitchAdSolutionsVersion) {
        console.log("skipping vaft as there's another script active. ourVersion:" + ourTwitchAdSolutionsVersion + " activeVersion:" + window.twitchAdSolutionsVersion);
        return;
    }
    window.twitchAdSolutionsVersion = ourTwitchAdSolutionsVersion;
    function declareOptions(scope) {
        scope.ClientID = 'kimne78kx3ncx6brgo4mv6wki5h1ko';
        scope.BackupPlayerTypes = ['embed', 'popout', 'autoplay'];
        scope.BackupLookupTimeout = 1500;
        scope.BackupRetryDelay = 600;
        scope.BackupMasterMaxAge = 45000;
        scope.ForceAccessTokenPlayerType = 'popout';
        scope.StreamInfos = new Map();
        scope.StreamInfosByUrl = new Map();
        scope.GQLDeviceID = null;
        scope.ClientVersion = null;
        scope.ClientSession = null;
        scope.ClientIntegrityHeader = null;
        scope.AuthorizationHeader = undefined;
        scope.SimulatedAdsDepth = 0;
        scope.PlayerBufferingFix = true;// Recover playback when the live stream stops progressing
        scope.PlayerBufferingDelay = 600;// How often should we check the player state (in milliseconds)
        scope.PlayerBufferingSameStateCount = 3;// How many times of seeing the same player state until we trigger pause/play (it will only trigger it one time until the player state changes again)
        scope.PlayerBufferingDangerZone = 1;// The buffering time left (in seconds) when we should ignore the players playback position in the player state check
        scope.PlayerBufferingDoPlayerReload = false;// If true this will do a player reload instead of pause/play (player reloading is better at fixing the playback issues but it takes slightly longer)
        scope.PlayerBufferingMinRepeatDelay = 8000;// Give a recovery attempt time to take effect
        scope.AdSegmentCache = new Map();
        scope.AllSegmentsAreAdSegments = false;
    }
    let isActivelyStrippingAds = false;
    let localStorageHookFailed = false;
    const pageFetch = window.fetch;
    const twitchWorkers = [];
    const workerStringConflicts = [
        'twitch',
        'isVariantA'// TwitchNoSub
    ];
    const workerStringAllow = [];
    const workerStringReinsert = [
        'isVariantA',// TwitchNoSub (prior to (0.9))
        'besuper/',// TwitchNoSub (0.9)
        '${patch_url}'// TwitchNoSub (0.9.1)
    ];
    function getCleanWorker(worker) {
        let root = null;
        let parent = null;
        let proto = worker;
        while (proto) {
            const workerString = proto.toString();
            if (workerStringConflicts.some((x) => workerString.includes(x)) && !workerStringAllow.some((x) => workerString.includes(x))) {
                if (parent !== null) {
                    Object.setPrototypeOf(parent, Object.getPrototypeOf(proto));
                }
            } else {
                if (root === null) {
                    root = proto;
                }
                parent = proto;
            }
            proto = Object.getPrototypeOf(proto);
        }
        return root;
    }
    function getWorkersForReinsert(worker) {
        const result = [];
        let proto = worker;
        while (proto) {
            const workerString = proto.toString();
            if (workerStringReinsert.some((x) => workerString.includes(x))) {
                result.push(proto);
            } else {
            }
            proto = Object.getPrototypeOf(proto);
        }
        return result;
    }
    function reinsertWorkers(worker, reinsert) {
        let parent = worker;
        for (let i = 0; i < reinsert.length; i++) {
            Object.setPrototypeOf(reinsert[i], parent);
            parent = reinsert[i];
        }
        return parent;
    }
    function isValidWorker(worker) {
        const workerString = worker.toString();
        return !workerStringConflicts.some((x) => workerString.includes(x))
            || workerStringAllow.some((x) => workerString.includes(x))
            || workerStringReinsert.some((x) => workerString.includes(x));
    }
    function hookWindowWorker() {
        const reinsert = getWorkersForReinsert(window.Worker);
        const newWorker = class Worker extends getCleanWorker(window.Worker) {
            constructor(twitchBlobUrl, options) {
                let isTwitchWorker = false;
                try {
                    isTwitchWorker = options?.type !== 'module' && new URL(twitchBlobUrl).origin.endsWith('.twitch.tv');
                } catch {}
                if (!isTwitchWorker) {
                    super(twitchBlobUrl, options);
                    return;
                }
                const newBlobStr = `
                    const pendingFetchRequests = new Map();
                    ${resolvePlaylistUrl.toString()}
                    ${getMediaPlaylistKey.toString()}
                    ${parseMasterVariants.toString()}
                    ${getVideoCodec.toString()}
                    ${processMasterPlaylist.toString()}
                    ${resetAdBreak.toString()}
                    ${hasAdTags.toString()}
                    ${stripAdSegments.toString()}
                    ${rebasePlaylist.toString()}
                    ${getStreamUrlForResolution.toString()}
                    ${getBackupMaster.toString()}
                    ${findBackupPlaylist.toString()}
                    ${getBackupPlaylist.toString()}
                    ${postAdStatus.toString()}
                    ${processM3U8.toString()}
                    ${hookWorkerFetch.toString()}
                    ${declareOptions.toString()}
                    ${getAccessToken.toString()}
                    ${gqlRequest.toString()}
                    ${parseAttributes.toString()}
                    ${getWasmWorkerJs.toString()}
                    const workerString = getWasmWorkerJs(${JSON.stringify(String(twitchBlobUrl))});
                    declareOptions(self);
                    GQLDeviceID = ${JSON.stringify(GQLDeviceID)};
                    AuthorizationHeader = ${AuthorizationHeader == null ? 'undefined' : JSON.stringify(AuthorizationHeader)};
                    ClientIntegrityHeader = ${JSON.stringify(ClientIntegrityHeader)};
                    ClientVersion = ${JSON.stringify(ClientVersion)};
                    ClientSession = ${JSON.stringify(ClientSession)};
                    self.addEventListener('message', function(e) {
                        if (!e.data?.key) return;
                        if (e.data.key == 'UpdateClientVersion') {
                            ClientVersion = e.data.value;
                        } else if (e.data.key == 'UpdateClientSession') {
                            ClientSession = e.data.value;
                        } else if (e.data.key == 'UpdateDeviceId') {
                            GQLDeviceID = e.data.value;
                        } else if (e.data.key == 'UpdateClientIntegrityHeader') {
                            ClientIntegrityHeader = e.data.value;
                        } else if (e.data.key == 'UpdateAuthorizationHeader') {
                            AuthorizationHeader = e.data.value;
                        } else if (e.data.key == 'FetchResponse') {
                            const responseData = e.data.value;
                            const request = pendingFetchRequests.get(responseData.id);
                            if (!request) return;
                            try {
                                if (responseData.error) throw new Error(responseData.error);
                                request.resolve(new Response(responseData.body || null, {
                                    status: responseData.status,
                                    statusText: responseData.statusText,
                                    headers: responseData.headers
                                }));
                            } catch (error) {
                                request.reject(error);
                            }
                        } else if (e.data.key == 'SimulateAds') {
                            SimulatedAdsDepth = e.data.value;
                            console.log('SimulatedAdsDepth: ' + SimulatedAdsDepth);
                        } else if (e.data.key == 'AllSegmentsAreAdSegments') {
                            AllSegmentsAreAdSegments = !AllSegmentsAreAdSegments;
                            console.log('AllSegmentsAreAdSegments: ' + AllSegmentsAreAdSegments);
                        }
                    });
                    hookWorkerFetch();
                    eval(workerString);
                `;
                const workerBlobUrl = URL.createObjectURL(new Blob([newBlobStr], { type: 'text/javascript' }));
                super(workerBlobUrl, options);
                setTimeout(() => URL.revokeObjectURL(workerBlobUrl), 30000);
                twitchWorkers.push(this);
                const originalTerminate = this.terminate;
                this.terminate = (...args) => {
                    const index = twitchWorkers.indexOf(this);
                    if (index >= 0) twitchWorkers.splice(index, 1);
                    return originalTerminate.apply(this, args);
                };
                this.addEventListener('message', (e) => {
                    if (e.data?.key === 'UpdateAdBlockBanner') {
                        updateAdblockBanner(e.data);
                    } else if (e.data?.key === 'ReloadPlayer') {
                        doTwitchPlayerTask(false, true, e.data.channelName);
                    }
                });
                this.addEventListener('message', async event => {
                    if (event.data?.key === 'FetchRequest') {
                        const fetchRequest = event.data.value;
                        const responseData = await handleWorkerFetchRequest(fetchRequest);
                        this.postMessage({
                            key: 'FetchResponse',
                            value: responseData
                        });
                    }
                });
            }
        };
        let workerInstance = reinsertWorkers(newWorker, reinsert);
        Object.defineProperty(window, 'Worker', {
            get: function() {
                return workerInstance;
            },
            set: function(value) {
                if (isValidWorker(value)) {
                    workerInstance = value;
                } else {
                    console.log('Attempt to set twitch worker denied');
                }
            }
        });
    }
    function getWasmWorkerJs(twitchBlobUrl) {
        const req = new XMLHttpRequest();
        req.open('GET', twitchBlobUrl, false);
        req.overrideMimeType("text/javascript");
        req.send();
        return req.responseText;
    }
    function hookWorkerFetch() {
        const realFetch = self.fetch.bind(self);
        self.fetch = async function(input, options) {
            const inputUrl = typeof input === 'string' ? input.trimEnd() :
                input instanceof Request ? input.url : input instanceof URL ? input.href : '';
            const method = options?.method ?? (input instanceof Request ? input.method : 'GET');
            if (method.toUpperCase() !== 'GET' || !inputUrl) return realFetch(input, options);

            const adSegment = AdSegmentCache.get(inputUrl);
            let adSegmentExpiry = adSegment?.get('');
            if (adSegment && !adSegmentExpiry) {
                const headers = options?.headers ?? (input instanceof Request ? input.headers : undefined);
                const range = new Headers(headers).get('Range')?.toLowerCase();
                adSegmentExpiry = adSegment.get(range);
            }
            if (adSegmentExpiry > Date.now()) {
                return realFetch('data:video/mp4;base64,AAAAKGZ0eXBtcDQyAAAAAWlzb21tcDQyZGFzaGF2YzFpc282aGxzZgAABEltb292AAAAbG12aGQAAAAAAAAAAAAAAAAAAYagAAAAAAABAAABAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAABqHRyYWsAAABcdGtoZAAAAAMAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAURtZGlhAAAAIG1kaGQAAAAAAAAAAAAAAAAAALuAAAAAAFXEAAAAAAAtaGRscgAAAAAAAAAAc291bgAAAAAAAAAAAAAAAFNvdW5kSGFuZGxlcgAAAADvbWluZgAAABBzbWhkAAAAAAAAAAAAAAAkZGluZgAAABxkcmVmAAAAAAAAAAEAAAAMdXJsIAAAAAEAAACzc3RibAAAAGdzdHNkAAAAAAAAAAEAAABXbXA0YQAAAAAAAAABAAAAAAAAAAAAAgAQAAAAALuAAAAAAAAzZXNkcwAAAAADgICAIgABAASAgIAUQBUAAAAAAAAAAAAAAAWAgIACEZAGgICAAQIAAAAQc3R0cwAAAAAAAAAAAAAAEHN0c2MAAAAAAAAAAAAAABRzdHN6AAAAAAAAAAAAAAAAAAAAEHN0Y28AAAAAAAAAAAAAAeV0cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAoAAAAFoAAAAAAGBbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAA9CQAAAAABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAABLG1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAOxzdGJsAAAAoHN0c2QAAAAAAAAAAQAAAJBhdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAoABaABIAAAASAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGP//AAAAOmF2Y0MBTUAe/+EAI2dNQB6WUoFAX/LgLUBAQFAAAD6AAA6mDgAAHoQAA9CW7y4KAQAEaOuPIAAAABBzdHRzAAAAAAAAAAAAAAAQc3RzYwAAAAAAAAAAAAAAFHN0c3oAAAAAAAAAAAAAAAAAAAAQc3RjbwAAAAAAAAAAAAAASG12ZXgAAAAgdHJleAAAAAAAAAABAAAAAQAAAC4AAAAAAoAAAAAAACB0cmV4AAAAAAAAAAIAAAABAACCNQAAAAACQAAA', { signal: options?.signal ?? input.signal });
            }
            if (!/\.m3u8(?:[?#]|$)/i.test(inputUrl)) return realFetch(input, options);

            const url = new URL(inputUrl, self.location.href);
            const master = url.hostname === 'usher.ttvnw.net' &&
                url.pathname.match(/^\/api\/(?:v2\/)?channel\/hls\/([\w-]+)\.m3u8$/);
            const variant = StreamInfosByUrl.get(getMediaPlaylistKey(url));
            if ((!master || url.searchParams.get('player_type') === 'picture-by-picture') && !variant) {
                return realFetch(input, options);
            }

            if (master && ForceAccessTokenPlayerType && url.searchParams.has('parent_domains')) {
                url.searchParams.delete('parent_domains');
                input = input instanceof Request ? new Request(url, input) : url;
            }
            const response = await realFetch(input, options);
            if (response.status !== 200) return response;

            try {
                const playlist = await response.clone().text();
                if (!playlist.startsWith('#EXTM3U')) return response;
                const baseUrl = response.url || url.href;
                const modified = master
                    ? processMasterPlaylist(playlist, baseUrl, url.href, master[1])
                    : await processM3U8(playlist, baseUrl, variant, realFetch);
                if (modified !== playlist) {
                    void response.body?.cancel().catch(() => {});
                    return new Response(modified, {
                        status: response.status,
                        statusText: response.statusText,
                        headers: { 'Content-Type': response.headers.get('Content-Type') || 'application/vnd.apple.mpegurl' }
                    });
                }
            } catch (error) {
                if (error?.name === 'AbortError') throw error;
                // Keep the original Twitch response if the playlist format changes.
            }
            return response;
        };
    }

    function resolvePlaylistUrl(value, baseUrl) {
        try {
            const url = new URL(value, baseUrl);
            if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
        } catch {}
        return null;
    }

    function getMediaPlaylistKey(url) {
        const params = new URLSearchParams(url.search);
        for (const key of ['_HLS_msn', '_HLS_part', '_HLS_skip']) params.delete(key);
        return url.origin + url.pathname + '?' + params;
    }

    function parseMasterVariants(lines, baseUrl) {
        const variants = [];
        for (let i = 0; i < lines.length - 1; i++) {
            if (!lines[i].startsWith('#EXT-X-STREAM-INF:')) continue;
            const uri = lines[i + 1].trim();
            if (!uri || uri.startsWith('#')) continue;
            const url = resolvePlaylistUrl(uri, baseUrl);
            if (!url || !/\.m3u8(?:[?#]|$)/i.test(url)) continue;

            const attrs = parseAttributes(lines[i].slice('#EXT-X-STREAM-INF:'.length));
            variants.push({
                Url: url,
                Resolution: attrs.RESOLUTION,
                FrameRate: attrs['FRAME-RATE'],
                Codec: getVideoCodec(attrs.CODECS),
                Line: i
            });
        }
        return variants;
    }

    function getVideoCodec(codecs) {
        const codec = typeof codecs === 'string' ? (codecs.match(/(?:^|,)\s*(avc[13]|av01|hvc1|hev1|vp09)/)?.[1] ?? null) : null;
        return codec === 'hvc1' || codec === 'hev1' ? 'hevc' : codec === 'avc3' ? 'avc1' : codec;
    }

    function processMasterPlaylist(playlist, baseUrl, masterUrl, channelName) {
        const lines = playlist.split(/\r?\n/);
        const variants = parseMasterVariants(lines, baseUrl);
        if (!variants.length) return playlist;

        const stream = StreamInfos.get(channelName) ?? {
            ChannelName: channelName.toLowerCase(),
            Variants: new Set(),
            BackupMasters: new Map(),
            PreferredBackupIndex: 0,
            AdBreak: null,
            UsingCompatibleMaster: false,
            BannerState: 0
        };
        StreamInfos.delete(channelName);
        StreamInfos.set(channelName, stream);
        if (StreamInfos.size > 8) {
            const [oldChannel, oldStream] = StreamInfos.entries().next().value;
            resetAdBreak(oldStream);
            for (const url of oldStream.Variants) StreamInfosByUrl.delete(url);
            StreamInfos.delete(oldChannel);
        }

        for (const url of stream.Variants) StreamInfosByUrl.delete(url);
        stream.Variants.clear();
        stream.MasterUrl = masterUrl;
        stream.CanSwitchCodec = variants.some(variant => variant.Codec === 'hevc') &&
            variants.some(variant => variant.Codec === 'avc1' || variant.Codec === 'av01');

        const removedLines = new Set();
        for (const variant of variants) {
            if (stream.UsingCompatibleMaster && stream.CanSwitchCodec && variant.Codec === 'hevc') {
                removedLines.add(variant.Line);
                removedLines.add(variant.Line + 1);
            } else {
                const key = getMediaPlaylistKey(new URL(variant.Url));
                stream.Variants.add(key);
                StreamInfosByUrl.set(key, { ...variant, Stream: stream });
            }
        }
        if (!removedLines.size) return playlist;
        return rebasePlaylist(lines.filter((_, index) => !removedLines.has(index)).join('\n'), baseUrl);
    }

    function resetAdBreak(stream) {
        if (!stream.AdBreak) return;
        for (const lookup of stream.AdBreak.values()) lookup.controller?.abort();
        stream.AdBreak = null;
    }

    function hasAdTags(playlist) {
        return /^#(?:EXT-X-(?:DATERANGE:.*(?:\bstitched\b|X-TV-TWITCH-AD-)|TWITCH-AD-)|EXTINF:.*?,\s*stitched\b)/im.test(playlist);
    }

    function stripAdSegments(playlist, baseUrl) {
        const now = Date.now();
        for (const [url, ranges] of AdSegmentCache) {
            for (const [range, expiry] of ranges) {
                if (expiry <= now) ranges.delete(range);
            }
            if (!ranges.size) AdSegmentCache.delete(url);
        }

        const lines = playlist.split(/\r?\n/);
        let previousRange = null;
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            if (!line.startsWith('#EXTINF:')) continue;
            const range = lines[i + 1]?.match(/^#EXT-X-BYTERANGE:(\d+)(?:@(\d+))?$/);
            const uri = lines[i + (range ? 2 : 1)]?.trim();
            const url = uri && !uri.startsWith('#') ? resolvePlaylistUrl(uri, baseUrl) : null;
            let rangeHeader = '';
            if (range) {
                const implicitOffset = previousRange?.url === url ? previousRange.end + 1 : NaN;
                const start = range[2] === undefined ? implicitOffset : Number(range[2]);
                const end = start + Number(range[1]) - 1;
                previousRange = { url, end };
                if (!Number.isSafeInteger(end) || end < start) continue;
                rangeHeader = 'bytes=' + start + '-' + end;
            } else {
                previousRange = null;
            }
            if (!url || (!AllSegmentsAreAdSegments && /,\s*live\s*$/i.test(line))) continue;
            const ranges = AdSegmentCache.get(url) ?? new Map();
            ranges.set(rangeHeader, now + 120000);
            AdSegmentCache.set(url, ranges);
        }
        return lines.filter(line => !/^#EXT-X-(?:TWITCH-PREFETCH|PART|PRELOAD-HINT):/.test(line))
            .join('\n')
            .replace(/(X-TV-TWITCH-AD-(?:CLICK-TRACKING-)?URL=")[^"]*"/g, '$1https://twitch.tv"');
    }

    function rebasePlaylist(playlist, baseUrl) {
        return playlist.split(/\r?\n/).map(line => {
            const trimmed = line.trim();
            if (!trimmed) return line;
            if (!trimmed.startsWith('#')) return resolvePlaylistUrl(trimmed, baseUrl) || line;
            const prefetch = '#EXT-X-TWITCH-PREFETCH:';
            if (trimmed.startsWith(prefetch)) {
                const url = resolvePlaylistUrl(trimmed.slice(prefetch.length), baseUrl);
                return url ? prefetch + url : line;
            }
            return line.replace(/([:,]URI=")([^"]+)(")/g, (original, prefix, uri, suffix) => {
                const url = resolvePlaylistUrl(uri, baseUrl);
                return url ? prefix + url + suffix : original;
            });
        }).join('\n');
    }

    function getStreamUrlForResolution(variants, target) {
        const [targetWidth, targetHeight] = String(target.Resolution).split('x').map(Number);
        let bestUrl = null;
        let bestDistance = Infinity;
        let bestFrameRate = Infinity;

        for (const variant of variants) {
            if (variant.Codec !== target.Codec || Boolean(variant.Resolution) !== Boolean(target.Resolution)) continue;
            const [width, height] = String(variant.Resolution).split('x').map(Number);
            const distance = target.Resolution ? Math.abs(width - targetWidth) + Math.abs(height - targetHeight) : 0;
            const frameRate = Math.abs((variant.FrameRate ?? 0) - (target.FrameRate ?? 0));
            if (distance < bestDistance || (distance === bestDistance && frameRate < bestFrameRate)) {
                bestUrl = variant.Url;
                bestDistance = distance;
                bestFrameRate = frameRate;
            }
        }
        return bestUrl;
    }

    async function getBackupMaster(stream, playerType, realFetch, signal) {
        const cached = stream.BackupMasters.get(playerType);
        if (cached?.ExpiresAt > Date.now()) return cached;

        const url = new URL(stream.MasterUrl);
        const response = await getAccessToken(stream.ChannelName, playerType, signal);
        if (!response.ok) return null;
        const token = (await response.json()).data?.streamPlaybackAccessToken;
        if (!token?.signature || !token?.value) return null;

        url.searchParams.set('sig', token.signature);
        url.searchParams.set('token', token.value);
        const master = await realFetch(url.href, { signal });
        if (!master.ok) return null;
        const playlist = await master.text();
        if (!playlist.startsWith('#EXTM3U')) return null;
        const variants = parseMasterVariants(playlist.split(/\r?\n/), master.url || url.href);
        if (!variants.length) return null;

        const info = { Variants: variants, ExpiresAt: Date.now() + BackupMasterMaxAge };
        stream.BackupMasters.set(playerType, info);
        return info;
    }

    async function findBackupPlaylist(stream, variant, lookup, realFetch, signal) {
        for (let attempt = 0; attempt < BackupPlayerTypes.length && !signal.aborted; attempt++) {
            const index = lookup.nextIndex;
            lookup.nextIndex = (index + 1) % BackupPlayerTypes.length;
            if (index < SimulatedAdsDepth - 1) continue;

            const type = BackupPlayerTypes[index];
            try {
                const master = await getBackupMaster(stream, type, realFetch, signal);
                if (!master) continue;
                const url = getStreamUrlForResolution(master.Variants, variant);
                if (!url) continue;

                const response = await realFetch(url, { signal });
                if (!response.ok) {
                    if ((response.status === 403 || response.status === 404) && stream.BackupMasters.get(type) === master) {
                        stream.BackupMasters.delete(type);
                    }
                    continue;
                }
                const playlist = await response.text();
                if (signal.aborted || !playlist.startsWith('#EXTM3U') ||
                    !/^#EXTINF:[^\r\n]*\r?\n(?:#EXT-X-BYTERANGE:[^\r\n]*\r?\n)?[ \t]*[^#\s]/m.test(playlist) ||
                    hasAdTags(playlist)) continue;

                stream.PreferredBackupIndex = lookup.nextIndex = index;
                return rebasePlaylist(playlist, response.url || url);
            } catch {
                // Try another source with whatever time remains in this refresh.
            }
        }
        return null;
    }

    function getBackupPlaylist(stream, variant, realFetch) {
        const key = [variant.Codec, variant.Resolution, variant.FrameRate].join('/');
        let lookup = stream.AdBreak.get(key);
        if (!lookup) {
            lookup = { nextIndex: stream.PreferredBackupIndex, retryAt: 0 };
            stream.AdBreak.set(key, lookup);
        }
        if (lookup.pending) return lookup.pending;
        if (Date.now() < lookup.retryAt) return null;

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), BackupLookupTimeout);
        lookup.controller = controller;
        lookup.pending = findBackupPlaylist(stream, variant, lookup, realFetch, controller.signal).then(playlist => {
            if (!playlist) lookup.retryAt = Date.now() + BackupRetryDelay;
            return playlist;
        }).finally(() => {
            clearTimeout(timer);
            lookup.controller = null;
            lookup.pending = null;
        });
        return lookup.pending;
    }

    function postAdStatus(stream, hasAds, isMidroll = false, isStrippingAdSegments = false) {
        const state = Number(hasAds) + Number(isMidroll) * 2 + Number(isStrippingAdSegments) * 4;
        if (state === stream.BannerState) return;
        stream.BannerState = state;
        postMessage({ key: 'UpdateAdBlockBanner', hasAds, isMidroll, isStrippingAdSegments });
    }

    async function processM3U8(playlist, baseUrl, variant, realFetch) {
        const stream = variant.Stream;
        if (!hasAdTags(playlist) && SimulatedAdsDepth === 0) {
            if (stream.AdBreak) {
                resetAdBreak(stream);
                if (stream.UsingCompatibleMaster) {
                    stream.UsingCompatibleMaster = false;
                    postMessage({ key: 'ReloadPlayer', channelName: stream.ChannelName });
                }
                postAdStatus(stream, false);
            }
            return playlist;
        }

        const adBreak = stream.AdBreak ?? (stream.AdBreak = new Map());
        const backup = await getBackupPlaylist(stream, variant, realFetch);
        if (stream.AdBreak === adBreak) {
            if (!backup && variant.Codec === 'hevc' && stream.CanSwitchCodec && !stream.UsingCompatibleMaster) {
                stream.UsingCompatibleMaster = true;
                postMessage({ key: 'ReloadPlayer', channelName: stream.ChannelName });
            }
            postAdStatus(stream, true, /"midroll"/i.test(playlist), !backup);
            if (backup) return backup;
        }
        return rebasePlaylist(stripAdSegments(playlist, baseUrl), baseUrl);
    }
    function parseAttributes(str) {
        return Object.fromEntries(
            str.split(/(?:^|,)((?:[^=]*)=(?:"[^"]*"|[^,]*))/)
            .filter(Boolean)
            .map(x => {
                const idx = x.indexOf('=');
                const key = x.substring(0, idx);
                const value = x.substring(idx + 1);
                const num = Number(value);
                return [key, Number.isNaN(num) ? value.startsWith('"') ? JSON.parse(value) : value : num];
            }));
    }
    function getAccessToken(channelName, playerType, signal) {
        const body = {
            operationName: 'PlaybackAccessToken',
            variables: {
                isLive: true,
                login: channelName,
                isVod: false,
                vodID: "",
                playerType: playerType,
                platform: playerType == 'autoplay' ? 'android' : 'web'
            },
            extensions: {
                persistedQuery: {
                    version:1,
                    sha256Hash:"ed230aa1e33e07eebb8928504583da78a5173989fadfb1ac94be06a04f3cdbe9"
                }
            }
        };
        return gqlRequest(body, signal);
    }
    function gqlRequest(body, signal) {
        signal.throwIfAborted();
        if (!GQLDeviceID) {
            GQLDeviceID = '';
            const dcharacters = 'abcdefghijklmnopqrstuvwxyz0123456789';
            const dcharactersLength = dcharacters.length;
            for (let i = 0; i < 32; i++) {
                GQLDeviceID += dcharacters.charAt(Math.floor(Math.random() * dcharactersLength));
            }
        }
        const headers = {
            'Client-ID': ClientID,
            'X-Device-Id': GQLDeviceID,
            ...(AuthorizationHeader && {'Authorization': AuthorizationHeader}),
            ...(ClientIntegrityHeader && {'Client-Integrity': ClientIntegrityHeader}),
            ...(ClientVersion && {'Client-Version': ClientVersion}),
            ...(ClientSession && {'Client-Session-Id': ClientSession})
        };
        return new Promise((resolve, reject) => {
            const requestId = Math.random().toString(36).substring(2, 15);
            const fetchRequest = {
                id: requestId,
                options: {
                    method: 'POST',
                    body: JSON.stringify(body),
                    headers
                }
            };
            const finish = (callback, value) => {
                pendingFetchRequests.delete(requestId);
                signal.removeEventListener('abort', onAbort);
                callback(value);
            };
            const onAbort = () => finish(reject, signal.reason);
            pendingFetchRequests.set(requestId, {
                resolve: value => finish(resolve, value),
                reject: error => finish(reject, error)
            });
            signal.addEventListener('abort', onAbort, { once: true });
            try {
                postMessage({ key: 'FetchRequest', value: fetchRequest });
            } catch (error) {
                finish(reject, error);
            }
        });
    }
    let playerForMonitoringBuffering = null;
    const playerBufferState = {
        channelName: null,
        hasStreamStarted: false,
        position: null,
        bufferedPosition: null,
        numSame: 0,
        recoveryAttempts: 0,
        lastFixTime: 0,
        isLive: false
    };
    function getPlayerChannel(player) {
        const path = player.core?.state?.path;
        if (!path) return null;
        try {
            return new URL(path, location.href).pathname.match(/\/channel\/hls\/([\w-]+)\.m3u8$/)?.[1]?.toLowerCase() ?? null;
        } catch {
            return null;
        }
    }

    function checkPlayerBuffering(player, video) {
        const state = playerBufferState;
        const channel = getPlayerChannel(player);
        if (channel !== state.channelName) {
            state.channelName = channel;
            state.hasStreamStarted = false;
            state.position = null;
            state.numSame = 0;
            state.recoveryAttempts = 0;
            state.lastFixTime = 0;
        }
        if (player.isPaused() || video?.paused || video?.ended || video?.seeking || isActivelyStrippingAds) {
            state.position = null;
            state.numSame = 0;
            state.recoveryAttempts = 0;
            return;
        }

        const position = video?.currentTime ?? player.core.state?.position;
        const bufferedPosition = player.core.state?.bufferedPosition;
        const status = player.getState();
        if (status === 'Playing' && position > 0 && position !== state.position) state.hasStreamStarted = true;
        if (state.position !== null && position !== state.position) state.recoveryAttempts = 0;
        const buffering = status === 'Buffering' || video?.readyState < 3 || player.getBufferDuration() < PlayerBufferingDangerZone;
        const stopped = Number.isFinite(position) && position === state.position &&
            Number.isFinite(bufferedPosition) && bufferedPosition <= state.bufferedPosition;
        state.numSame = state.hasStreamStarted && buffering && stopped ? state.numSame + 1 : 0;
        state.position = position;
        state.bufferedPosition = bufferedPosition;

        if (state.numSame >= PlayerBufferingSameStateCount && state.recoveryAttempts < 2 &&
            Date.now() - state.lastFixTime >= PlayerBufferingMinRepeatDelay) {
            const reload = PlayerBufferingDoPlayerReload || state.recoveryAttempts === 1;
            if (doTwitchPlayerTask(!reload, reload, channel)) state.recoveryAttempts = reload ? 2 : 1;
        }
    }

    function monitorPlayerBuffering() {
        try {
            if (!playerForMonitoringBuffering && document.querySelector('video')) {
                playerForMonitoringBuffering = getPlayerAndState();
            }
            const player = playerForMonitoringBuffering?.player;
            const video = player?.getHTMLVideoElement();
            if (!player?.core || video?.isConnected === false) playerForMonitoringBuffering = null;

            const isLive = playerForMonitoringBuffering?.state?.props?.content?.type === 'live';
            if (isLive) {
                checkPlayerBuffering(player, video);
            } else {
                if (playerBufferState.isLive) updateAdblockBanner({ hasAds: false });
                playerBufferState.hasStreamStarted = false;
                playerBufferState.position = null;
                playerBufferState.numSame = 0;
                playerBufferState.recoveryAttempts = 0;
            }
            playerBufferState.isLive = isLive;
        } catch (error) {
            console.error('Error monitoring Twitch playback:', error);
            playerForMonitoringBuffering = null;
            playerBufferState.position = null;
            playerBufferState.numSame = 0;
        } finally {
            setTimeout(monitorPlayerBuffering, PlayerBufferingDelay);
        }
    }

    function updateAdblockBanner(data) {
        isActivelyStrippingAds = Boolean(data.isStrippingAdSegments);
        const playerRoot = document.querySelector('.video-player');
        if (!playerRoot) return;
        let overlay = playerRoot.querySelector('.adblock-overlay');
        if (!data.hasAds) {
            if (overlay) overlay.style.display = 'none';
            return;
        }
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.className = 'adblock-overlay';
            overlay.innerHTML = '<div class="player-adblock-notice" style="color: white; background-color: rgba(0, 0, 0, 0.8); position: absolute; top: 0px; left: 0px; padding: 5px;"><p></p></div>';
            playerRoot.appendChild(overlay);
        }
        overlay.querySelector('p').textContent = 'Blocking' + (data.isMidroll ? ' midroll' : '') + ' ads' + (data.isStrippingAdSegments ? ' (stripping)' : '');
        overlay.style.display = 'block';
    }
    function getPlayerAndState() {
        function findReactNode(root, constraint) {
            if (root.stateNode && constraint(root.stateNode)) {
                return root.stateNode;
            }
            let node = root.child;
            while (node) {
                const result = findReactNode(node, constraint);
                if (result) {
                    return result;
                }
                node = node.sibling;
            }
            return null;
        }
        function findReactRootNode() {
            let reactRootNode = null;
            const rootNode = document.querySelector('#root');
            if (rootNode && rootNode._reactRootContainer && rootNode._reactRootContainer._internalRoot && rootNode._reactRootContainer._internalRoot.current) {
                reactRootNode = rootNode._reactRootContainer._internalRoot.current;
            }
            if (reactRootNode == null && rootNode != null) {
                const containerName = Object.keys(rootNode).find(x => x.startsWith('__reactContainer'));
                if (containerName != null) {
                    reactRootNode = rootNode[containerName];
                }
            }
            return reactRootNode;
        }
        const reactRootNode = findReactRootNode();
        if (!reactRootNode) {
            return null;
        }
        let player = findReactNode(reactRootNode, node => node.setPlayerActive && node.props && node.props.mediaPlayerInstance);
        player = player && player.props && player.props.mediaPlayerInstance ? player.props.mediaPlayerInstance : null;
        if (player?.playerInstance) {
            player = player.playerInstance;
        }
        const playerState = findReactNode(reactRootNode, node => node.setSrc && node.setInitialPlaybackSettings);
        return  {
            player: player,
            state: playerState
        };
    }
    function doTwitchPlayerTask(isPausePlay, isReload, channelName) {
        const playerAndState = getPlayerAndState();
        if (!playerAndState) {
            console.log('Could not find react root');
            return;
        }
        const player = playerAndState.player;
        const playerState = playerAndState.state;
        if (!player) {
            console.log('Could not find player');
            return;
        }
        if (!playerState) {
            console.log('Could not find player state');
            return;
        }
        if (player.isPaused() || player.core?.paused) {
            return;
        }
        if (channelName) {
            const activeChannel = getPlayerChannel(player);
            if (playerState.props?.content?.type !== 'live' || (activeChannel && activeChannel !== channelName)) return;
        }
        playerBufferState.lastFixTime = Date.now();
        playerBufferState.numSame = 0;
        if (isPausePlay) {
            player.pause();
            player.play()?.catch(() => {});
            return true;
        }
        if (isReload) {
            const lsKeyQuality = 'video-quality';
            const lsKeyMuted = 'video-muted';
            const lsKeyVolume = 'volume';
            let currentQualityLS = null;
            let currentMutedLS = null;
            let currentVolumeLS = null;
            try {
                currentQualityLS = localStorage.getItem(lsKeyQuality);
                currentMutedLS = localStorage.getItem(lsKeyMuted);
                currentVolumeLS = localStorage.getItem(lsKeyVolume);
                if (localStorageHookFailed && player?.core?.state) {
                    localStorage.setItem(lsKeyMuted, JSON.stringify({default:player.core.state.muted}));
                    localStorage.setItem(lsKeyVolume, player.core.state.volume);
                }
                if (localStorageHookFailed && player?.core?.state?.quality?.group) {
                    localStorage.setItem(lsKeyQuality, JSON.stringify({default:player.core.state.quality.group}));
                }
            } catch {}
            console.log('Reloading Twitch player');
            playerState.setSrc({ isNewMediaPlayerInstance: true, refreshAccessToken: true });
            player.play()?.catch(() => {});
            if (localStorageHookFailed && (currentQualityLS || currentMutedLS || currentVolumeLS)) {
                setTimeout(() => {
                    try {
                        if (currentQualityLS) {
                            localStorage.setItem(lsKeyQuality, currentQualityLS);
                        }
                        if (currentMutedLS) {
                            localStorage.setItem(lsKeyMuted, currentMutedLS);
                        }
                        if (currentVolumeLS) {
                            localStorage.setItem(lsKeyVolume, currentVolumeLS);
                        }
                    } catch {}
                }, 3000);
            }
            return true;
        }
    }
    window.reloadTwitchPlayer = () => {
        doTwitchPlayerTask(false, true);
    };
    function postTwitchWorkerMessage(key, value) {
        twitchWorkers.forEach((worker) => {
            worker.postMessage({key: key, value: value});
        });
    }
    async function handleWorkerFetchRequest(fetchRequest) {
        try {
            const response = await pageFetch.call(window, 'https://gql.twitch.tv/gql', {
                ...fetchRequest.options,
                signal: AbortSignal.timeout(BackupLookupTimeout)
            });
            const responseBody = await response.text();
            const responseObject = {
                id: fetchRequest.id,
                status: response.status,
                statusText: response.statusText,
                headers: Object.fromEntries(response.headers.entries()),
                body: responseBody
            };
            return responseObject;
        } catch (error) {
            return {
                id: fetchRequest.id,
                error: error.message
            };
        }
    }
    function hookFetch() {
        const realFetch = window.fetch;
        window.fetch = function(input, init, ...args) {
            const url = typeof input === 'string' ? input :
                (typeof URL !== 'undefined' && input instanceof URL ? input.href : input?.url);
            let isTwitchGql = false;
            try {
                const parsedUrl = new URL(url, location.href);
                isTwitchGql = parsedUrl.origin === 'https://gql.twitch.tv' && parsedUrl.pathname === '/gql';
            } catch {}
            if (isTwitchGql) {
                let headers;
                try {
                    headers = new Headers(typeof Request !== 'undefined' && input instanceof Request ? input.headers : undefined);
                    if (init?.headers) {
                        new Headers(init.headers).forEach((value, key) => headers.set(key, value));
                    }
                } catch {
                    headers = new Headers();
                }
                const deviceId = headers.get('X-Device-Id') || headers.get('Device-ID');
                if (deviceId && GQLDeviceID !== deviceId) {
                    postTwitchWorkerMessage('UpdateDeviceId', GQLDeviceID = deviceId);
                }
                const updates = [
                    ['Client-Version', 'UpdateClientVersion', 'ClientVersion'],
                    ['Client-Session-Id', 'UpdateClientSession', 'ClientSession'],
                    ['Client-Integrity', 'UpdateClientIntegrityHeader', 'ClientIntegrityHeader'],
                    ['Authorization', 'UpdateAuthorizationHeader', 'AuthorizationHeader']
                ];
                for (const [header, event, property] of updates) {
                    const value = headers.get(header);
                    if (!value) continue;
                    switch (property) {
                        case 'ClientVersion':
                            if (ClientVersion !== value) postTwitchWorkerMessage(event, ClientVersion = value);
                            break;
                        case 'ClientSession':
                            if (ClientSession !== value) postTwitchWorkerMessage(event, ClientSession = value);
                            break;
                        case 'ClientIntegrityHeader':
                            if (ClientIntegrityHeader !== value) postTwitchWorkerMessage(event, ClientIntegrityHeader = value);
                            break;
                        case 'AuthorizationHeader':
                            if (AuthorizationHeader !== value) postTwitchWorkerMessage(event, AuthorizationHeader = value);
                            break;
                    }
                }
                // Request bodies are streams; only rewrite string bodies in init.
                if (typeof init?.body === 'string' && init.body.includes('PlaybackAccessToken')) {
                    try {
                        const body = JSON.parse(init.body);
                        const operations = Array.isArray(body) ? body : [body];
                        let replacedPlayerType = null;
                        for (const operation of operations) {
                            const variables = operation?.variables;
                            if (!/^PlaybackAccessToken(?:_Template)?$/.test(operation?.operationName) || !variables ||
                                variables.isLive === false || variables.isVod || !ForceAccessTokenPlayerType) continue;
                            const previous = variables.playerType;
                            if (typeof previous === 'string' && previous !== ForceAccessTokenPlayerType && previous !== 'picture-by-picture') {
                                variables.playerType = ForceAccessTokenPlayerType;
                                replacedPlayerType = previous;
                            }
                        }
                        if (replacedPlayerType) {
                            init = { ...init, body: JSON.stringify(body) };
                            console.log('VAFT: normalized playback player type');
                        }
                    } catch (error) {
                        console.warn('VAFT: invalid PlaybackAccessToken JSON:', error);
                    }
                }
            }
            return realFetch.call(this, input, init, ...args);
        };
    }
    function onContentLoaded() {
        // This stops Twitch from pausing the player when in another tab and an ad shows.
        // Taken from https://github.com/saucettv/VideoAdBlockForTwitch/blob/cefce9d2b565769c77e3666ac8234c3acfe20d83/chrome/content.js#L30
        try {
            Object.defineProperty(document, 'visibilityState', {
                get() {
                    return 'visible';
                }
            });
        }catch{}
        let hidden = document.__lookupGetter__('hidden');
        let webkitHidden = document.__lookupGetter__('webkitHidden');
        try {
            Object.defineProperty(document, 'hidden', {
                get() {
                    return false;
                }
            });
        }catch{}
        const block = e => {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
        };
        let wasVideoPlaying = true;
        const visibilityChange = e => {
            const isChrome = typeof chrome !== 'undefined';
            const videos = document.getElementsByTagName('video');
            if (videos.length > 0) {
                if ((typeof hidden === "function" && hidden.apply(document) === true) || (typeof webkitHidden === "function" && webkitHidden.apply(document) === true)) {
                    wasVideoPlaying = !videos[0].paused && !videos[0].ended;
                } else {
                    if (isChrome && wasVideoPlaying && !videos[0].ended && videos[0].paused && videos[0].muted) {
                        videos[0].play()?.catch(() => {});
                    }
                }
            }
            block(e);
        };
        document.addEventListener('visibilitychange', visibilityChange, true);
        document.addEventListener('webkitvisibilitychange', visibilityChange, true);
        document.addEventListener('mozvisibilitychange', visibilityChange, true);
        document.addEventListener('hasFocus', block, true);
        try {
            if (/Firefox/.test(navigator.userAgent)) {
                Object.defineProperty(document, 'mozHidden', {
                    get() {
                        return false;
                    }
                });
            } else {
                Object.defineProperty(document, 'webkitHidden', {
                    get() {
                        return false;
                    }
                });
            }
        }catch{}
        // Hooks for preserving volume / resolution
        try {
            const keysToCache = [
                'video-quality',
                'video-muted',
                'volume',
                'lowLatencyModeEnabled',// Low Latency
                'persistenceEnabled',// Mini Player
            ];
            const cachedValues = new Map();
            for (let i = 0; i < keysToCache.length; i++) {
                cachedValues.set(keysToCache[i], localStorage.getItem(keysToCache[i]));
            }
            const realSetItem = localStorage.setItem;
            localStorage.setItem = function(key, value) {
                if (cachedValues.has(key)) {
                    cachedValues.set(key, value);
                }
                realSetItem.apply(this, arguments);
            };
            const realGetItem = localStorage.getItem;
            localStorage.getItem = function(key) {
                if (cachedValues.has(key)) {
                    return cachedValues.get(key);
                }
                return realGetItem.apply(this, arguments);
            };
            if (!localStorage.getItem.toString().includes(Object.keys({cachedValues})[0])) {
                // These hooks are useful to preserve player state on player reload
                // Firefox doesn't allow hooking of localStorage functions but chrome does
                localStorageHookFailed = true;
            }
        } catch (err) {
            console.log('localStorageHooks failed ' + err)
            localStorageHookFailed = true;
        }
    }
    declareOptions(window);
    hookWindowWorker();
    hookFetch();
    if (PlayerBufferingFix) {
        monitorPlayerBuffering();
    }
    if (document.readyState === "complete" || document.readyState === "loaded" || document.readyState === "interactive") {
        onContentLoaded();
    } else {
        window.addEventListener("DOMContentLoaded", function() {
            onContentLoaded();
        });
    }
    window.simulateAds = (depth) => {
        if (depth === undefined || depth < 0) {
            console.log('Ad depth paramter required (0 = no simulated ad, 1+ = use backup player for given depth)');
            return;
        }
        postTwitchWorkerMessage('SimulateAds', depth);
    };
    window.allSegmentsAreAdSegments = () => {
        postTwitchWorkerMessage('AllSegmentsAreAdSegments');
    };
})();
