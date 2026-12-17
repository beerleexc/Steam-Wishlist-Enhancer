// ==UserScript==
// @name        Steam Wishlist Enhancer
// @namespace   https://github.com/beerleexc
// @description 在 Steam 愿望单和购物车页面，直接查看多地区价格、历史最低价、金额合计与促销倒计时的油猴脚本。
// @author      beerlee
// @license     MIT
// @version     2.01
// @include     *://store.steampowered.com/wishlist/*
// @include     *://store.steampowered.com/cart*
// @icon        https://raw.githubusercontent.com/beerleexc/Steam-Wishlist-Enhancer/refs/heads/main/assets/icon.svg
// @supportURL  https://github.com/beerleexc/Steam-Wishlist-Enhancer/issues
// @grant       GM_xmlhttpRequest
// @grant       GM_setValue
// @grant       GM_getValue
// @grant       GM_deleteValue
// @grant       GM_listValues
// @grant       GM_registerMenuCommand
// @connect     api.augmentedsteam.com
// @connect     api.steampowered.com
// @connect     api.xiaoheihe.cn
// @connect     open.er-api.com
// @connect     cdn.jsdelivr.net
// @connect     latest.currency-api.pages.dev
// @connect     store.steampowered.com
// @connect     partner.steamgames.com
// @connect     steamcommunity.com
// @run-at      document-start
// ==/UserScript==
(function () {
    "use strict";
    const shcDocEl = document.documentElement;
    if (shcDocEl) {
        if (shcDocEl.dataset.shcWishlistActive) return;
        shcDocEl.dataset.shcWishlistActive = "1";
        shcDocEl.dataset.shcVersion = "2.0";
    }

    const UI_LANGUAGE = ((document.documentElement && document.documentElement.lang) || navigator.language || "zh-CN").toLowerCase();
    const IS_ZH = UI_LANGUAGE.startsWith("zh");
    const T = {
        zh: {
            switchRegion: "切换查询地区", networkError: "网络错误", requestTimeout: "请求超时",
            winter: "❄️ 冬季特卖", spring: "🌱 春季特卖", summer: "☀️ 夏季特卖", autumn: "🍂 秋季特卖",
            empty: "📊 愿望单为空", ratesMissing: "⚠ 汇率获取失败，暂无法折算人民币",
            lowTotal: "史低合计", currentTotal: "当前合计", lowest: "史低", current: "当前", newLow: "新史低", oldLow: "原史低", regionLocked: "锁区", lowFailed: "史低获取失败",
            saveAtLow: value => `等史低可省 ${value}`, saveNow: value => `可省 ${value}`, atLow: n => `${n} 项史低中`, atNewLow: n => `${n} 项新史低`,
            showLow: "展开史低游戏", hideLow: "收起史低游戏",
            includes: value => `含 ${value} 报价`, noData: n => `${n} 项无数据`,
            loadingWishlist: "正在加载愿望单",
            checked: (m, n) => `已加载 ${m}/${n}`, loaded: "加载完成",
            backToTop: "返回顶部", backToTopTitle: "点击返回页面顶部",
            bulkAdd: "全部加购", bulkPreparing: "正在准备…", bulkAdding: n => `正在加购 ${n} 项…`,
            bulkAdded: n => `已加购 ${n} 项`, bulkNone: "无可加购项目", bulkFailed: "加购失败，点击重试",
            bulkViewChanged: "视图或地区已变化，请重新点击",
            bulkScope: (low, n) => `一次加入${low ? "当前史低" : "整个愿望单"} ${n} 项；自动跳过免费、锁区、已拥有及重复项目`,
            bulkSkipped: s => `跳过：已拥有 ${s.owned}，锁区 ${s.locked}，不可购买 ${s.unavailable}，重复 ${s.duplicate}，已加购 ${s.added}`,
            startsIn: "距开始", endsIn: "距结束", days:"天", hours:"时", minutes:"分", seconds:"秒",
            discountLeft: "促销截止：", discountEndsAt: value => `折扣截止：${value}`,
            native: value => `（${value}）`,
            saleTitle: (sale, start, end) => `${sale.label} 太平洋时间 ${formatSaleDate(start)} 开幕 — ${formatSaleDate(end)} 收摊｜北京 ${new Date(start).toLocaleString("zh-CN")} — ${new Date(end).toLocaleString("zh-CN")}`
        },
        en: {
            switchRegion: "Switch region", networkError: "Network error", requestTimeout: "Request timed out",
            winter: "❄️ Winter Sale", spring: "🌱 Spring Sale", summer: "☀️ Summer Sale", autumn: "🍂 Autumn Sale",
            empty: "📊 Wishlist is empty", ratesMissing: "⚠ Exchange rates unavailable; CNY conversion is disabled",
            lowTotal: "Historical low total", currentTotal: "Current total", lowest: "Low ", current: "Current ", newLow: "New low", oldLow: "All-time low", regionLocked: "Region locked", lowFailed: "Historical low unavailable",
            saveAtLow: value => `Save ${value} at historical lows`, saveNow: value => `Save ${value}`, atLow: n => `${n} at historical low`, atNewLow: n => `${n} at new low`,
            showLow: "Show historical-low games", hideLow: "Hide historical-low drawer",
            includes: value => `Includes ${value} prices`, noData: n => `No data for ${n} ${n === 1 ? "item" : "items"}`,
            loadingWishlist: "Loading wishlist…",
            checked: (m, n) => `Checked ${m} / ${n}`, loaded: "Loading complete",
            backToTop: "Back to top", backToTopTitle: "Back to top",
            bulkAdd: "Add all to cart", bulkPreparing: "Preparing…", bulkAdding: n => `Adding ${n} items…`,
            bulkAdded: n => `Added ${n} items`, bulkNone: "Nothing to add", bulkFailed: "Failed — retry",
            bulkViewChanged: "View or region changed; click again",
            bulkScope: (low, n) => `Add ${n} ${low ? "historical-low" : "wishlist"} items in one request; skips free, locked, owned and duplicate items`,
            bulkSkipped: s => `Skipped: ${s.owned} owned, ${s.locked} locked, ${s.unavailable} unavailable, ${s.duplicate} duplicates, ${s.added} already added`,
            startsIn: "Starts in", endsIn: "Ends in", days: "d", hours: "h", minutes: "m", seconds: "s",
            discountLeft: "Ends in: ", discountEndsAt: value => `Discount ends: ${value}`,
            native: value => ` (${value})`,
            saleTitle: (sale, start, end) => `${sale.label} | PT: ${formatSaleDate(start)} — ${formatSaleDate(end)} | Local: ${new Date(start).toLocaleString("en-US")} — ${new Date(end).toLocaleString("en-US")}`
        }
    }[IS_ZH ? "zh" : "en"];
    const ZERO_DECIMAL = new Set([ "JPY", "IDR", "KRW", "VND", "CLP", "COP", "HUF", "TWD", "UAH", "KZT" ]);
    const XHH_HISTORY = "https://api.xiaoheihe.cn/game/get_game_prices/history/v2";

    const NEW_LOW_ORIGIN_TOL = 2 * 24 * 60 * 60 * 1e3;

    const DISCOUNT_MAX_SPAN = 21 * 24 * 60 * 60 * 1e3;

    const netLog = [];
    function netNote(msg) {
        const line = new Date().toISOString().slice(11, 19) + " " + msg;
        netLog.push(line);
        if (netLog.length > 40) netLog.shift();
        try { console.warn("[SHC] " + msg); } catch (_) {}

        try {
            const root = typeof unsafeWindow !== "undefined" && unsafeWindow ? unsafeWindow : window;
            root.__shcNetLog = netLog;
        } catch (_) {}
    }
    const escAttr = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    function reqError(kind, message, status) {
        const err = new Error(message);
        err.shcKind = kind;
        err.shcStatus = status || 0;
        return err;
    }
    function parseRawHeaders(raw) {
        const out = {};
        String(raw || "").split(/\r?\n/).forEach(line => {
            const i = line.indexOf(":");
            if (i <= 0) return;
            const k = line.slice(0, i).trim().toLowerCase();
            const v = line.slice(i + 1).trim();
            if (k) out[k] = v;
        });
        return out;
    }
    function gmTransport(req) {
        return new Promise((resolve, reject) => {
            if (typeof GM_xmlhttpRequest !== "function") { reject(reqError("transport", "GM_xmlhttpRequest 不可用")); return; }
            let settled = false, handle = null, timer = null;
            const done = (fn, val) => {
                if (settled) return;
                settled = true;
                if (timer) clearTimeout(timer);
                fn(val);
            };
            timer = setTimeout(() => {
                try { handle && typeof handle.abort === "function" && handle.abort(); } catch (_) {}
                done(reject, reqError("transport", T.requestTimeout));
            }, req.timeout + 1000);
            try {
                handle = GM_xmlhttpRequest({
                    method: req.method,
                    url: req.url,
                    headers: req.headers,
                    data: req.body,
                    timeout: req.timeout,
                    onload: r => {
                        const status = Number(r && r.status) || 0;
                        if (typeof req.onHeaders === "function") {
                            try { req.onHeaders(parseRawHeaders(r && r.responseHeaders)); } catch (_) {}
                        }
                        if (status >= 200 && status < 400) done(resolve, r.responseText);
                        else if (status === 0) done(reject, reqError("transport", "请求未送达"));
                        else done(reject, reqError("http", `HTTP ${status}`, status));
                    },
                    onerror: e => done(reject, reqError("transport", T.networkError + (e && e.error ? "：" + e.error : ""))),
                    ontimeout: () => done(reject, reqError("transport", T.requestTimeout))
                });
            } catch (e) {
                done(reject, reqError("transport", String(e && e.message || e)));
            }
        });
    }
    function request(opts) {
        const method = String(opts.method || "GET").toUpperCase();
        const body = opts.data === undefined ? undefined : (typeof opts.data === "string" ? opts.data : JSON.stringify(opts.data));
        const req = { method, url: opts.url, headers: opts.headers || {}, body, timeout: opts.timeout || 2e4, onHeaders: opts.onHeaders };
        return gmTransport(req).catch(err => {
            netNote(`请求失败（${err && err.message}）：${req.url.split("?")[0]}`);
            throw err;
        });
    }
    function getJSON(opts) {
        return request(opts).then(text => JSON.parse(text));
    }
    function postJSON(url, data, headers, opts) {
        return getJSON({
            method: "POST",
            url: url,
            data: data,
            headers: { "Content-Type": "text/plain", ...headers },
            ...(opts || {})
        });
    }
    function discountEndMs(option) {
        if (!(Number(option.discount_pct) > 0) || !Array.isArray(option.active_discounts)) return null;
        const ends = option.active_discounts.map(discount => Number(discount.discount_end_date))
            .filter(end => Number.isInteger(end) && end > 0 && end <= 4294967295);
        return ends.length ? Math.min(...ends) * 1000 : null;
    }

    function discountStartMs(option) {
        if (!(Number(option.discount_pct) > 0) || !Array.isArray(option.active_discounts)) return null;
        const starts = option.active_discounts.map(discount => Number(discount.discount_start_date))
            .filter(start => Number.isInteger(start) && start > 0 && start <= 4294967295);
        return starts.length ? Math.max(...starts) * 1000 : null;
    }
    function lowTolOf(low) { return low && low.approx ? 1 : .01; }

    function isAtHistoricalLow(lowest, current) {
        const lp = lowest && lowest.price;
        const cp = current && current.price;
        if (!lp || !cp || lp.currency !== cp.currency) return false;
        return cp.amount <= lp.amount + lowTolOf(lowest);
    }

    function isCurrentBelowLowest(info) {
        const lo = info && info.lowest && info.lowest.price;
        const cp = info && info.current && info.current.price;
        if (!lo || !cp || lo.currency !== cp.currency) return false;
        return cp.amount < lo.amount - lowTolOf(info.lowest);
    }
    function isNoDiscountGame(info) {
        if (!info) return false;
        if (info.current && info.current.preorder) return true;
        if (!isAtHistoricalLow(info.lowest, info.current) || isCurrentBelowLowest(info)) return false;
        return [ info.current, info.lowest, prevLowOf(info) ].every(e => !(Number(e && e.cut) > 0));
    }
    // ── 新史低硬判定：小黑盒 count + pastMin ──
    function newLowByCount(info, tol) {
        const cp = info && info.current && info.current.price;
        if (!cp) return null;
        const bound = metaBoundOf(info);
        const count = Number(info && info.xhhCount);
        const hasCount = bound && Number.isInteger(count) && count >= 1;
        const past = info && info.xhhPastMin && info.xhhPastMin.price;
        const hasPast = bound && !!(past && past.currency === cp.currency && Number.isFinite(past.amount));
        if (!hasCount && !hasPast) return null;
        if (hasCount) {
            if (count >= 2) return false;
            if (hasPast && past.amount <= cp.amount + tol) return false;
            return true;
        }
        return cp.amount < past.amount - tol;
    }
    function markNewLow(info) {
        const lo = info && info.lowest && info.lowest.price;
        const cp = info && info.current && info.current.price;
        if (!lo || !cp || lo.currency !== cp.currency) return false;
        const tol = lowTolOf(lo);
        if (cp.amount < lo.amount - tol) return true;
        if (cp.amount > lo.amount + tol) return false;
        const byCount = newLowByCount(info, tol);
        if (byCount !== null) return byCount;
        if (typeof info.xhhNewLow === "boolean" && metaBoundOf(info)) return info.xhhNewLow;
        const byTime = newLowByTime(info);
        if (byTime !== null) return byTime;
        return false;
    }
    function newLowByTime(info) {
        const origin = Number(info && info.lowOriginAt);
        if (!(origin > 0)) return null;
        const current = (info && info.current) || {};
        const start = Number(current.discountStartsAt) || Number(info.currentSeenAt);
        if (start > 0) return origin >= start - NEW_LOW_ORIGIN_TOL;
        const end = Number(current.discountEndsAt);
        if (end > 0) return origin >= end - DISCOUNT_MAX_SPAN;
        return null;
    }

    const CACHE_SCHEMA = "v12";
    const CACHE_TTL = {
        fx: 24 * 60 * 60e3,
        prices: 7 * 24 * 60 * 60e3,
        sales: 6 * 60 * 60e3,
        salesFail: 60 * 60e3,
        tags: 7 * 24 * 60 * 60e3,
        rowData: 6 * 60 * 60e3,
        cartLows: 24 * 60 * 60e3
    };
    const CACHE_ROW_CAP = 800;

    const CACHE_KEEP_KEYS = new Set([ "steamHistoryCountry", "steamHistoryPricesSplit", "steamHistoryXhhCooldown", "steamHistoryXhhBudget", "steamHistoryAugCooldown", "steamHistoryAugBudget" ]);
    function cacheRaw(key) {
        try { return GM_getValue(key, null); } catch (_) { return null; }
    }
    function cacheDrop(key) {
        try { GM_deleteValue(key); } catch (_) {}
    }
    function cacheList() {
        try { return GM_listValues() || []; } catch (_) { return []; }
    }

    // 清缓存后禁止把内存旧数据写回存储（直到页面刷新、标志重置）
    let cacheWiped = false;
    // 清除数据缓存：删除所有非白名单键（价格/史低/汇率/特卖/标签/行数据/购物车史低），保留地区记忆、迁移标记与限流冷却（CACHE_KEEP_KEYS）
    function clearDataCache() {
        cacheWiped = true;
        let removed = 0;
        try {
            for (const key of cacheList()) {
                if (CACHE_KEEP_KEYS.has(key)) continue;
                cacheDrop(key);
                removed++;
            }
        } catch (_) {}
        return removed;
    }

    function pruneBucket(value, ttl, stampOf, cap) {
        const now = Date.now();
        const kept = {};
        let changed = false;
        const keys = Object.keys(value || {});
        for (const k of keys) {
            const entry = value[k];
            const at = entry && Number(stampOf(entry));
            if (!entry || !(at > 0) || now - at > ttl) { changed = true; continue; }
            kept[k] = entry;
        }
        const names = Object.keys(kept);
        if (cap && names.length > cap) {
            names.sort((a, b) => stampOf(kept[b]) - stampOf(kept[a]));
            names.slice(cap).forEach(k => { delete kept[k]; });
            changed = true;
        }
        return { value: kept, changed: changed };
    }

    function sweepStorage() {
        const now = Date.now();
        let dropped = 0;
        for (const key of cacheList()) {
            if (CACHE_KEEP_KEYS.has(key)) continue;
            const entry = cacheRaw(key);
            if (!entry || typeof entry !== "object" || entry.v !== CACHE_SCHEMA) { cacheDrop(key); dropped++; continue; }
            const age = now - (Number(entry.t) || 0);
            if (key === "steamHistoryFxRates" || key === "steamTagTable") {
                if (age > (key === "steamTagTable" ? CACHE_TTL.tags : CACHE_TTL.fx)) { cacheDrop(key); dropped++; }
                continue;
            }
            if (/^steamHistorySalesV\d+_/.test(key)) {
                const ttl = entry.value && entry.value.ok ? CACHE_TTL.sales : CACHE_TTL.salesFail;
                if (age > ttl) { cacheDrop(key); dropped++; }
                continue;
            }
            if (/^steamHistoryPrices_/.test(key)) {
                if (!/^[A-Z]{2}$/.test(key.slice("steamHistoryPrices_".length))) { cacheDrop(key); dropped++; continue; }
                const res = pruneBucket(entry.value, CACHE_TTL.prices, e => e && e.savedAt, 0);

                Object.keys(res.value).forEach(k => { if (res.value[k] && res.value[k].noPrice) { delete res.value[k]; res.changed = true; } });
                if (!Object.keys(res.value).length) { cacheDrop(key); dropped++; }
                else if (res.changed) { try { GM_setValue(key, { v: CACHE_SCHEMA, t: entry.t, value: res.value }); } catch (_) {} }
                continue;
            }
            if (/^steamRowDataV\d+_/.test(key) || /^steamCartLows_/.test(key)) {
                const isRow = /^steamRowData/.test(key);
                const res = pruneBucket(entry.value, isRow ? CACHE_TTL.rowData : CACHE_TTL.cartLows, e => e && e.t, isRow ? CACHE_ROW_CAP : 0);
                if (!Object.keys(res.value).length) { cacheDrop(key); dropped++; }
                else if (res.changed) { try { GM_setValue(key, { v: CACHE_SCHEMA, t: entry.t, value: res.value }); } catch (_) {} }
                continue;
            }
            cacheDrop(key);
            dropped++;
        }
        return dropped;
    }
    let lastSweepAt = 0;
    function scheduleCacheSweep() {
        const SWEEP_EVERY = 6 * 60 * 60e3;
        const run = () => {
            if (Date.now() - lastSweepAt < 60e3) return;
            lastSweepAt = Date.now();
            try { sweepStorage(); } catch (_) { }
        };

        setTimeout(() => {
            if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 8000 });
            else run();
        }, 12000);
        setInterval(run, SWEEP_EVERY);
        document.addEventListener("visibilitychange", () => {
            if (!document.hidden && Date.now() - lastSweepAt > SWEEP_EVERY) run();
        });
    }
    scheduleCacheSweep();

    const SHC_PRICE_BASE_CSS = `
        :root { --shc-low-new: #4a9eff; --shc-low-flat: #a5cb00; }
        .shc-price { word-break: break-word; font-size: 11px; color: #ddd; margin-top: 5px; display: block; width: 100%; box-sizing: border-box; padding-left: 5px;
            letter-spacing: normal; text-transform: none; text-shadow: none; font-style: normal; }
        .shc-price .shc-mobile-lowline, .shc-price .shc-mobile-currentline { display: block; }
        .shc-price .shc-discount { color: #a5cb00; font-weight: bold; }
        .shc-price.at-low { color: var(--shc-low-new); font-weight: bold; }
        .shc-price.at-low .shc-discount { color: var(--shc-low-new); }
        .shc-price.at-historical-low { color: var(--shc-low-flat); font-weight: bold; }
        .shc-price.at-historical-low .shc-discount { color: var(--shc-low-flat); }
        .shc-price.locked { color: #e74c3c; font-weight: bold; }
        .shc-price .shc-low-failed { color: #acb2b8; font-weight: normal; font-style: normal; }
        .shc-price.locked.shc-lock-chip { display: inline; width: auto; max-width: none;
            margin: 0; padding: 0; border: 0; background: none;
            color: #e74c3c; font-size: 11px; font-weight: bold; line-height: inherit;
            letter-spacing: normal; white-space: nowrap; }
    `;
    const SHC_DISCOUNT_BASE_CSS = `
        .shc-discount-time { display: flex; align-items: center; white-space: nowrap; box-sizing: border-box;
            text-transform: none; text-shadow: none;
            font-family: 'Motiva Sans', 'Motiva Sans fallback', sans-serif;
            font-size: 11px; font-weight: 200; line-height: normal; letter-spacing: normal; color: #9dacbc; }
        .shc-discount-time .shc-discount-label,
        .shc-discount-time .shc-discount-value { flex: none; font-family: inherit; font-size: inherit; font-weight: inherit; color: inherit; }
    `;

    let cartStyleNode = null, cartStyleCss = null;
    function mountCartStyle() {
        const css = cartStyleCss || (cartStyleCss = `
            ${SHC_PRICE_BASE_CSS}
            .shc-cart-info { display: inline-flex; align-items: center; gap: 10px;
                margin: 0 14px 0 auto; flex: 0 1 auto; min-width: 0;
                font-family: 'Motiva Sans', Arial, sans-serif; letter-spacing: normal; text-transform: none; }
            .shc-cart-info .shc-price { width: auto; min-width: 0; max-width: 340px;
                margin: 0; padding: 0; line-height: 1.5; text-align: left; }
            ${SHC_DISCOUNT_BASE_CSS}
            .shc-cart-info .shc-discount-time,
            .shc-cart-countdown-host .shc-discount-time { position: static; flex: none; }
            .shc-cart-countdown-host { display: inline-flex; align-items: center;
                margin: 0 12px 0 auto; flex: 0 1 auto; min-width: 0; }
        `);
        const host = document.head || document.documentElement;
        if (!host) return null;
        if (!cartStyleNode || !cartStyleNode.isConnected) cartStyleNode = document.createElement("style");
        if (cartStyleNode.id !== "shc-cart-style") cartStyleNode.id = "shc-cart-style";
        if (cartStyleNode.textContent !== css) cartStyleNode.textContent = css;
        if (cartStyleNode.parentNode !== host) host.appendChild(cartStyleNode);
        return cartStyleNode;
    }

    const IS_CART_PAGE = /^\/cart(\/|$)/i.test(location.pathname || "");

    const STYLE_TEXT = `
        .shc-cc { position: relative; display: inline-flex; align-items: center; }
        .shc-cc-btn { display: inline-flex; align-items: center; gap: 3px;
            background: rgba(163,186,211,.2); color: #fff; border-radius: 1.5px;
            padding: 1.5px 6.5px; min-height: 18px; font-size: 12px; line-height: 1.25; }
        .shc-cc:hover .shc-cc-btn { background: rgba(102,192,244,.45); }
        .shc-cc-btn .flag { font-size: .95em; line-height: 1; }
        .shc-cc-btn .caret { font-size: .68em; opacity: .6; }
        .shc-cc select { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; padding: 0;
            border: 0; opacity: 0; appearance: none; -webkit-appearance: none; cursor: pointer; }
        ${SHC_PRICE_BASE_CSS}
        ${SHC_DISCOUNT_BASE_CSS}
        .shc-release-discount-time { position: absolute; z-index: 1; pointer-events: none; }
        .shc-price.side { width: auto; min-width: max-content; max-width: 340px; flex: 0 0 auto;
            white-space: nowrap;
            text-align: left; margin: 0 clamp(6px, 1vw, 14px) 0 0; line-height: 1.5; }
        .shc-summary { display: flex; align-items: center; flex-wrap: wrap;
            box-sizing: border-box; width: 100%; min-width: 0; gap: 0 clamp(6px, 1.1vw, 12px);
            line-height: 24px; margin: 6px 0 12px; padding: 10.5px clamp(8px, 1.4vw, 12px);
            background: #132434; border: 0; border-radius: 4px;
            font-size: 11.5px; color: #acb2b8; font-family: 'Motiva Sans', Arial, sans-serif;
            -webkit-user-select: text; user-select: text; position: sticky; top: 0; z-index: 900; }
        .shc-summary .label, .shc-summary .dim { color: #8b929a; }
        .shc-summary .main { color: #66c0f4; font-weight: 600; }
        .shc-summary .cur { color: #fff; font-weight: 600; }
        .shc-summary .save { color: #a5cb00; }
        .shc-summary .newlow { color: var(--shc-low-new); font-weight: 600; }
        .shc-summary .warn { color: #ffc53d; }
        .shc-summary-body { display: block; flex: 1 1 auto; min-width: 0;
            line-height: inherit; white-space: normal; text-align: left; }
        .shc-summary .shc-summary-body > :not(:last-child) { margin-right: .75em; }
        .shc-summary .shc-low-slot { display: inline; }
        .shc-summary .shc-low-slot:empty { display: none; }
        .shc-summary .shc-summary-stats > :not(:last-child) { margin-right: .75em; }
        .shc-summary .shc-seg { display: inline; }
        .shc-summary .shc-seg > .label, .shc-summary .shc-seg > .dim { white-space: nowrap; }
        .shc-summary .main, .shc-summary .cur, .shc-summary .shc-money { white-space: normal; word-break: break-all; }
        .shc-bulk-title-row { min-width: 0; flex: 1 1 auto; align-self: stretch; }
        .shc-summary button.shc-low-toggle { display: inline-flex; vertical-align: baseline;
            margin: 0; padding-block: 0; padding-left: 0; line-height: 24px; white-space: nowrap; font-weight: 600; font-size: 12px; }
        .shc-low-toggle:not(.Focusable) { display: inline-flex; align-items: center; gap: 4px;
            padding: 2px 5px 2px 0; border: 0; background: transparent; color: #fff; font: inherit; cursor: pointer; }
        .shc-low-toggle:not(.Focusable) > svg { width: 12px; height: 12px; }
        .shc-low-toggle:not(.Focusable)[aria-expanded="true"] { color: #1a9fff; text-decoration: underline; text-underline-offset: 4px; }
        .shc-low-drawer-open { border-radius: 4px; background: rgba(23,29,37,.35); }
        body.shc-low-own-drawer .shc-native-hidden { visibility: hidden !important; pointer-events: none !important; }
        body.shc-low-own-drawer :is(div.Panel[data-index], .wishlist_row[data-appid]):not(#shc-own-drawer *) {
            visibility: hidden !important; pointer-events: none !important; }
        .shc-spacer-offscreen { position: fixed !important; top: -100000px !important; left: 0 !important;
            pointer-events: none !important; }
        #shc-own-drawer { display: block; }
        body:not(.shc-low-own-drawer) #shc-own-drawer { display: none !important; }
        .shc-low-scroll { overflow: visible !important; max-height: none !important; overscroll-behavior: auto !important; }
        .shc-low-row { position: relative; }
        #shc-own-drawer .shc-low-row { position: relative !important; top: auto !important; left: auto !important;
            right: auto !important; bottom: auto !important; transform: none !important; translate: none !important;
            height: auto !important; min-height: 0 !important; max-height: none !important;
            will-change: auto !important; contain: none !important; content-visibility: visible !important; }
        #shc-own-drawer .shc-low-row img { max-width: 100% !important; }
        .shc-low-empty { padding: 28px 16px; text-align: center; opacity: .7; font-size: 14px; }
        .shc-low-more { padding: 14px 16px; text-align: center; opacity: .7; font-size: 13px; }
        #shc-own-drawer .shc-low-list { display: block; }
        #shc-own-drawer .shc-row-inner { display: flex; align-items: stretch; gap: 16px;
            padding: 10px 12px; box-sizing: border-box;
            border-bottom: 1px solid rgba(255,255,255,.06); background: rgba(0,0,0,.18); }
        #shc-own-drawer .shc-row-inner:hover { background: rgba(255,255,255,.05); }
        #shc-own-drawer .shc-row-capsule { flex: 0 0 var(--shc-cover-w, 231px); display: block; align-self: flex-start; }
        #shc-own-drawer .shc-row-capsule img { display: block; width: var(--shc-cover-w, 231px); height: var(--shc-cover-h, 87px);
            object-fit: cover; border-radius: 2px; background: #1b2838; }
        #shc-own-drawer .shc-row-body { flex: 1 1 auto; min-width: 0;
            display: flex; flex-direction: column; gap: 5px; }
        #shc-own-drawer .shc-row-title { color: #c7d5e0; font-size: 15px; font-weight: 600;
            line-height: 20px; text-decoration: none; }
        #shc-own-drawer .shc-row-title:hover { color: #fff; }
        #shc-own-drawer .shc-row-meta { display: flex; flex-wrap: wrap; gap: 3px 14px;
            font-size: 12px; line-height: 18px; color: #8b929a; }
        #shc-own-drawer .shc-row-review { color: #66c0f4; }
        #shc-own-drawer .shc-row-kv .k { margin-right: 4px; color: #8b929a; }
        #shc-own-drawer .shc-row-kv .v { color: #acb2b8; }
        #shc-own-drawer .shc-row-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 2px; }
        #shc-own-drawer .shc-row-tag { padding: 2px 8px; border-radius: 2px;
            background: rgba(103,193,245,.12); color: #66c0f4; font-size: 11px; line-height: 16px; }
        #shc-own-drawer .shc-tag-deco { cursor: default !important; outline: none !important; }
        #shc-own-drawer .shc-row-side { flex: 0 0 auto; width: 232px;
            display: flex; flex-direction: column; align-items: flex-end; justify-content: center; gap: 6px; }
        #shc-own-drawer .shc-row-countdown { gap: 4px; }
        #shc-own-drawer .shc-row-countdown .shc-discount-value { color: #fff; }
        @media screen and (width <= 910px) {
            #shc-own-drawer .shc-row-countdown .shc-discount-label { display: none; }
        }
        @media screen and (width <= 500px) {
            #shc-own-drawer .shc-row-countdown .shc-discount-label { display: block; }
        }
        #shc-own-drawer .shc-row-actions { display: flex; gap: 8px; }
        #shc-own-drawer .shc-row-btn { padding: 4px 12px; border: 0; border-radius: 2px; cursor: pointer;
            font: 600 12px 'Motiva Sans', Arial, sans-serif; white-space: nowrap;
            background: linear-gradient(90deg, #6fa720, #8fbf3f); color: #d2efa9; }
        #shc-own-drawer .shc-row-btn:hover:not(:disabled) { background: linear-gradient(90deg, #82b92c, #a0ce4e); color: #fff; }
        #shc-own-drawer .shc-row-btn:disabled { opacity: .6; cursor: default; }
        #shc-own-drawer .shc-row-btn.in { background: rgba(255,255,255,.12); color: #c7d5e0; }
        #shc-own-drawer .shc-row-remove { background: rgba(255,255,255,.08); color: #acb2b8; }
        #shc-own-drawer .shc-row-remove:hover:not(:disabled) { background: rgba(255,255,255,.16); color: #fff; }
        #shc-own-drawer .shc-in-cart { cursor: pointer; }
        #shc-own-drawer .shc-low-row .shc-price.side { align-self: center; }
        #shc-own-drawer .shc-row-side .shc-row-countdown { margin: 0 6px 0 0; }
        #shc-own-drawer .shc-native-row > .shc-row-countdown { position: absolute; margin: 0; }
        @media (max-width: 720px) {
            #shc-own-drawer .shc-row-inner { flex-wrap: wrap; }
            #shc-own-drawer .shc-row-capsule { flex: 0 0 100%; }
            #shc-own-drawer .shc-row-capsule img { width: 100%; height: auto; }
            #shc-own-drawer .shc-row-side { width: 100%; align-items: flex-start; }
        }
        .shc-low-drawer-enter { animation: shc-low-drawer-in .18s ease-out; }
        @keyframes shc-low-drawer-in { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: translateY(0); } }
        #shc-bulk-cart { flex: 0 0 auto; box-sizing: border-box; min-height: 32px; margin-left: auto;
            padding: 0 14px; border: 0; border-radius: 2px; cursor: pointer;
            background: linear-gradient(90deg, #6fa720, #8fbf3f); color: #d2efa9;
            font: 600 12px 'Motiva Sans', Arial, sans-serif; white-space: nowrap; }
        #shc-bulk-cart:hover:not(:disabled) { background: linear-gradient(90deg, #82b92c, #a0ce4e); color: #fff; }
        #shc-bulk-cart:disabled { opacity: .45; cursor: default; }
        #shc-country-controls { display: block; margin-left: auto; text-align: right;
            flex: 0 1 auto; min-height: 24px; min-width: 0; max-width: 100%; line-height: 24px; white-space: normal; }
        #shc-country-controls > .shc-cc { margin-left: 6px; height: 24px; align-items: center; vertical-align: top; white-space: nowrap; }
        #shc-sale-countdown { display: inline; font-size: 12px; line-height: inherit; }
        #shc-sale-countdown > span { white-space: nowrap; }
        #shc-sale-countdown .shc-cd-date { color: #66c0f4; font-weight: 600; }
        #shc-sale-countdown .shc-cd-state, #shc-sale-countdown .shc-cd-unit { color: #8b929a; }
        #shc-sale-countdown .shc-cd-num { margin-right: 1.5px; color: #8b5cf6; font-weight: 600; }
        #shc-wishlist-progress { position: fixed; bottom: calc(env(safe-area-inset-bottom, 0px) + 52px); right: calc(env(safe-area-inset-right, 0px) + 12px);
            z-index: 9999; box-sizing: border-box; max-width: 82vw; min-height: 32px;
            background: rgba(23,29,37,.70); border: 1px solid rgba(255,255,255,.12); border-radius: 5.5px;
            cursor: pointer; align-items: center; justify-content: center; gap: 3px; padding: 2px 6.5px;
            font-size: 12px; line-height: 1.3; color: #acb2b8; display: none; box-shadow: 0 3px 10px rgba(0,0,0,.25); }
        #shc-wishlist-progress.show { display: flex; }
        #shc-wishlist-progress:hover { background: rgba(23,29,37,.88); border-color: rgba(255,255,255,.24); }
        #shc-wishlist-progress .shc-wishlist-progress-icon { display: inline-flex; align-items: center; flex: 0 0 auto; }
        #shc-wishlist-progress .shc-wishlist-progress-text { min-width: 0; transition: opacity .15s ease; }
        #shc-wishlist-progress .shc-wishlist-progress-text.changing { opacity: 0; }
        #shc-wishlist-progress .shc-mark { display: inline-flex; align-items: center; width: 15px; height: 15px; color: #e8ebee; }
        #shc-wishlist-progress .shc-mark svg { display: block; width: 100%; height: 100%; }
        #shc-wishlist-progress.loading .shc-mark svg { animation: shc-mark-spin 3.4s cubic-bezier(.42,0,.58,1) infinite; }
        @keyframes shc-mark-spin { from { transform: rotate(0); } to { transform: rotate(360deg); } }

        @media (max-width: 720px), (pointer: coarse) and (max-width: 900px) {
            .shc-summary { margin: 4px 0 10px; padding: 6px clamp(8px, 1.4vw, 12px); }
            #shc-bulk-cart { min-height: 30px; padding: 0 10px; font-size: 11px; }
            #shc-country-controls { display: flex; flex-wrap: nowrap; justify-content: flex-end;
                align-items: center; flex: 0 0 auto; line-height: 22px; }
            #shc-country-controls > .shc-cc { flex: 0 0 auto; margin-left: 3px; height: 22px; }
            .shc-cc-btn { padding: 1px 4px; font-size: 11px; gap: 2px; }
            #shc-sale-countdown { flex: 0 1 auto; min-width: 0; overflow: hidden;
                white-space: nowrap; text-overflow: ellipsis; font-size: 11px; word-spacing: -1.5px; }
            #shc-sale-countdown .shc-cd-date { display: none; }
            #shc-sale-countdown .shc-cd-num { display: inline-block; min-width: 2ch;
                text-align: right; font-variant-numeric: tabular-nums; }
            .shc-price.compact { margin-top: 2px; line-height: 1.35;
                font-size: 12px; max-width: 100%; min-width: 0;
                white-space: normal; overflow-wrap: anywhere; }
            .shc-release-discount-time { position: static; display: block;
                width: auto; white-space: nowrap; }
            .shc-price .shc-release-discount-time { margin: 0 0 2px; }
            .shc-mobile-price-card { grid-template-rows: 30px auto 28px 25px minmax(42px, auto) minmax(40px, auto); }
            .shc-price.compact.mobile-info { flex: 0 1 auto; align-self: start; justify-self: end;
                position: relative; top: -3.5px;
                width: max-content; min-width: 0; max-width: 55%; margin: 0 0 0 8px; padding: 0;
                font-size: 10px; line-height: 1.25; text-align: right; white-space: normal; overflow-wrap: anywhere; }
            .shc-price.compact.mobile-info .shc-mobile-lowline,
            .shc-price.compact.mobile-info .shc-mobile-currentline { display: inline; }
            .shc-price.compact.mobile-info .shc-mobile-currentline { margin-left: 3px; }
            .shc-price.compact.mobile-info .shc-discount { display: none; }
        }
`;
    let styleNode = null;
    function injectStyle() {
        if (styleNode && styleNode.isConnected) {
            keepStyleAfterNative();
            return;
        }
        const parent = document.head || document.documentElement;
        if (!parent) return;
        let style = parent.querySelector("#shc-style") || document.getElementById("shc-style");
        if (!style) {
            style = document.createElement("style");
            style.id = "shc-style";
        }
        if (style.textContent !== STYLE_TEXT) style.textContent = STYLE_TEXT;
        if (!style.isConnected) parent.appendChild(style);
        styleNode = style;
        keepStyleAfterNative();
    }
    function keepStyleAfterNative() {
        const head = document.head || document.documentElement;
        if (!head || !styleNode || !styleNode.isConnected) return;
        const links = head.querySelectorAll("link[rel~=\"stylesheet\"]");
        const last = links.length ? links[links.length - 1] : null;
        if (styleNode.parentNode !== head) {
            head.insertBefore(styleNode, last ? last.nextSibling : null);
            return;
        }
        if (!last) return;
        if (last.compareDocumentPosition(styleNode) & Node.DOCUMENT_POSITION_FOLLOWING) return;
        if (last.nextSibling === styleNode) return;
        head.insertBefore(styleNode, last.nextSibling);
    }
    let styleWatchInstalled = false;
    function watchNativeStyles() {
        if (styleWatchInstalled) return;
        const head = document.head;
        if (!head) {
            const de = document.documentElement;
            if (!de) return;
            const wait = new MutationObserver(() => {
                if (!document.head) return;
                wait.disconnect();
                watchNativeStyles();
            });
            wait.observe(de, { childList: true });
            return;
        }
        styleWatchInstalled = true;
        keepStyleAfterNative();
        new MutationObserver(() => { if (styleNode) keepStyleAfterNative(); })
            .observe(head, { childList: true });
    }
    const COUNTRIES = {
        cn: { name: IS_ZH ? "🇨🇳 中国" : "🇨🇳 China", currency: "CNY", lowSource: "augmented" },
        us: { name: IS_ZH ? "🇺🇸 美国" : "🇺🇸 United States", currency: "USD", lowSource: "augmented" },
        in: { name: IS_ZH ? "🇮🇳 印度" : "🇮🇳 India", currency: "INR", lowSource: "augmented" },
        id: { name: IS_ZH ? "🇮🇩 印尼" : "🇮🇩 Indonesia", currency: "IDR", lowSource: "augmented" },
        jp: { name: IS_ZH ? "🇯🇵 日本" : "🇯🇵 Japan", currency: "JPY", lowSource: "augmented" },
        ua: { name: IS_ZH ? "🇺🇦 乌克兰" : "🇺🇦 Ukraine", currency: "UAH", lowSource: "xiaoheihe" },
        ru: { name: IS_ZH ? "🇷🇺 俄罗斯" : "🇷🇺 Russia", currency: "RUB", lowSource: "xiaoheihe" },
        az: { name: IS_ZH ? "🇦🇿 独联体" : "🇦🇿 CIS", currency: "USD", lowSource: "xiaoheihe" },
        ar: { name: IS_ZH ? "🇦🇷 阿根廷" : "🇦🇷 Argentina", currency: "USD", lowSource: "xiaoheihe" },
        tr: { name: IS_ZH ? "🇹🇷 土耳其" : "🇹🇷 Türkiye", currency: "USD", lowSource: "xiaoheihe" }
    };
    const COUNTRY_CODES = new Set(Object.keys(COUNTRIES).map(c => c.toUpperCase()));
    const CURRENCY_TABLE = [
        [ /руб|₽/, "RUB", "₽" ], [ /^Rp/, "IDR", "Rp" ], [ /₺/, "TRY", "₺" ],
        [ /₹/, "INR", "₹" ], [ /₴/, "UAH", "₴" ], [ /\$/, "USD", "$" ]
    ];
    const CURRENCY_SYMBOLS = { CNY: "¥", JPY: "¥", ...Object.fromEntries(CURRENCY_TABLE.map(([ , code, sym ]) => [ code, sym ])) };
    const STORE_VERSION = CACHE_SCHEMA;
    const CHUNK_SIZE = 50;
    const FIRST_CHUNK_SIZE = 12;

    const PIPELINE_LANES = 2;

    const AUG_GAP_START = 120, AUG_GAP_MIN = 80, AUG_GAP_MAX = 5000;
    const AUG_PER_HOUR = 180, AUG_WINDOW = 60 * 60e3;
    const AUG_STAMPS_CAP = 240, AUG_JITTER = 0.2;
    const AUG_BLOCKED_FALLBACK = 60 * 60e3;
    const AUG_BUDGET_KEY = "steamHistoryAugBudget";
    const AUG_COOLDOWN_KEY = "steamHistoryAugCooldown";
    const STEAM_GAP_START = 200, STEAM_GAP_MIN = 120, STEAM_GAP_MAX = 4000;

    const XHH_GAP_START = 200, XHH_GAP_MIN = 150, XHH_GAP_MAX = 30000;
    const XHH_CONCURRENCY = 1;
    const XHH_PER_MIN_DOC = 300;
    const XHH_PER_MIN = 200, XHH_WINDOW = 60e3;

    const XHH_JITTER = 0.2;

    const XHH_AIMD_EVERY = 12, XHH_AIMD_DECAY = 0.9;

    const XHH_STAMPS_CAP = 420;
    const XHH_RETRY_DELAY = 800;
    const LOCK_PROBE_CONCURRENCY = 2;
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const debounce = (fn, ms) => {
        let timer = null;
        return () => {
            clearTimeout(timer);
            timer = setTimeout(fn, ms);
        };
    };

    function throttle(fn, ms) {
        let last = 0, timer = null;
        return () => {
            const wait = ms - (Date.now() - last);
            if (wait <= 0) {
                if (timer) { clearTimeout(timer); timer = null; }
                last = Date.now();
                fn();
                return;
            }
            if (timer) return;
            timer = setTimeout(() => { timer = null; last = Date.now(); fn(); }, wait);
        };
    }
    async function mapPool(items, worker, limit) {
        let cursor = 0;
        const lane = async () => {
            while (cursor < items.length) await worker(items[cursor++]);
        };
        await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, lane));
    }
    function createGate(track) {
        let tail = Promise.resolve();
        return () => {
            const turn = tail.then(async () => {
                const wait = track.gap - (Date.now() - track.last);
                if (wait > 0) await sleep(wait);
                track.last = Date.now();
            });
            tail = turn.catch(() => {});
            return turn;
        };
    }
    const relaxGap = (track, max) => { track.gap = Math.min(max, Math.round(track.gap * 2)); };
    const tightenGap = (track, min, step) => { track.gap = Math.max(min, track.gap - step); };
    const augTrack = { gap: AUG_GAP_START, last: 0 };
    const steamTrack = { gap: STEAM_GAP_START, last: 0 };
    const xhhTrack = { gap: XHH_GAP_START, last: 0 };
    let xhhReqBusy = false;
    // ── AugmentedSteam 限流（服务端 IpThrottleMiddleware：按 IP 每 60 分钟 200 次）──────
    const augGuard = (() => {
        const hit = cacheRaw(AUG_COOLDOWN_KEY);
        const val = hit && hit.v === CACHE_SCHEMA && hit.value ? hit.value : null;
        return { until: val && Number(val.until) > Date.now() ? Number(val.until) : 0 };
    })();
    const augCoolingDown = () => augGuard.until > Date.now();
    function augPersistCooldown() {
        try {
            if (augGuard.until > Date.now()) {
                GM_setValue(AUG_COOLDOWN_KEY, { v: CACHE_SCHEMA, t: Date.now(), value: { until: augGuard.until } });
            } else {
                GM_deleteValue(AUG_COOLDOWN_KEY);
            }
        } catch (_) {}
    }
    function augNoteBlocked(retryAfterMs) {
        const wait = retryAfterMs > 0
            ? Math.min(AUG_WINDOW, retryAfterMs) + 1500
            : AUG_BLOCKED_FALLBACK;
        augGuard.until = Math.max(augGuard.until, Date.now() + wait);
        augPersistCooldown();
    }
    function augReadBudget() {
        const hit = cacheRaw(AUG_BUDGET_KEY);
        const raw = hit && hit.v === CACHE_SCHEMA && hit.value ? hit.value : null;
        const now = Date.now();
        const stamps = (raw && Array.isArray(raw.stamps) ? raw.stamps : [])
            .map(Number).filter(t => t > 0 && now - t < AUG_WINDOW)
            .sort((a, b) => a - b);
        return {
            stamps: stamps,
            last: Number(raw && raw.last) || 0,
            gap: Math.max(AUG_GAP_MIN, Math.min(AUG_GAP_MAX, Number(raw && raw.gap) || augTrack.gap))
        };
    }
    function augWriteBudget(b) {
        try {
            GM_setValue(AUG_BUDGET_KEY, { v: CACHE_SCHEMA, t: Date.now(), value: { stamps: b.stamps, last: b.last, gap: b.gap } });
        } catch (_) {}
        if (b.gap) augTrack.gap = b.gap;
        if (b.last) augTrack.last = b.last;
    }
    function augBudgetError() {
        const err = new Error("AugmentedSteam hourly budget exhausted");
        err.shcKind = "budget";
        return err;
    }
    function augGate() {
        return (async () => {
            for (;;) {
                if (augCoolingDown()) throw augBudgetError();
                const now = Date.now();
                const b = augReadBudget();
                const baseGap = Math.max(AUG_GAP_MIN, Math.min(AUG_GAP_MAX, augTrack.gap || b.gap));

                const gap = Math.max(AUG_GAP_MIN, Math.round(baseGap * (1 + (Math.random() * 2 - 1) * AUG_JITTER)));
                const last = Math.max(Number(b.last) || 0, augTrack.last || 0);
                let wait = last ? Math.max(0, last + gap - now) : 0;
                if (b.stamps.length >= AUG_PER_HOUR) {
                    const budgetWait = b.stamps[b.stamps.length - AUG_PER_HOUR] + AUG_WINDOW - now;

                    if (budgetWait > 30000) throw augBudgetError();
                    wait = Math.max(wait, budgetWait);
                }
                if (wait > 0) { await sleep(Math.min(wait + 10, 5000)); continue; }
                const res = await withBudgetLock("shc-aug-budget", () => {
                    const b2 = augReadBudget();
                    const now2 = Date.now();
                    const last2 = Math.max(Number(b2.last) || 0, augTrack.last || 0);
                    let wait2 = last2 ? Math.max(0, last2 + gap - now2) : 0;
                    if (b2.stamps.length >= AUG_PER_HOUR) {
                        const bw = b2.stamps[b2.stamps.length - AUG_PER_HOUR] + AUG_WINDOW - now2;
                        if (bw > 30000) return -1;
                        wait2 = Math.max(wait2, bw);
                    }
                    if (wait2 > 0) return wait2;
                    b2.stamps.push(now2);
                    if (b2.stamps.length > AUG_STAMPS_CAP) b2.stamps = b2.stamps.slice(-AUG_STAMPS_CAP);
                    b2.last = now2;
                    b2.gap = baseGap;
                    augWriteBudget(b2);
                    augTrack.last = now2;
                    augTrack.gap = baseGap;
                    return 0;
                });
                if (res < 0) throw augBudgetError();
                if (res > 0) { await sleep(Math.min(res + 10, 5000)); continue; }
                return;
            }
        })();
    }
    const steamGate = createGate(steamTrack);

    const XHH_COOLDOWN_KEY = "steamHistoryXhhCooldown";
    const XHH_BUDGET_KEY = "steamHistoryXhhBudget";
    const XHH_COOLDOWN_BASE = 30 * 60e3, XHH_COOLDOWN_MAX = 24 * 60 * 60e3, XHH_STRIKE_RESET = 24 * 60 * 60e3;
    function xhhReadBudget() {
        const hit = cacheRaw(XHH_BUDGET_KEY);
        const raw = hit && hit.v === CACHE_SCHEMA && hit.value ? hit.value : null;
        const now = Date.now();
        const stamps = (raw && Array.isArray(raw.stamps) ? raw.stamps : [])
            .map(Number).filter(t => t > 0 && now - t < XHH_WINDOW)
            .sort((a, b) => a - b);

        const srvExpired = !raw || !(Number(raw.resetAt) > now);
        return {
            stamps: stamps,
            last: Number(raw && raw.last) || 0,
            gap: Math.max(XHH_GAP_MIN, Math.min(XHH_GAP_MAX, Number(raw && raw.gap) || xhhTrack.gap)),
            limit: Math.max(1, Math.min(XHH_PER_MIN_DOC, Number(raw && raw.limit) || XHH_PER_MIN)),
            remaining: srvExpired || raw.remaining == null ? null : Math.max(0, Math.round(Number(raw.remaining) || 0)),
            resetAt: srvExpired ? 0 : Number(raw.resetAt) || 0
        };
    }
    function xhhWriteBudget(b) {
        try {
            GM_setValue(XHH_BUDGET_KEY, {
                v: CACHE_SCHEMA, t: Date.now(),
                value: { stamps: b.stamps, last: b.last, gap: b.gap, limit: b.limit, remaining: b.remaining, resetAt: b.resetAt }
            });
        } catch (_) {}
        if (b.gap) xhhTrack.gap = b.gap;
        if (b.last) xhhTrack.last = b.last;
    }
    function withBudgetLock(name, fn) {
        try {
            if (navigator.locks && typeof navigator.locks.request === "function") {
                return navigator.locks.request(name, fn).catch(() => fn());
            }
        } catch (_) {}
        return Promise.resolve().then(fn);
    }
    function xhhWithBudgetLock(fn) { return withBudgetLock("shc-xhh-budget", fn); }

    function xhhServerWait(b, now) {
        if (b.remaining == null || !(b.resetAt > now)) return 0;
        if (b.remaining <= 0) return b.resetAt - now;
        if (b.remaining < b.limit * 0.15) {
            const pace = (b.resetAt - now) / (b.remaining + 1);
            const last = Number(b.last) || 0;
            return last ? Math.max(0, Math.min(last + pace - now, b.resetAt - now)) : 0;
        }
        return 0;
    }
    async function xhhThrottle() {
        for (;;) {
            if (xhhCoolingDown()) return false;
            if (xhhReqBusy) { await sleep(100); continue; }
            const now = Date.now();
            const b = xhhReadBudget();
            const baseGap = Math.max(XHH_GAP_MIN, Math.min(XHH_GAP_MAX, xhhTrack.gap || b.gap));

            const gap = Math.max(XHH_GAP_MIN, Math.round(baseGap * (1 + (Math.random() * 2 - 1) * XHH_JITTER)));
            const last = Math.max(Number(b.last) || 0, xhhTrack.last || 0);
            let wait = 0;
            if (last) wait = Math.max(wait, last + gap - now);
            if (b.stamps.length >= XHH_PER_MIN) {
                wait = Math.max(wait, b.stamps[b.stamps.length - XHH_PER_MIN] + XHH_WINDOW - now);
            }
            wait = Math.max(wait, xhhServerWait(b, now));
            if (wait > 0) {
                await sleep(Math.min(wait + 20, 5000));
                continue;
            }

            const blocked = await xhhWithBudgetLock(() => {
                const b2 = xhhReadBudget();
                const now2 = Date.now();
                const last2 = Math.max(Number(b2.last) || 0, xhhTrack.last || 0);
                let wait2 = 0;
                if (last2) wait2 = Math.max(wait2, last2 + gap - now2);
                if (b2.stamps.length >= XHH_PER_MIN) {
                    wait2 = Math.max(wait2, b2.stamps[b2.stamps.length - XHH_PER_MIN] + XHH_WINDOW - now2);
                }
                wait2 = Math.max(wait2, xhhServerWait(b2, now2));
                if (wait2 > 0) return wait2;
                b2.stamps.push(now2);
                if (b2.stamps.length > XHH_STAMPS_CAP) b2.stamps = b2.stamps.slice(-XHH_STAMPS_CAP);
                b2.last = now2;
                b2.gap = baseGap;

                if (b2.remaining != null) b2.remaining = Math.max(0, b2.remaining - 1);
                xhhWriteBudget(b2);
                return 0;
            });
            if (blocked > 0) {
                await sleep(Math.min(blocked + 20, 5000));
                continue;
            }
            xhhReqBusy = true;
            return true;
        }
    }

    function xhhNoteDone() {
        xhhReqBusy = false;
        const now = Date.now();
        xhhTrack.last = now;

        xhhWithBudgetLock(() => {
            const b = xhhReadBudget();
            b.last = Math.max(Number(b.last) || 0, now);
            xhhWriteBudget(b);
            return 0;
        }).catch(() => {});
    }
    const xhhGuard = (() => {
        const hit = cacheRaw(XHH_COOLDOWN_KEY);
        const val = hit && hit.v === STORE_VERSION && hit.value ? hit.value : null;
        return {
            until: val && Number(val.until) > Date.now() ? Number(val.until) : 0,
            strikes: val ? Math.max(0, Number(val.strikes) || 0) : 0,
            lastBlockAt: val ? Math.max(0, Number(val.lastBlockAt) || 0) : 0
        };
    })();
    try { xhhTrack.gap = xhhReadBudget().gap; } catch (_) {}
    const xhhCoolingDown = () => xhhGuard.until > Date.now();
    function xhhPersistCooldown() {
        try {
            if (xhhGuard.until > Date.now() || xhhGuard.strikes > 0) {
                GM_setValue(XHH_COOLDOWN_KEY, { v: CACHE_SCHEMA, t: Date.now(), value: { until: xhhGuard.until, strikes: xhhGuard.strikes, lastBlockAt: xhhGuard.lastBlockAt } });
            } else {
                GM_deleteValue(XHH_COOLDOWN_KEY);
            }
        } catch (_) {}
    }
    function xhhParseRetryAfter(h) {
        if (!h) return 0;
        const v = Number(h["retry-after"]);
        return v > 0 ? v * 1000 : 0;
    }
    function xhhNoteHeaders(h) {
        if (!h) return;
        const lim = Number(h["x-ratelimit-limit"]);
        const remRaw = h["x-ratelimit-remaining"];
        const rem = remRaw == null || remRaw === "" ? NaN : Number(remRaw);
        if (!(lim > 0) && !Number.isFinite(rem)) return;
        const now = Date.now();
        let resetAt = 0;
        const ra = Number(h["x-ratelimit-reset-after"]);
        const rst = Number(h["x-ratelimit-reset"]);
        if (ra > 0) resetAt = now + ra * 1000;
        else if (rst > 0) resetAt = rst > 1e12 ? rst : rst * 1000;
        try {
            const b = xhhReadBudget();
            if (lim > 0) b.limit = Math.max(1, Math.min(XHH_PER_MIN_DOC, Math.round(lim)));
            if (Number.isFinite(rem)) b.remaining = Math.max(0, Math.round(rem));
            if (resetAt > now) b.resetAt = resetAt;
            if (b.remaining != null && !(b.resetAt > now)) b.remaining = null;
            xhhWriteBudget(b);
        } catch (_) {}
    }
    function xhhNoteBlocked(retryAfterMs) {
        xhhGuard.strikes++;
        xhhGuard.lastBlockAt = Date.now();
        let wait = Math.min(XHH_COOLDOWN_MAX, XHH_COOLDOWN_BASE * Math.pow(2, Math.min(6, xhhGuard.strikes - 1)));
        if (retryAfterMs > 0) wait = Math.min(XHH_COOLDOWN_MAX, Math.max(wait, retryAfterMs));
        xhhGuard.until = Date.now() + wait;

        xhhTrack.gap = Math.min(XHH_GAP_MAX, Math.max(xhhTrack.gap, XHH_GAP_MIN) * 2);
        try {
            const b = xhhReadBudget();
            b.gap = xhhTrack.gap;
            xhhWriteBudget(b);
        } catch (_) {}
        xhhPersistCooldown();
    }
    let xhhOkStreak = 0;
    function xhhNoteOk() {
        if (xhhGuard.strikes && xhhGuard.lastBlockAt && Date.now() - xhhGuard.lastBlockAt > XHH_STRIKE_RESET) {
            xhhGuard.strikes = 0;
            xhhGuard.lastBlockAt = 0;
            xhhPersistCooldown();
        }
        xhhOkStreak++;
        if (xhhOkStreak >= XHH_AIMD_EVERY) {
            xhhOkStreak = 0;
            if (xhhTrack.gap > XHH_GAP_MIN) {
                xhhTrack.gap = Math.max(XHH_GAP_MIN, Math.round(xhhTrack.gap * XHH_AIMD_DECAY));
                try {
                    const b = xhhReadBudget();
                    b.gap = xhhTrack.gap;
                    xhhWriteBudget(b);
                } catch (_) {}
            }
        }
    }
    const store = {
        readEntry(key) {
            const hit = GM_getValue(key, null);
            return hit && hit.v === STORE_VERSION ? hit : null;
        },
        read(key, ttl) {
            const hit = store.readEntry(key);
            if (!hit) return null;
            const life = typeof ttl === "function" ? ttl(hit.value) : ttl;
            return life == null || Date.now() - hit.t < life ? hit.value : null;
        },
        write(key, value) {
            if (cacheWiped) return;
            GM_setValue(key, { v: STORE_VERSION, t: Date.now(), value: value });
        }
    };
    const FX_KEY = "steamHistoryFxRates";
    const FX_TTL = CACHE_TTL.fx;
    const FX_SOURCES = [
        { url: "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json", fawaz: true },
        { url: "https://latest.currency-api.pages.dev/v1/currencies/usd.json", fawaz: true },
        { url: "https://open.er-api.com/v6/latest/USD", fawaz: false }
    ];
    const fxCache = store.readEntry(FX_KEY);
    let fxLive = fxCache && Date.now() - fxCache.t < FX_TTL ? fxCache.value : null;
    let fxStale = fxCache ? fxCache.value : null;
    let fxPending = null;
    let fxTried = false;
    let fxRev = 0;
    let fxRetryTimer = null;
    let fxRetryDelay = 30e3;
    function parseFx(d, fawaz) {
        let rates;
        if (fawaz) {
            if (!d || !d.usd) return null;
            rates = {};
            Object.keys(d.usd).forEach(k => { const v = Number(d.usd[k]); if (v > 0) rates[k.toUpperCase()] = v; });
        } else {
            if (!d || d.result !== "success" || !d.rates) return null;
            rates = d.rates;
        }
        return rates.CNY > 0 ? { usdTo: rates } : null;
    }
    async function fetchFxChain() {
        for (const src of FX_SOURCES) {
            try {
                const rates = parseFx(await getJSON({ url: src.url, headers: { Accept: "application/json" }, timeout: 20e3 }), src.fawaz);
                if (rates) return rates;
            } catch (_) {}
        }
        return null;
    }
    function ensureRates() {
        if (fxLive) return Promise.resolve(fxLive);
        if (!fxPending) {
            fxPending = fetchFxChain().then(rates => {
                fxPending = null;
                fxTried = true;
                if (rates) {
                    fxLive = fxStale = rates;
                    fxRev++;
                    store.write(FX_KEY, rates);
                    fxRetryDelay = 30e3;
                } else {
                    scheduleFxRetry();
                }
                return rates;
            });
        }
        return fxPending;
    }
    function scheduleFxRetry() {
        if (fxLive || fxRetryTimer) return;
        fxRetryTimer = setTimeout(() => {
            fxRetryTimer = null;
            fxRetryDelay = Math.min(fxRetryDelay * 2, 5 * 60e3);
            ensureRates().then(v => { if (v) scheduleSummary(); });
        }, fxRetryDelay);
    }
    function cnyPerUnit(currency) {
        if (currency === "CNY") return 1;
        const rates = fxLive || fxStale;
        if (!rates) return null;
        const perUsd = currency === "USD" ? 1 : rates.usdTo[currency];
        return perUsd > 0 ? rates.usdTo.CNY / perUsd : null;
    }
    const formatPrice = (amount, currency) => {
        if (amount == null || isNaN(amount)) return "?";
        return (CURRENCY_SYMBOLS[currency] || currency) + amount.toFixed(ZERO_DECIMAL.has(currency) ? 0 : 2);
    };
    const toBaseCNY = (amount, currency) => {
        if (amount == null || isNaN(amount)) return null;
        if (currency === "CNY") return amount;
        const rate = cnyPerUnit(currency);
        return rate ? amount * rate : null;
    };
    const CNY_FORMAT = new Intl.NumberFormat("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const formatCNY = v => "¥" + CNY_FORMAT.format(v || 0);
    const hasAnyPrice = info => !!(info && (info.lowest && info.lowest.price || info.current && info.current.price));
    let currentCountry = GM_getValue("steamHistoryCountry", "cn");
    if (!COUNTRIES[currentCountry]) currentCountry = "cn";

    let nativeCountryCache = null;
    let nativeCountryLocked = false;
    function pageStoreCountry() {
        const config = document.getElementById("application_config");
        if (!config) return "";
        try {
            const raw = config.getAttribute("data-config");
            if (raw) {
                const cfg = JSON.parse(raw);
                const code = String(cfg && cfg.COUNTRY || "").toLowerCase();
                if (/^[a-z]{2}$/.test(code)) return code;
            }
        } catch (_) {}
        try {
            const raw = config.getAttribute("data-userinfo");
            if (raw) {
                const ui = JSON.parse(raw);
                const code = String(ui && ui.country_code || "").toLowerCase();
                if (/^[a-z]{2}$/.test(code)) return code;
            }
        } catch (_) {}
        return "";
    }
    function cookieStoreCountry() {
        try {
            const m = /(?:^|;\s*)steamCountry=([^;]+)/.exec(document.cookie || "");
            if (m) {
                const code = decodeURIComponent(m[1]).split("|")[0].toLowerCase();
                if (/^[a-z]{2}$/.test(code)) return code;
            }
        } catch (_) {}
        return "";
    }
    function nativeStoreCountry() {
        if (nativeCountryLocked) return nativeCountryCache;
        const page = pageStoreCountry();
        if (page) {
            nativeCountryCache = page;
            nativeCountryLocked = true;
            return page;
        }
        const cookie = cookieStoreCountry();
        if (cookie) {
            nativeCountryCache = cookie;
            nativeCountryLocked = true;
            return cookie;
        }

        if (!nativeCountryCache) nativeCountryCache = currentCountry;
        return nativeCountryCache;
    }
    let mobileUICache = null;
    function isMobileUI() {
        if (mobileUICache !== null) return mobileUICache;
        const w = window.innerWidth || document.documentElement && document.documentElement.clientWidth || 0;
        const coarse = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
        mobileUICache = w > 0 && (w <= 720 || coarse && w <= 900);
        return mobileUICache;
    }
    function invalidateMobileUI() { mobileUICache = null; }
    function fetchPrices(chunk, country, subs = []) {
        let retryAfterMs = 0;
        return postJSON(location.protocol + "//api.augmentedsteam.com/prices/v2", {
            country: country.toUpperCase(),
            apps: chunk.app,
            subs: subs,
            bundles: [],
            voucher: true,
            shops: [ 61 ]
        }, null, {
            onHeaders: h => {
                try {
                    const ra = Number(h && h["retry-after"]);
                    if (ra > 0) retryAfterMs = ra * 1000;
                } catch (_) {}
            }
        }).then(d => {
            const prices = d.prices || {};

            const checkedAt = Date.now();
            Object.keys(prices).forEach(key => {
                const entry = prices[key];
                entry.augCheckedAt = checkedAt;
                const lo = entry && entry.lowest;
                if (!lo || !lo.price || !Number.isFinite(lo.price.amount) || lo.price.amount <= 0) return;
                if (!CURRENCY_SYMBOLS[lo.price.currency]) return;
                const ts = Date.parse(lo.timestamp);
                const seenAt = Date.parse(entry.current && entry.current.timestamp);
                entry.lowest = {
                    price: { amount: lo.price.amount, currency: lo.price.currency },
                    cut: Number(lo.cut) > 0 ? Number(lo.cut) : 0,
                    approx: ZERO_DECIMAL.has(lo.price.currency)
                };

                if (Number.isFinite(ts)) { entry.lowAt = ts; entry.lowAtReal = true; entry.lowOriginAt = ts; }
                entry.lowCheckedAt = checkedAt;
                if (Number.isFinite(seenAt)) entry.currentSeenAt = seenAt;
            });
            return prices;
        }).catch(err => {
            if (Number(err && err.shcStatus) === 429) augNoteBlocked(retryAfterMs);
            throw err;
        });
    }
    const STEAM_GETITEMS = "https://api.steampowered.com/IStoreBrowseService/GetItems/v1/";
    function fetchSteamRegionPrices(chunk, country, checkLocks = true) {
        const ids = chunk.app.map(appid => ({ appid }));
        if (!ids.length) return Promise.resolve({});
        const input = {
            ids: ids,
            context: { language: "schinese", country_code: country.toUpperCase() },
            data_request: { include_basic_info: false, include_all_purchase_options: false, include_release: true }
        };
        return getJSON({
            url: STEAM_GETITEMS + "?input_json=" + encodeURIComponent(JSON.stringify(input)),
            headers: { Accept: "application/json" }
        }).then(async d => {
            const out = {};
            const pending = new Set;
            ((d.response || {}).store_items || []).forEach(it => {
                if (it.item_type !== 0) return;
                const key = `app/${it.id}`;
                const po = it.best_purchase_option;
                const noPurchase = !po || po.final_price_in_cents == null;
                if (it.is_free || noPurchase) {
                    out[key] = { noPrice: true };
                    if (noPurchase && !it.is_free && !it.is_coming_soon) pending.add(key);
                    return;
                }
                const hit = CURRENCY_TABLE.find(h => h[0].test(po.formatted_final_price || ""));
                const unit = hit ? hit[1] : COUNTRIES[country].currency;
                out[key] = {
                    price: { amount: Number(po.final_price_in_cents) / 100, currency: unit },
                    cut: Number(po.discount_pct) > 0 ? Number(po.discount_pct) : 0,
                    regularCents: Number(po.original_price_in_cents ?? po.final_price_in_cents),
                    discountEndsAt: discountEndMs(po),
                    discountStartsAt: discountStartMs(po),
                    packageid: Number(po.packageid) > 0 ? Number(po.packageid) : null,
                    bundleid: Number(po.bundleid) > 0 ? Number(po.bundleid) : null,
                    preorder: !!it.is_coming_soon
                };
            });
            if (checkLocks && pending.size) {
                const otherChunk = { app: [ ...pending ].map(key => Number(key.split("/")[1])) };
                const others = Object.keys(COUNTRIES).filter(c => c !== country);
                const results = [];
                await mapPool(others, async c => {
                    results.push(await fetchSteamRegionPrices(otherChunk, c, false));
                }, LOCK_PROBE_CONCURRENCY);
                results.forEach(otherPrices => {
                    if (!otherPrices) return;
                    pending.forEach(key => {
                        const info = otherPrices[key];
                        if (!info || !info.price || !(info.price.amount > 0)) return;
                        const locked = out[key] || (out[key] = {});
                        locked.regionLocked = true;
                        delete locked.noPrice;
                        if (locked.discountEndsAt == null && Number(info.cut) > 0 && Number.isFinite(info.discountEndsAt)) {
                            locked.cut = info.cut;
                            locked.discountEndsAt = info.discountEndsAt;
                        }
                    });
                });
            }
            return out;
        }).catch(() => null);
    }
    // ── 史低新鲜度：统一只看 lowCheckedAt ──
    const LOW_TTL = 14 * 24 * 60 * 60e3;
    const PREV_LOW_TTL = 30 * 24 * 60 * 60e3;
    const LOW_ACTIVE_TTL = 6 * 60 * 60e3;
    const XHH_NEG_TTL = 12 * 60 * 60e3;
    const LOW_FIELDS = [ "lowest", "lowAt", "lowAtReal", "lowOriginAt", "lowCheckedAt", "currentSeenAt", "prevLow", "prevForLow", "prevCheckedAt", "augCheckedAt", "xhhCheckedAt", "promoCheckedAt", "xhhCount", "xhhPastMin", "xhhNewLow", "xhhMetaFor", "lowFailed" ];

    function lowFresh(info, now) {
        const checked = Number(info && info.lowCheckedAt) || 0;
        if (!(checked > 0)) return false;
        const t = now || Date.now();
        return t - checked < LOW_TTL;
    }
    function augSettled(info, now) {
        if (!info) return false;
        const t = now || Date.now();
        if (info.lowest && info.lowest.price && lowFresh(info, t)) return true;
        const augAt = Number(info.augCheckedAt) || 0;
        return augAt > 0 && t - augAt < LOW_TTL;
    }

    function lowKeyOf(info) {
        const lo = info && info.lowest && info.lowest.price;
        if (!lo) return "";
        return `${lo.amount}|${lo.currency}`;
    }
    function metaBoundOf(info) {
        return !info.xhhMetaFor || info.xhhMetaFor === lowKeyOf(info);
    }
    function clearXhhMeta(entry) {
        entry.xhhCount = null;
        entry.xhhPastMin = null;
        entry.xhhNewLow = null;
        entry.xhhMetaFor = null;
    }
    function bindXhhMeta(entry, res) {
        entry.xhhCount = Number.isFinite(res.count) ? res.count : null;
        entry.xhhPastMin = res.pastMin || null;
        entry.xhhNewLow = typeof res.newLow === "boolean" ? res.newLow : null;
        entry.xhhMetaFor = lowKeyOf(entry);
        entry.newLow = markNewLow(entry);
    }
    function prevLowValid(info) {
        const p = info && info.prevLow;
        const lo = info && info.lowest && info.lowest.price;
        if (!p || !p.price || !lo) return false;
        if (p.price.currency !== lo.currency) return false;
        const tol = lowTolOf(lo);
        if (!(p.price.amount > lo.amount + tol)) return false;
        const bound = info.prevForLow;
        return !bound || bound === lowKeyOf(info);
    }
    function prevLowOf(info) {
        return prevLowValid(info) ? info.prevLow : null;
    }
    function needXhhMeta(entry, now) {
        if (!entry || !entry.lowest || !entry.lowest.price || !entry.current || !entry.current.price) return false;
        if (entry.xhhMetaFor && entry.xhhMetaFor !== lowKeyOf(entry)) clearXhhMeta(entry);
        if (isNoDiscountGame(entry)) return false;
        if (isCurrentBelowLowest(entry)) return false;
        const lo = entry.lowest.price, cp = entry.current.price;
        if (lo.currency !== cp.currency) return false;
        const tol = lowTolOf(lo);
        if (cp.amount > lo.amount + tol) return false;
        const t = now || Date.now();
        if (entry.prevLow && !prevLowValid(entry)) {
            entry.prevLow = null;
            entry.prevForLow = null;
            entry.prevCheckedAt = 0;
        }
        const at = Number(entry.prevCheckedAt) || 0;
        const bound = metaBoundOf(entry);
        const hasEvidence = bound && (
            Number.isInteger(entry.xhhCount) && entry.xhhCount >= 1
            || !!(entry.xhhPastMin && entry.xhhPastMin.price)
            || typeof entry.xhhNewLow === "boolean"
        );
        if (!hasEvidence && newLowByTime(entry) === null) {
            if (!(at > 0 && t - at < XHH_NEG_TTL)) return true;
        }
        if (entry.newLow) {
            if (entry.prevLow) return !(at > 0 && t - at < PREV_LOW_TTL);
            return !(at > 0 && t - at < XHH_NEG_TTL);
        }
        return false;
    }
    function readXhhNewLow(r) {
        if (!r || typeof r !== "object") return null;
        const cands = [
            r.new_lowest, r.is_new_lowest, r.newLowest,
            r.lowest_info && r.lowest_info.new_lowest,
            r.lowest_info_v2 && r.lowest_info_v2.new_lowest,
            r.current && r.current.new_lowest
        ];
        for (const v of cands) {
            if (v === undefined || v === null || v === "") continue;
            if (typeof v === "boolean") return v;
            const n = Number(v);
            if (n === 1) return true;
            if (n === 0) return false;
            if (typeof v === "string") {
                const s = v.trim().toLowerCase();
                if (s === "true" || s === "yes") return true;
                if (s === "false" || s === "no") return false;
            }
        }
        return null;
    }
    // 低价区（独联体/阿根廷/土耳其）史低精确化：用原价×折扣反算，避免 XHH 近似值
    function refineLowForRegion(low, current, country) {
        if (!low || !low.price) return low;
        if (!(country === "az" || country === "tr" || country === "ar")) return low;
        const cut = Number(low.cut);
        const regularCents = Number(current && current.regularCents);
        if (!(cut > 0) || !(regularCents > 0)) return low;
        if (low.price.currency !== (current && current.price && current.price.currency)) return low;
        const exact = Math.floor(regularCents * (100 - cut) / 100) / 100;
        if (Math.abs(exact - low.price.amount) <= 0.1) low.price.amount = exact;
        return low;
    }
    function parseXhhHistory(r, currency, approx, baseLow) {
        const li = r && r.lowest_info;
        if (!li) return null;
        const amount = Number(li.price);
        if (!(amount > 0)) return null;
        const originAt = Date.parse(li.date);
        const lowest = {
            price: { amount: amount, currency: currency },
            cut: Number(li.discount) > 0 ? Number(li.discount) : 0,
            approx: approx
        };
        const tol = lowTolOf({ approx });
        let baseAmt = amount;
        let baseOk = true;
        if (baseLow && baseLow.price) {
            if (baseLow.price.currency !== currency) baseOk = false;
            else if (Number(baseLow.price.amount) > 0) baseAmt = Number(baseLow.price.amount);
        }
        const rows = (Array.isArray(r.prices) ? r.prices : [])
            .map(p => ({ amount: Number(p && p.price), cut: Number(p && p.discount) > 0 ? Number(p.discount) : 0, at: Number(p && p.date) || 0 }))
            .filter(p => p.amount > 0);
        const history = !baseOk ? [] : rows
            .filter(p => p.amount > baseAmt + tol)
            .sort((a, b) => a.amount - b.amount);
        const prev = history.length ? {
            price: { amount: history[0].amount, currency: currency },
            cut: history[0].cut,
            at: history[0].at * 1000,
            approx: approx
        } : null;
        const countRaw = r && r.lowest_info_v2 && r.lowest_info_v2.count;
        const countNum = Number(countRaw);
        const count = countRaw !== undefined && countRaw !== null && countRaw !== ""
            && Number.isInteger(countNum) && countNum >= 1 ? countNum : null;
        let pastMin = null;
        if (Number.isFinite(originAt)) {
            let best = null;
            rows.forEach(p => {
                if (!(p.at > 0) || p.at * 1000 >= originAt) return;
                if (best === null || p.amount < best) best = p.amount;
            });
            if (best !== null) pastMin = { price: { amount: best, currency: currency }, approx: approx };
        }
        return {
            lowest: lowest, prev: prev, originAt: Number.isFinite(originAt) ? originAt : null,
            count: count, pastMin: pastMin, newLow: readXhhNewLow(r)
        };
    }
    async function fetchXhhLowest(appid, country, baseLow) {
        if (xhhCoolingDown()) { xhhNoteDone(); return null; }
        let retryAfterMs = 0;
        try {
            let d = null, lastErr = null;
            for (let attempt = 0; attempt < 2; attempt++) {
                try {
                    retryAfterMs = 0;
                    d = await getJSON({
                        url: `${XHH_HISTORY}?appid=${appid}&cc=${country}`,
                        headers: { Accept: "application/json" },
                        onHeaders: h => {
                            try {
                                xhhNoteHeaders(h);
                                const ra = xhhParseRetryAfter(h);
                                if (ra > 0) retryAfterMs = ra;
                            } catch (_) {}
                        }
                    });
                    lastErr = null;
                    break;
                } catch (err) {
                    lastErr = err;
                    const st = Number(err && err.shcStatus) || 0;
                    const retryable = err && err.shcKind === "transport" ? true : (st >= 500 && st < 600);
                    if (!retryable || attempt > 0) break;
                    await sleep(XHH_RETRY_DELAY + Math.random() * 400);
                }
            }
            if (lastErr) throw lastErr;
            if (!d || d.status !== "ok") {
                xhhNoteBlocked(retryAfterMs);
                return null;
            }
            xhhNoteOk();
            const NO_LOW = { lowest: null, prev: null, originAt: null, count: null, pastMin: null, newLow: null };
            const r = d.result || {};
            if (!r.lowest_info) return NO_LOW;
            const currency = (r.lowest_info_v2 && r.lowest_info_v2.currency) || (r.prices && r.prices[0] && r.prices[0].currency);
            if (!CURRENCY_SYMBOLS[currency]) return NO_LOW;
            const approx = ZERO_DECIMAL.has(currency);
            const parsed = parseXhhHistory(r, currency, approx, baseLow);
            return parsed || NO_LOW;
        } catch (_) {
            xhhNoteBlocked(retryAfterMs);
            return null;
        } finally {
            xhhNoteDone();
        }
    }
    function collectVisibleKeys() {
        const out = new Set;
        visibleRows.forEach(row => {
            const r = rowRef(row);
            if (r) out.add(r.key);
        });
        return out;
    }
    let xhhChain = Promise.resolve();
    let xhhInflight = 0;
    function settleLowFailed(keys) {
        keys.forEach(key => {
            const e = prices[key];
            if (!e || e.noPrice || e.regionLocked) return;
            e.lowFailed = !(e.lowest && e.lowest.price);
        });
    }
    function queueXhhLows(chunk, country, merged, gen, prevPrices) {
        xhhInflight++;
        xhhChain = xhhChain
            .then(() => attachXhhLows(chunk, country, merged, gen, prevPrices))
            .catch(() => {})
            .then(() => {
                xhhInflight--;
                if (gen !== generation) return;
                settleLowFailed(chunk.app.map(id => `app/${id}`));
                dataVersion++;
                markCacheDirty();
                paintVisibleRows();
                scheduleSummary();
                updateCollectionProgress();
            });
        return xhhChain;
    }
    function commitXhhPrev(entry, prev, allowOverwrite) {
        if (!prev || (entry.prevLow && !allowOverwrite)) return false;
        const lo = entry.lowest && entry.lowest.price;
        const pp = prev.price;
        const tol = lowTolOf(lo);
        if (!lo || !pp || pp.currency !== lo.currency || pp.amount <= lo.amount + tol) return false;
        entry.prevLow = prev;
        entry.prevForLow = lowKeyOf(entry);
        return true;
    }
    async function attachXhhLows(chunk, country, merged, gen, prevPrices) {
        const history = prevPrices || prices;
        const visible = collectVisibleKeys();
        const augPrimary = COUNTRIES[country].lowSource === "augmented";
        const targets = [];
        [ ...chunk.app ]
            .sort((a, b) => Number(visible.has(`app/${b}`)) - Number(visible.has(`app/${a}`)))
            .forEach(appid => {
                const key = `app/${appid}`;
                if (!merged[key] || !merged[key].current) return;
                if (merged[key].lowest && merged[key].lowest.price) return;
                const prev = history[key];
                if (prev && prev.lowest && prev.lowest.price && lowFresh(prev)) {
                    merged[key].lowest = prev.lowest;
                    merged[key].lowAt = prev.lowAt;
                    if (Number.isFinite(prev.lowOriginAt)) merged[key].lowOriginAt = prev.lowOriginAt;
                    if (Number.isFinite(prev.lowCheckedAt)) merged[key].lowCheckedAt = prev.lowCheckedAt;
                    return;
                }
                const xhhAt = Number(prev && prev.xhhCheckedAt) || 0;
                if (xhhAt > 0) {
                    const negTtl = augPrimary && (augSettled(merged[key]) || augSettled(prev)) ? LOW_TTL : XHH_NEG_TTL;
                    if (Date.now() - xhhAt < negTtl) return;
                }
                targets.push({ appid: appid, key: key });
            });
        if (!targets.length) return;
        await mapPool(targets, async target => {
            if (gen !== generation) return;
            if (!(await xhhThrottle())) return;
            if (gen !== generation) { xhhNoteDone(); return; }
            const entry = merged[target.key];
            if (!entry || !entry.current) { xhhNoteDone(); return; }
            const current = entry.current;
            const res = await fetchXhhLowest(target.appid, country);
            if (gen !== generation) return;
            if (xhhCoolingDown()) return;
            const low = refineLowForRegion(res && res.lowest, current, country);
            const originAt = Number(res && res.originAt);
            if (low) {
                const e = merged[target.key];
                e.lowest = low;
                e.lowAt = Number.isFinite(originAt) && originAt > 0 ? originAt : Date.now();
                if (Number.isFinite(originAt)) e.lowOriginAt = originAt;
                e.lowCheckedAt = Date.now();
                bindXhhMeta(e, res);
            }
            if (res) merged[target.key].xhhCheckedAt = Date.now();
            commitXhhPrev(merged[target.key], res && res.prev, false);
        }, XHH_CONCURRENCY);
    }

    async function attachXhhPrevLows(keys, country, merged, gen) {
        const targets = keys.filter(key => needXhhMeta(merged[key]));
        if (!targets.length) return;
        await mapPool(targets, async key => {
            if (gen !== generation) return;
            if (!(await xhhThrottle())) return;
            if (gen !== generation) { xhhNoteDone(); return; }
            const entry = merged[key];
            if (!needXhhMeta(entry)) { xhhNoteDone(); return; }
            const res = await fetchXhhLowest(Number(key.split("/")[1]), country, entry.lowest);
            if (gen !== generation) return;
            if (!res) return;
            entry.prevCheckedAt = Date.now();
            if (Number.isFinite(res.count) || res.pastMin || typeof res.newLow === "boolean") bindXhhMeta(entry, res);
            if (commitXhhPrev(entry, res.prev, true)) {
                if (prices[key] && prices[key] !== entry) {
                    prices[key].prevLow = entry.prevLow;
                    prices[key].prevForLow = entry.prevForLow;
                    prices[key].prevCheckedAt = entry.prevCheckedAt;
                }
            }
            if (prices[key] && prices[key] !== entry) {
                LOW_FIELDS.forEach(f => { if (entry[f] != null && prices[key][f] == null) prices[key][f] = entry[f]; });
            }
        }, XHH_CONCURRENCY);
    }
    function queueXhhPrevLows(merged, country, gen) {
        const keys = Object.keys(merged).filter(key => needXhhMeta(merged[key]));
        if (!keys.length) return;
        xhhInflight++;
        xhhChain = xhhChain
            .then(() => attachXhhPrevLows(keys, country, merged, gen))
            .catch(() => {})
            .then(() => {
                xhhInflight--;
                if (gen !== generation) return;
                dataVersion++;
                markCacheDirty();
                paintVisibleRows();
                scheduleSummary();
                updateCollectionProgress();
                drawerOnPrices();
            });
    }
    async function attachPackageLows(chunk, country, merged, gen) {
        const appsByPackage = new Map;
        chunk.app.forEach(appid => {
            const key = `app/${appid}`;
            const entry = merged[key];
            if (!entry || !entry.current || entry.lowest && entry.lowest.price) return;
            const packageid = Number(entry.current.packageid);
            if (!(packageid > 0)) return;
            if (!appsByPackage.has(packageid)) appsByPackage.set(packageid, []);
            appsByPackage.get(packageid).push(key);
        });
        if (!appsByPackage.size) return;

        const packagePrices = await augGate()
            .then(() => fetchPrices({ app: [] }, country, [ ...appsByPackage.keys() ]))
            .then(d => { tightenGap(augTrack, AUG_GAP_MIN, 120); return d; })
            .catch(err => {
                if (err && (err.shcKind === "budget" || Number(err.shcStatus) === 429)) return null;
                relaxGap(augTrack, AUG_GAP_MAX);
                return null;
            });
        if (gen !== generation || !packagePrices) return;
        appsByPackage.forEach((keys, packageid) => {
            const packageEntry = packagePrices[`sub/${packageid}`];
            const lowest = packageEntry && packageEntry.lowest;
            if (!lowest || !lowest.price) return;
            keys.forEach(key => {
                merged[key].lowest = lowest;
                merged[key].lowAt = Date.now();
                merged[key].lowCheckedAt = Date.now();
            });
        });
    }
    function mergeRegionPrices(aug, steam) {
        if (!steam) return aug;
        Object.keys(aug).forEach(key => {
            if (!(key in steam)) {
                delete aug[key].current;
                delete aug[key].lowest;
            }
        });
        Object.keys(steam).forEach(key => {
            const entry = aug[key] || (aug[key] = {});
            delete entry.noPrice;
            if (steam[key].noPrice) {
                entry.noPrice = true;
                delete entry.current;
                delete entry.lowest;
                delete entry.regionLocked;
                return;
            }
            if (steam[key].regionLocked) {
                entry.regionLocked = true;
                entry.cut = steam[key].cut;
                entry.discountEndsAt = steam[key].discountEndsAt;
                delete entry.current;
                delete entry.lowest;
                return;
            }
            delete entry.regionLocked;
            entry.current = steam[key];
            const current = entry.current;
            const lowest = entry.lowest;
            if (current.preorder && (!lowest || !lowest.price || (lowest.price.currency === current.price.currency && current.price.amount < lowest.price.amount))) {
                entry.lowest = { ...current };
            }
        });
        return aug;
    }
    function createCountryControl(onChange) {
        const wrap = document.createElement("span");
        wrap.className = "shc-cc";
        const btn = document.createElement("span");
        btn.className = "shc-cc-btn";
        const select = document.createElement("select");
        select.className = "shc-cc-native";
        select.title = T.switchRegion;
        select.setAttribute("aria-label", T.switchRegion);
        Object.keys(COUNTRIES).forEach(code => {
            const option = document.createElement("option");
            option.value = code;
            option.textContent = COUNTRIES[code].name;
            select.appendChild(option);
        });
        wrap.append(btn, select);
        const flagOf = code => (COUNTRIES[code].name.match(/^\S+/) || [ "" ])[0];
        const labelOf = code => COUNTRIES[code].name.replace(/^\S+\s*/, "");
        const paint = () => {
            btn.innerHTML = `<i class="flag">${flagOf(currentCountry)}</i><span class="name">${labelOf(currentCountry)}</span><i class="caret">▾</i>`;
            select.value = currentCountry;
        };
        select.addEventListener("change", () => {
            if (select.value === currentCountry) return;
            currentCountry = select.value;
            GM_setValue("steamHistoryCountry", currentCountry);
            paint();
            if (onChange) onChange(currentCountry);
        });
        paint();
        return wrap;
    }
    const ROW_SELECTOR = "div.Panel[data-index], .wishlist_row[data-appid]";
    const OWN_SELECTOR = "#shc-wishlist-summary, #shc-country-controls, #shc-wishlist-progress, #shc-bulk-cart, .shc-price, .shc-release-discount-time, #shc-own-drawer";
    const PRICE_KEY = "steamHistoryPrices";
    const PRICE_SPLIT_KEY = "steamHistoryPricesSplit";
    const priceKeyOf = code => `steamHistoryPrices_${code}`;

    const PRICE_KEEP = CACHE_TTL.prices;
    const wishlistIds = new Map;
    const pendingIds = new Map;
    const doneIds = new Set;
    const checkedIds = new Set;
    const fetchedKeys = new Set;
    const failCount = new Map;
    const observedRows = new WeakSet;
    const visibleRows = new Set;
    let priceLayoutVersion = 0;
    let prices = {};
    let expectedCount = 0;
    let serverWishlistLoaded = false;
    let serverWishlistReady = false;
    let collecting = 0;
    let draining = false;
    let drainAgain = false;
    let generation = 0;
    let dataVersion = 0;
    let countryControls = null;
    let countdownEl = null;
    let lowOnly = false;
    let steamMenuTemplate = null;
    let bulkCartButton = null, bulkCartBusy = false, bulkCartStatus = null, bulkCartStatusTimer = null;
    let ownedAccountPromise = null;
    const bulkAdded = new Set;
    const STEAM_MENU_ACTIVE_CLASS = "NmzlVu-XMK4-";
    let priceSplitDone = false;
    function migrateLegacyPriceBuckets() {
        if (priceSplitDone) return;
        priceSplitDone = true;
        if (GM_getValue(PRICE_SPLIT_KEY, false)) return;
        const legacy = GM_getValue(PRICE_KEY, null);
        const buckets = legacy && legacy.value && typeof legacy.value === "object" ? legacy.value : {};
        Object.keys(buckets).forEach(code => {
            if (!COUNTRY_CODES.has(code)) return;
            if (!store.readEntry(priceKeyOf(code))) store.write(priceKeyOf(code), buckets[code]);
        });
        GM_setValue(PRICE_KEY, null);
        GM_setValue(PRICE_SPLIT_KEY, true);
    }
    function readBucket(code) {
        migrateLegacyPriceBuckets();
        return store.read(priceKeyOf(code), null) || {};
    }

    function loadPriceCache() {
        const bucket = readBucket(currentCountry.toUpperCase());
        const now = Date.now();
        prices = {};
        Object.keys(bucket).forEach(key => {
            const hit = bucket[key];

            if (!hit || hit.noPrice || !(now - hit.savedAt <= PRICE_KEEP)) return;
            if (!hit.lowCheckedAt && hit.lowest && hit.lowest.price) hit.lowCheckedAt = hit.savedAt;
            if (hit.prevLow && !hit.prevForLow && hit.lowest && hit.lowest.price) hit.prevForLow = lowKeyOf(hit);
            prices[key] = hit;
            hit.newLow = markNewLow(hit);
        });
        dataVersion++;
        setTimeout(() => {
            try { queueXhhPrevLows(prices, currentCountry, generation); } catch (_) {}
        }, 1500);
    }
    let cacheDirty = false;
    function collectPriceBucket() {
        const bucket = {};
        Object.keys(prices).forEach(key => {
            const entry = prices[key];
            if (!entry || entry.noPrice || !hasAnyPrice(entry)) return;
            bucket[key] = entry;
        });
        return bucket;
    }
    function mergePriceBucket(code, mine) {
        const disk = readBucket(code);
        const merged = {};
        Object.keys(disk).forEach(key => {
            const entry = disk[key];
            if (!entry || entry.noPrice || !hasAnyPrice(entry)) return;
            merged[key] = entry;
        });
        Object.keys(mine).forEach(key => {
            const old = merged[key];
            const now = mine[key];
            if (!old) { merged[key] = now; return; }
            const out = Number(now.savedAt) >= Number(old.savedAt) ? now : old;
            LOW_FIELDS.forEach(f => {
                if (out[f] != null) return;
                const other = out === now ? old : now;
                if (other[f] != null) out[f] = other[f];
            });
            if (out.prevLow && out.prevForLow && out.lowest && out.lowest.price && out.prevForLow !== lowKeyOf(out)) {
                out.prevLow = null;
                out.prevForLow = null;
                out.prevCheckedAt = 0;
            }
            merged[key] = out;
        });
        return merged;
    }
    function writePriceCache() {
        if (!cacheDirty) return;
        cacheDirty = false;
        const code = currentCountry.toUpperCase();
        store.write(priceKeyOf(code), mergePriceBucket(code, collectPriceBucket()));
    }
    const savePriceCache = debounce(writePriceCache, 1200);
    const markCacheDirty = () => { cacheDirty = true; savePriceCache(); };
    const flushPriceCache = () => writePriceCache();

    function keyOfHref(href) {
        const m = String(href || "").match(/app\/(\d+)/);
        return m ? { key: `app/${m[1]}`, id: m[1] } : null;
    }
    const rowLink = row => row.querySelector('a[href*="store.steampowered.com"]') || row.querySelector("a[href]");
    const rowRef = row => {
        const link = rowLink(row);
        return link ? keyOfHref(link.href) : null;
    };
    function harvest(root) {
        root.querySelectorAll(ROW_SELECTOR).forEach(row => {
            const r = rowRef(row);
            if (r) wishlistIds.set(r.key, r);
        });
    }
    const STEAM_ID_RE = /^7656119\d{10}$/;
    const withSteamAuth = (url, token) => token ? `${url}${url.includes("?") ? "&" : "?"}access_token=${encodeURIComponent(token)}` : url;
    function tokenFromConfig() {
        const config = document.getElementById("application_config");
        if (!config) return "";
        for (const attr of Array.from(config.attributes)) {
            if (!attr.name.startsWith("data-") || !attr.value) continue;
            try {
                const parsed = JSON.parse(attr.value);
                if (typeof parsed === "string" && parsed.startsWith("eyJ")) return parsed;
                if (parsed && typeof parsed === "object") {
                    const token = parsed.webapi_token;
                    if (typeof token === "string" && token.startsWith("eyJ")) return token;
                }
            } catch {
                if (attr.value.startsWith("eyJ")) return attr.value;
            }
        }
        return "";
    }
    let sessionWebApiToken = "";
    async function readWebApiToken() {
        const fromPage = tokenFromConfig();
        if (fromPage) {
            sessionWebApiToken = fromPage;
            return fromPage;
        }
        if (sessionWebApiToken) return sessionWebApiToken;
        try {
            const resp = await fetch("https://store.steampowered.com/pointssummary/ajaxgetasyncconfig", {
                headers: { Accept: "application/json" }, credentials: "include"
            });
            if (resp.ok) {
                const data = await resp.json();
                sessionWebApiToken = data.data && data.data.webapi_token || "";
            }
        } catch {
            sessionWebApiToken = "";
        }
        return sessionWebApiToken;
    }
    function wishlistSteamIdFromHref(href) {
        const profile = href.match(/\/(?:wishlist\/)?profiles\/(\d{17})/);
        if (profile && STEAM_ID_RE.test(profile[1])) return profile[1];
        const vanity = href.match(/\/(?:wishlist\/)?id\/([^/?#]+)/);
        return vanity ? { vanity: decodeURIComponent(vanity[1]) } : null;
    }
    function steamIdFromDom() {
        const links = document.querySelectorAll('a[href*="/profiles/"]');
        for (const a of links) {
            const m = a.getAttribute("href").match(/\/profiles\/(\d{17})/);
            if (m && STEAM_ID_RE.test(m[1])) return m[1];
        }
        return null;
    }
    let ssrNode = null, ssrText = null, ssrValue = null;
    function readWishlistSsrData() {
        const node = document.getElementById("valve-ssr-data");
        if (!node) return null;
        const text = node.textContent || "";
        if (node === ssrNode && text === ssrText) return ssrValue;
        ssrNode = node;
        ssrText = text;
        try {
            ssrValue = JSON.parse(text || "{}");
        } catch {
            ssrValue = null;
        }
        return ssrValue;
    }
    function wishlistSteamIdFromPage() {
        const data = readWishlistSsrData();
        const loader = Array.isArray(data && data.loaderData) ? data.loaderData : [];
        const ids = loader.map(item => item && item.steamid);
        ids.push(data && data.UserConfig && data.UserConfig.steamid);
        const fromSsr = ids.find(value => value && STEAM_ID_RE.test(value));
        if (fromSsr) return fromSsr;
        const root = typeof unsafeWindow === "undefined" ? window : unsafeWindow;
        const candidates = [ root.g_rgProfileData && root.g_rgProfileData.steamid, root.g_steamID ];
        return candidates.find(value => value && STEAM_ID_RE.test(value)) || null;
    }
    async function resolveWishlistSteamId() {
        const parsed = wishlistSteamIdFromHref(location.href);
        if (typeof parsed === "string") return parsed;
        if (parsed && parsed.vanity) {
            const xmlP = request({
                url: `https://steamcommunity.com/id/${encodeURIComponent(parsed.vanity)}/?xml=1`
            }).then(xml => {
                const m = xml.match(/<steamID64>(\d{17})<\/steamID64>/);
                return (m && STEAM_ID_RE.test(m[1])) ? m[1] : null;
            }).catch(() => null);
            const pageId = wishlistSteamIdFromPage();
            if (pageId) return pageId;
            const fromXml = await xmlP;
            if (fromXml) return fromXml;
        }
        const fromPage = wishlistSteamIdFromPage();
        if (fromPage) return fromPage;
        const domId = steamIdFromDom();
        if (domId) return domId;
        throw new Error("当前页找不到 Steam ID");
    }
    async function fetchWishlistItems() {
        const tokenPromise = readWebApiToken();
        const steamId = await resolveWishlistSteamId();
        const token = await tokenPromise;
        const data = await getJSON({
            url: withSteamAuth(`https://api.steampowered.com/IWishlistService/GetWishlist/v1/?steamid=${steamId}`, token),
            headers: { Accept: "application/json" }
        });
        const items = data.response && data.response.items;
        if (!Array.isArray(items)) throw new Error("Steam 愿望单返回格式异常");
        const ids = [ ...new Set(items.map(item => item && item.appid).filter(id => Number.isSafeInteger(id) && id > 0)) ];
        if (!ids.length) throw new Error("愿望单为空或未公开");
        const addedOf = new Map;
        items.forEach(item => {
            if (item && Number.isSafeInteger(item.appid) && item.appid > 0 && Number(item.date_added) > 0) {
                addedOf.set(String(item.appid), Number(item.date_added));
            }
        });
        return ids.map(id => ({ key: `app/${id}`, id: String(id), added: addedOf.get(String(id)) || null }));
    }
    function isOwnWishlist() {
        const data = readWishlistSsrData();
        const viewer = String(data && data.UserConfig && data.UserConfig.steamid || "");
        if (!viewer || viewer === "0") return false;
        const inUrl = decodeURIComponent(location.pathname).match(/\/wishlist\/profiles\/(\d+)/);
        if (inUrl) return inUrl[1] === viewer;
        const loader = Array.isArray(data.loaderData) ? data.loaderData : [];
        const owner = (loader[1] && loader[1].steamid) || (loader.find(item => item && item.steamid) || {}).steamid;
        return !!owner && String(owner) === viewer;
    }
    const COUNT_NUMBER = "([\\d][\\d,.]*)";
    const COUNT_UNIT = "(?:个项目|個項目|项目|項目|个物品|個物品|個のアイテム|アイテム|items?\\b|games?\\b|apps?\\b|products?\\b|Artikel\\b|игр[\\p{L}]*)";
    const COUNT_PATTERNS = [ new RegExp(`\\bof\\s*${COUNT_NUMBER}\\s*${COUNT_UNIT}`, "i"), new RegExp(`${COUNT_NUMBER}\\s*${COUNT_UNIT}`, "iu"), new RegExp(`${COUNT_UNIT}\\s*[（(:：]?\\s*${COUNT_NUMBER}`, "iu"), new RegExp(`(?:wishlist|愿望单|願望單|愿望清单|願望清單|希望リスト)[^\\d]{0,24}${COUNT_NUMBER}`, "iu") ];
    const COUNT_IDENTITY_SKIP = /\b(filter|sort|sidebar|facet|category)\b/;
    const COUNT_WISHLIST_LABEL = /wishlist|愿望单|願望單|愿望清单|願望清單|希望リスト/i;
    const COUNT_TOTAL_LABEL = /\b(all|total)\b|全部|总计|總計|合计|合計/i;
    function readCountFromText(text) {
        const value = String(text || "").replace(/\s+/g, " ").trim();
        for (const re of COUNT_PATTERNS) {
            const m = value.match(re);
            if (m) return parseInt(m[1].replace(/[,.]/g, ""), 10);
        }
        return null;
    }
    let countAnchor = null;
    let nativeLowCountNode = null;
    let nativeLowCountText = "";
    let countScanAt = 0;
    function scanCountNode() {
        const now = Date.now();
        const scope = rowsHost()?.closest("section") || document.querySelector("#StoreTemplate, #wishlist_index_content, .wishlist_content, #footer_search_results") || document.querySelector("#content") || document.body;
        if (countAnchor && countAnchor.isConnected && scope.contains(countAnchor) && now - countScanAt < 3e3) return countAnchor;
        countScanAt = now;
        let best = null, bestScore = -Infinity, bestCount = -1, bestLength = Infinity;
        const consider = node => {
            if (node.closest(OWN_SELECTOR)) return;
            const text = String(node.textContent || "").replace(/\s+/g, " ").trim();
            if (!text || text.length > 160) return;
            const count = readCountFromText(text);
            if (count == null) return;
            const identity = `${node.id || ""} ${typeof node.className === "string" ? node.className : ""}`.toLowerCase();
            if (COUNT_IDENTITY_SKIP.test(identity)) return;
            const score = (COUNT_WISHLIST_LABEL.test(`${identity} ${text}`) ? 1e3 : 0) + (COUNT_TOTAL_LABEL.test(text) ? 100 : 0) + (node.children.length === 0 ? 10 : 0) - text.length / 1e3;
            if (score > bestScore || score === bestScore && count > bestCount || score === bestScore && count === bestCount && text.length < bestLength) {
                best = node;
                bestScore = score;
                bestCount = count;
                bestLength = text.length;
            }
        };
        consider(scope);
        textOwners(scope, consider, 800);
        return best;
    }
    function findCountNode() {
        const scope = rowsHost()?.closest("section");
        if (countAnchor && countAnchor.isConnected && (!scope || scope.contains(countAnchor)) && readCountFromText(countAnchor.textContent) != null) return countAnchor;
        countAnchor = scanCountNode();
        return countAnchor;
    }
    function syncRows() {
        harvest(document);
        observeRows();
        queuePrices();
    }
    let filteredCache = null, filteredAt = 0;
    function isFilteredView() {
        const now = Date.now();
        if (filteredCache !== null && now - filteredAt < 400) return filteredCache;
        filteredAt = now;
        filteredCache = computeFilteredView();
        return filteredCache;
    }
    function invalidateFilteredView() { filteredCache = null; }
    function computeFilteredView() {
        if (lowOnly) return true;
        for (const input of document.querySelectorAll("input:checked")) {
            if (input.name === "viewmode" || !/^(?:radio|checkbox)$/.test(input.type)) continue;
            const value = String(input.value).toLowerCase();
            const unfiltered = input.name === "discount" ? value === "" : [ "", "all", "any" ].includes(value);
            if (!unfiltered) return true;
        }
        for (const input of document.querySelectorAll('input[type="search"], input[name="search"]')) {
            if (!/^(?:radio|checkbox)$/.test(input.type) && input.value.trim()) return true;
        }
        for (const input of document.querySelectorAll('input[type="range"][id^="priceFiltersRange"]')) {
            if (input.max && input.value !== input.max) return true;
        }
        return false;
    }

    const numIdOf = item => item.n || (item.n = Number(item.id));
    const compareWishlistKeys = (a, b) => numIdOf(pendingIds.get(a)) - numIdOf(pendingIds.get(b));

    const scheduleQueuePrices = throttle(() => queuePrices(), 300);
    function queuePrices() {
        const filtered = isFilteredView();
        if (filtered && collecting && !serverWishlistLoaded) return;
        const enqueue = key => {
            if (doneIds.has(key) || pendingIds.has(key)) return;
            const item = wishlistIds.get(key);
            if (item) pendingIds.set(key, item);
        };

        const keys = [ ...wishlistIds.keys() ];
        keys.forEach(enqueue);
        visibleRows.forEach(row => {
            const r = rowRef(row);
            if (r) enqueue(r.key);
        });
        drainPrices();
    }
    let firstBatchDone = false;
    function takeChunk() {
        const chunk = { app: [] };
        const cap = firstBatchDone ? CHUNK_SIZE : FIRST_CHUNK_SIZE;
        const take = key => {
            if (chunk.app.length >= cap) return;
            const item = pendingIds.get(key);
            if (!item) return;
            pendingIds.delete(key);
            doneIds.add(key);
            chunk.app.push(Number(item.id));
        };
        const filtered = isFilteredView();
        visibleRows.forEach(row => {
            const r = rowRef(row);
            if (r) take(r.key);
        });
        const keys = filtered ? [ ...pendingIds.keys() ].sort(compareWishlistKeys) : [ ...pendingIds.keys() ];
        for (const key of keys) {
            if (chunk.app.length >= cap) break;
            take(key);
        }
        return chunk;
    }
    async function drainPrices() {
        if (draining) {
            drainAgain = true;
            return;
        }
        draining = true;
        try {
            do {
                drainAgain = false;
                await Promise.all(Array.from({ length: PIPELINE_LANES }, () => drainLane()));
            } while (drainAgain && pendingIds.size);
        } finally {
            draining = false;
            updateCollectionProgress();
        }
    }
    async function drainLane() {
        while (pendingIds.size) {
            const country = currentCountry;
            const gen = generation;
            const chunk = takeChunk();
            if (!chunk.app.length) return;
            if (country !== currentCountry || gen !== generation) {
                chunk.app.forEach(id => {
                    const key = `app/${id}`;
                    doneIds.delete(key);
                    const item = wishlistIds.get(key);
                    if (item) pendingIds.set(key, item);
                });
                continue;
            }
            if (!firstBatchDone) firstBatchDone = true;
            const useAug = COUNTRIES[country].lowSource === "augmented";
            const augFresh = useAug && chunk.app.every(id => augSettled(prices[`app/${id}`]));
            const needAug = useAug && !augFresh;
            const [ augRaw, steam ] = await Promise.all([
                needAug
                    ? augGate()
                        .then(() => fetchPrices(chunk, country))
                        .then(d => { tightenGap(augTrack, AUG_GAP_MIN, 120); return d; })
                        .catch(err => {
                            if (err && (err.shcKind === "budget" || Number(err.shcStatus) === 429)) return null;
                            relaxGap(augTrack, AUG_GAP_MAX);
                            return null;
                        })
                    : Promise.resolve({}),
                steamGate()
                    .then(() => fetchSteamRegionPrices(chunk, country))
                    .then(d => {
                        if (d) tightenGap(steamTrack, STEAM_GAP_MIN, 80);
                        else relaxGap(steamTrack, STEAM_GAP_MAX);
                        return d;
                    })
            ]);
            if (gen !== generation) continue;
            const ok = steam !== null;
            const aug = augRaw || {};
            const augAsked = needAug && !!augRaw && typeof augRaw === "object";
            const lowsBefore = {};
            chunk.app.forEach(id => {
                const key = `app/${id}`;
                const hit = prices[key];
                if (!hit) return;
                lowsBefore[key] = {};
                LOW_FIELDS.forEach(f => { if (hit[f] != null) lowsBefore[key][f] = hit[f]; });
            });
            mergeRegionPrices(aug, steam);
            // 把缓存里的史低搬回合并结果
            chunk.app.forEach(id => {
                const key = `app/${id}`;
                const cur = aug[key], before = lowsBefore[key];
                if (!cur || !before) return;
                if (cur.noPrice || cur.regionLocked) return;
                LOW_FIELDS.forEach(f => {
                    if (cur[f] == null && before[f] != null) cur[f] = before[f];
                });
                if (cur.prevLow && !prevLowValid(cur)) {
                    cur.prevLow = null;
                    cur.prevForLow = null;
                    cur.prevCheckedAt = 0;
                }
                if (cur.xhhMetaFor && cur.xhhMetaFor !== lowKeyOf(cur)) clearXhhMeta(cur);
            });
            // Aug 响应里完全没有出现的 appid
            if (augAsked && Object.keys(augRaw).length) {
                const askedAt = Date.now();
                chunk.app.forEach(id => {
                    const key = `app/${id}`;
                    const cur = aug[key];
                    if (!cur || key in augRaw) return;
                    cur.augCheckedAt = askedAt;
                });
            }
            const keys = chunk.app.map(id => `app/${id}`);
            if (ok) keys.forEach(key => {
                fetchedKeys.add(key);
                checkedIds.add(key);
            });
            else keys.forEach(key => {
                const tries = (failCount.get(key) || 0) + 1;
                failCount.set(key, tries);
                if (tries >= 2) {
                    checkedIds.add(key);
                    return;
                }
                doneIds.delete(key);
                const item = wishlistIds.get(key);
                if (item) pendingIds.set(key, item);
            });
            const refresh = () => {
                dataVersion++;
                markCacheDirty();
                paintVisibleRows();
                scheduleSummary();
                updateCollectionProgress();
                drawerOnPrices();
            };
            const commit = () => {
                const now = Date.now();
                Object.keys(aug).forEach(key => {
                    const old = prices[key];
                    const next = aug[key];
                    if (old && old.prevLow && !next.prevLow && next.lowest && next.lowest.price) {
                        const bound = old.prevForLow || lowKeyOf(old);
                        if (bound && bound === lowKeyOf(next)) {
                            next.prevLow = old.prevLow;
                            next.prevForLow = bound;
                            if (Number.isFinite(old.prevCheckedAt)) next.prevCheckedAt = old.prevCheckedAt;
                        }
                    }
                    next.savedAt = now;
                    next.newLow = markNewLow(next);
                });
                Object.assign(prices, aug);
                refresh();
            };
            commit();
            if (useAug && augAsked) {
                const promoIds = [];
                chunk.app.forEach(id => {
                    const key = `app/${id}`;
                    const e = aug[key];
                    if (!e || !e.current || !e.lowest || !e.lowest.price) return;
                    if (!(Number(e.current.cut) > 0)) return;
                    if (!isCurrentBelowLowest(e)) return;
                    const at = Number(e.promoCheckedAt) || 0;
                    if (at > 0 && Date.now() - at < LOW_ACTIVE_TTL) return;
                    promoIds.push(id);
                });
                if (promoIds.length) {
                    const promoAt = Date.now();
                    promoIds.forEach(id => {
                        const e = aug[`app/${id}`];
                        if (e) e.promoCheckedAt = promoAt;
                    });
                    augGate()
                        .then(() => fetchPrices({ app: promoIds }, country))
                        .then(d => {
                            if (gen !== generation || !d) return;
                            let changed = false;
                            promoIds.forEach(id => {
                                const key = `app/${id}`;
                                const e = aug[key];
                                const raw = d[key];
                                const lo = raw && raw.lowest;
                                if (!e || !lo || !lo.price) return;
                                e.lowest = lo;
                                e.lowCheckedAt = Date.now();
                                if (Number.isFinite(raw.lowAt)) {
                                    e.lowAt = raw.lowAt;
                                    e.lowAtReal = true;
                                    e.lowOriginAt = raw.lowOriginAt;
                                }
                                e.newLow = markNewLow(e);
                                changed = true;
                            });
                            if (changed) { commit(); }
                        })
                        .catch(() => {});
                }
            }
            queueXhhPrevLows(aug, country, gen);
            if (needAug) {
                attachPackageLows(chunk, country, aug, gen)
                    .then(() => { if (gen === generation) refresh(); })
                    .catch(() => {});
            }
            queueXhhLows(chunk, country, aug, gen, lowsBefore);
        }
    }
    let sumCache = null;
    function summarize() {
        const lowView = !!lowOnly;
        const sig = `${dataVersion}|${wishlistIds.size}|${fetchedKeys.size}|${fxRev}|${fxLive || fxStale ? 1 : 0}${fxTried ? 1 : 0}|${lowView ? 1 : 0}`;
        if (sumCache && sumCache.sig === sig) return sumCache.value;
        let counted = 0, noLow = 0, atLow = 0, newLow = 0, missing = 0;
        let lowSum = 0, curSum = 0, saveSum = 0, lowViewSave = 0;
        const currencies = new Set;
        const lowNative = {}, curNative = {};
        wishlistIds.forEach((_, key) => {
            const info = prices[key];
            if (info && info.noPrice) return;
            const isLow = !!(info && isAtHistoricalLow(info.lowest, info.current));
            if (isLow) atLow++;
            // 「只看史低」时汇总只统计处于史低的游戏，与抽屉显示口径一致
            if (lowView && !isLow) return;
            const lp = info && info.lowest && info.lowest.price;
            const cp = info && info.current && info.current.price;
            if (lp && lp.currency) currencies.add(lp.currency);
            if (cp && cp.currency) currencies.add(cp.currency);
            if (info && info.newLow && !isNoDiscountGame(info)) newLow++;
            if (lp && Number.isFinite(lp.amount)) lowNative[lp.currency] = (lowNative[lp.currency] || 0) + lp.amount;
            const curPrice = cp || lp;
            if (curPrice && Number.isFinite(curPrice.amount)) curNative[curPrice.currency] = (curNative[curPrice.currency] || 0) + curPrice.amount;
            const lowCNY = lp ? toBaseCNY(lp.amount, lp.currency) : null;
            const curCNY = cp ? toBaseCNY(cp.amount, cp.currency) : null;
            if (lowCNY == null && curCNY == null) {
                if (fxLive && fetchedKeys.has(key)) missing++;
                return;
            }
            counted++;
            if (lowCNY != null) lowSum += lowCNY;
            else noLow++;
            if (curCNY != null) {
                curSum += curCNY;
                if (lowCNY != null) saveSum += Math.max(0, curCNY - lowCNY);
            } else {
                curSum += lowCNY;
            }
            // 史低页「可省」：相对原价（regularCents）按史低价买省下的钱，与「史低合计」同源
            if (isLow && cp && cp.currency) {
                const reg = Number(info && info.current && info.current.regularCents);
                if (reg > 0) {
                    const regCNY = toBaseCNY(reg / 100, cp.currency);
                    if (regCNY != null && lowCNY != null) lowViewSave += Math.max(0, regCNY - lowCNY);
                }
            }
        });
        const value = {
            total: wishlistIds.size,
            counted: counted,
            noLow: noLow,
            missing: missing,
            noData: noLow + missing,
            ratesMissing: !(fxLive || fxStale) && fxTried && [...currencies].some(c => c !== "CNY"),
            atLow: atLow,
            newLow: newLow,
            lowSum: lowSum,
            curSum: curSum,
            save: saveSum,
            lowViewSave: lowViewSave,
            currencies: [ ...currencies ],
            lowNative: lowNative,
            curNative: curNative
        };
        sumCache = { sig: sig, value: value };
        return value;
    }
    function rowsHost() {
        const rows = [ ...document.querySelectorAll(ROW_SELECTOR) ].filter(r => !r.closest("#shc-own-drawer"));
        if (!rows.length) return null;
        const tally = new Map;
        rows.forEach(r => {
            const p = r.parentElement;
            if (p) tally.set(p, (tally.get(p) || 0) + 1);
        });
        let best = null, bestN = 0;
        tally.forEach((n, p) => { if (n > bestN) { best = p; bestN = n; } });
        return best && !best.matches(ROW_SELECTOR) ? best : null;
    }
    function outermostFlexLine(anchor) {
        let node = anchor;
        for (let i = 0; i < 5; i++) {
            const parent = node.parentElement;
            if (!parent) break;
            const d = getComputedStyle(parent).display;
            if (d !== "flex" && d !== "inline-flex") break;
            node = parent;
        }
        return node;
    }
    function scrollHostOf(node) {
        let el = node;
        while (el && el !== document.body && el !== document.documentElement) {
            const s = getComputedStyle(el);
            if (/(auto|scroll|overlay)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1) return el;
            el = el.parentElement;
        }
        return null;
    }

    function findDrawerSpacer(host) {
        let el = host;
        while (el && el !== document.body) {
            const ih = Number.parseFloat(el.style && el.style.height || "0");
            if (ih > 1000) return el;
            if (el.id === "StoreTemplate") break;
            el = el.parentElement;
        }
        return null;
    }

    function findDrawerScroller(host) {
        if (drawerScroller && drawerScroller.isConnected) return drawerScroller;
        const byId = document.getElementById("StoreTemplate");
        if (byId && /(auto|scroll|overlay)/.test(getComputedStyle(byId).overflowY)) return (drawerScroller = byId);
        return (drawerScroller = scrollHostOf(host));
    }

    let barPointerDown = false;
    window.addEventListener("pointerdown", () => { barPointerDown = true; }, { capture: true, passive: true });
    const clearBarPointer = () => { barPointerDown = false; };
    window.addEventListener("pointerup", clearBarPointer, { capture: true, passive: true });
    window.addEventListener("pointercancel", clearBarPointer, { capture: true, passive: true });

    function insertSummary(box, host) {
        const scroller = scrollHostOf(host || document.querySelector(ROW_SELECTOR));
        if (!scroller) return false;
        if (barPointerDown && box.isConnected) return true;
        if (box.parentElement !== scroller || scroller.firstElementChild !== box) scroller.insertBefore(box, scroller.firstChild);
        return true;
    }
    let barNode = null;
    function getSummaryBox(cheap = false) {
        const host = rowsHost();
        let box = barNode && barNode.isConnected ? barNode : document.getElementById("shc-wishlist-summary");
        if (box) {
            document.querySelectorAll("#shc-wishlist-summary").forEach(b => {
                if (b !== box) b.remove();
            });
            insertSummary(box, host);
        } else {
            box = document.createElement("div");
            box.id = "shc-wishlist-summary";
            box.className = "shc-summary";
            box.style.visibility = "hidden";
            if (!insertSummary(box, host)) {
                const anchor = cheap ? null : findCountNode();
                const line = anchor ? outermostFlexLine(anchor) : null;
                if (line && line.parentElement) line.parentElement.insertBefore(box, line.nextSibling);
                else {
                    const early = document.querySelector("#StoreTemplate, #wishlist_index_content, .wishlist_content");
                    if (!early) return null;
                    early.insertBefore(box, early.firstChild);
                }
            }
        }
        barNode = box;
        return box;
    }

    const scheduleSummary = debounce(() => {
        renderSummary();
        updateCollectionProgress();
    }, 150);
    function revealBar(box) {
        box.dataset.ready = "1";
        box.style.visibility = "";
    }
    function renderEarlyBar() {
        const box = getSummaryBox(true);
        if (!box) return;
        writeIfChanged(summaryParts(box).stats, `<span class="dim">${T.loadingWishlist}</span>`);
        revealBar(box);
    }
    function placeControls(box) {
        if (countryControls && countryControls.parentNode !== box) box.appendChild(countryControls);
    }
    function summaryBody(box) {
        let body = box.querySelector(":scope > .shc-summary-body");
        if (!body) {
            body = document.createElement("span");
            body.className = "shc-summary-body";
            box.insertBefore(body, box.firstChild);
        }
        return body;
    }
    function summaryParts(box) {
        const body = summaryBody(box);
        let slot = body.querySelector(":scope > .shc-low-slot");
        let stats = body.querySelector(":scope > .shc-summary-stats");
        if (!slot || !stats) {
            body.textContent = "";
            slot = document.createElement("span");
            slot.className = "shc-low-slot";
            stats = document.createElement("span");
            stats.className = "shc-summary-stats";
            body.append(slot, stats);
        }
        return { slot: slot, stats: stats };
    }
    let pendingWrite = null;
    function writeIfChanged(el, html) {
        if (el.innerHTML === html) return;
        const sel = document.getSelection();
        if (sel && !sel.isCollapsed && sel.rangeCount && (el.contains(sel.anchorNode) || el.contains(sel.focusNode))) {
            clearTimeout(pendingWrite);
            pendingWrite = setTimeout(() => writeIfChanged(el, html), 800);
            return;
        }
        el.innerHTML = html;
    }
    let barSurface = "";
    let barSurfaceRow = null;
    function syncBarSurface(box) {
        const row = document.querySelector(ROW_SELECTOR);
        if (!row || row === barSurfaceRow) return;
        barSurfaceRow = row;
        const cs = getComputedStyle(row);
        const color = cs ? cs.backgroundColor : "";
        const image = cs && cs.backgroundImage !== "none" ? cs.backgroundImage : "";
        const solid = color && color !== "transparent" && !/^rgba\([^)]*,\s*0\s*\)$/.test(color);
        if (!solid && !image) {
            if (barSurface === "fallback") return;
            barSurface = "fallback";
            box.style.backgroundColor = "";
            box.style.backgroundImage = "";
            return;
        }
        const key = `${color}|${image}`;
        if (key === barSurface) return;
        barSurface = key;
        box.style.backgroundColor = solid ? color : "";
        box.style.backgroundImage = image;
    }
    const SALE_URL = "https://partner.steamgames.com/doc/marketing/upcoming_events?l=schinese";
    const SALE_VERSION = 6;
    const SALE_KEY = `steamHistorySalesV${SALE_VERSION}_${IS_ZH ? "zh" : "en"}`;
    const SALE_TTL = CACHE_TTL.sales;
    const SALE_FAIL_TTL = CACHE_TTL.salesFail;
    const SEASON_LABELS = { "冬季": T.winter, "春季": T.spring, "夏日": T.summer, "夏季": T.summer, "秋季": T.autumn };
    const PT_FORMAT = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
    });
    function pacificSaleMs(year, month, day) {
        const utc = Date.UTC(year, month - 1, day, 10);
        const parts = {};
        PT_FORMAT.formatToParts(utc).forEach(part => parts[part.type] = part.value);
        const localAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
        return utc + utc - localAsUtc;
    }
    function salesFromSteamworks(html) {
        const out = [];
        let doc;
        try {
            doc = (new DOMParser).parseFromString(html || "", "text/html");
        } catch {
            return out;
        }
        doc.querySelectorAll(".documentation_bbcode h2.bb_subsection").forEach(heading => {
            const title = heading.querySelector("strong");
            const season = title && (title.textContent || "").match(/(冬季|春季|夏日|夏季|秋季)特卖/);
            if (!season) return;
            const m = (heading.textContent || "").replace(/\s+/g, " ").match(/(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日\s*[-—–]\s*(?:(\d{4})\s*年\s*)?(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
            if (!m) return;
            const endMs = pacificSaleMs(+m[4] || +m[1], +m[5], +m[6]);
            if (endMs <= Date.now()) return;
            out.push({
                label: SEASON_LABELS[season[1]],
                startMs: pacificSaleMs(+m[1], +m[2], +m[3]),
                endMs: endMs
            });
        });
        return out;
    }
    function cachedSales() {
        const hit = store.read(SALE_KEY, v => v && v.ok ? SALE_TTL : SALE_FAIL_TTL);
        return hit && Array.isArray(hit.sales) ? hit.sales.filter(s => s.endMs > Date.now()) : [];
    }
    let salesPromise = null;
    function loadSales() {
        if (salesPromise) return salesPromise;
        const cached = cachedSales();
        if (cached.length) return Promise.resolve(cached);
        const finish = (sales, ok) => {
            store.write(SALE_KEY, { sales: sales, ok: ok });
            return sales;
        };
        salesPromise = request({ url: SALE_URL }).then(html => finish(salesFromSteamworks(html), true)).catch(() => {
            salesPromise = null;
            return finish([], false);
        });
        return salesPromise;
    }
    function pickSale(sales) {
        const now = Date.now();
        const live = sales.filter(s => s.startMs <= now && s.endMs > now).sort((a, b) => b.startMs - a.startMs);
        const next = sales.filter(s => s.startMs > now).sort((a, b) => a.startMs - b.startMs);
        return live[0] || next[0] || null;
    }
    let currentSale = null;
    let saleTimer = null;
    let discountTimer = null;
    let discountPlaceTimer = null;
    let cdNodes = null;
    let cdSignature = "";
    const EN_SALE_DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
    function formatSaleDate(ms) {
        const d = new Date(ms);
        return IS_ZH ? `${d.getUTCMonth() + 1}月${d.getUTCDate()}日` : EN_SALE_DATE.format(d);
    }
    function writeText(node, value) {
        if (node && node.nodeValue !== value) node.nodeValue = value;
    }
    const saleIsLive = (sale, now) => sale.startMs <= now && sale.endMs > now;
    function buildCountdown(sale, now) {
        countdownEl.textContent = "";
        const add = (cls, text) => {
            const span = document.createElement("span");
            span.className = cls;
            span.textContent = text;
            if (countdownEl.childNodes.length) countdownEl.appendChild(document.createTextNode(" "));
            countdownEl.appendChild(span);
            return span;
        };
        const num = unit => {
            const group = add("shc-cd-part", "");
            const b = document.createElement("b");
            b.className = "shc-cd-num";
            const suffix = document.createElement("span");
            suffix.className = "shc-cd-unit";
            suffix.textContent = unit;
            group.append(b, suffix);
            return b.appendChild(document.createTextNode(""));
        };
        cdSignature = `${sale.label}|${sale.startMs}|${sale.endMs}`;
        add("shc-cd-name", sale.label);
        add("shc-cd-date", `${formatSaleDate(sale.startMs)} — ${formatSaleDate(sale.endMs)}`);
        cdNodes = { state: add("shc-cd-state", saleIsLive(sale, now) ? T.endsIn : T.startsIn).firstChild };
        cdNodes.days = num(T.days);
        cdNodes.hours = num(T.hours);
        cdNodes.mins = num(T.minutes);
    }
    function paintCountdown() {
        if (!countdownEl) return;
        const now = Date.now();
        const sale = currentSale;
        if (!sale || sale.endMs <= now) {
            if (countdownEl.style.display !== "none") countdownEl.style.display = "none";
            return;
        }
        if (cdSignature !== `${sale.label}|${sale.startMs}|${sale.endMs}`) buildCountdown(sale, now);
        const live = saleIsLive(sale, now);
        const left = Math.floor(((live ? sale.endMs : sale.startMs) - now) / 6e4);
        writeText(cdNodes.state, live ? T.endsIn : T.startsIn);
        writeText(cdNodes.days, String(Math.floor(left / 1440)).padStart(2, "0"));
        writeText(cdNodes.hours, String(Math.floor(left % 1440 / 60)).padStart(2, "0"));
        writeText(cdNodes.mins, String(left % 60).padStart(2, "0"));
        const title = T.saleTitle(sale, sale.startMs, sale.endMs);
        if (countdownEl.title !== title) countdownEl.title = title;
        if (countdownEl.style.display === "none") countdownEl.style.display = "";
    }
    function refreshSale() {
        return loadSales().then(sales => {
            currentSale = pickSale(sales);
            paintCountdown();
        });
    }
    function tickCountdown() {
        if (currentSale && currentSale.endMs <= Date.now()) {
            currentSale = null;
            salesPromise = null;
            GM_setValue(SALE_KEY, null);
            refreshSale();
        }
        paintCountdown();
    }
    function stopTimers() {
        if (saleTimer) { clearInterval(saleTimer); saleTimer = null; }
        if (discountTimer) { clearInterval(discountTimer); discountTimer = null; }
        if (discountPlaceTimer) { clearInterval(discountPlaceTimer); discountPlaceTimer = null; }
    }
    function startCountdown() {
        if (window.requestIdleCallback) window.requestIdleCallback(() => refreshSale(), { timeout: 2000 });
        else setTimeout(refreshSale, 300);
        updateDiscountTimes();
        if (document.hidden) return;
        if (!saleTimer) saleTimer = setInterval(tickCountdown, 2e4);

        if (!discountTimer) discountTimer = setInterval(tickDiscountTexts, 1e3);
        if (!discountPlaceTimer) discountPlaceTimer = setInterval(updateDiscountTimes, 3e3);
    }
    let lowFilterStyle = null;
    let anchorVariants = 1;
    const lowIdSet = new Set();
    let lowSetVersion = 0;
    let lowMarkedVersion = -1;
    function rowAppId(row) {
        const attr = row.getAttribute("data-appid");
        if (attr) return attr;
        const link = rowLink(row);
        const r = link && keyOfHref(link.href);
        return r ? r.id : null;
    }
    function markRowLow(row, knownId) {
        if (!lowOnly) return "";
        const id = knownId === undefined ? rowAppId(row) : knownId;
        if (id == null) return row._shcLowMark || "";
        const mark = lowIdSet.has(id) ? "1" : "0";
        row._shcLowMark = mark;
        row._shcLowId = id;
        if (row.getAttribute("data-shc-low") !== mark) row.setAttribute("data-shc-low", mark);
        return mark;
    }
    function markAllRowsLow() {
        if (!lowOnly || lowMarkedVersion === lowSetVersion) return;
        lowMarkedVersion = lowSetVersion;
        document.querySelectorAll(ROW_SELECTOR).forEach(row => markRowLow(row));
    }
    const DRAWER_PAGE = 40;
    const DRAWER_BATCH = 50;
    const DRAWER_BUDGET_MS = 6;
    let drawerLastAlignAt = 0;
    let drawerQueue = [];
    let drawerQueued = new Set();
    let drawerQueueTimer = 0;
    let drawerLastIds = [];
    const TAG_TABLE_KEY = "steamTagTable";
    const TAG_TABLE_TTL = CACHE_TTL.tags;
    const DRAWER_DATA_TTL = CACHE_TTL.rowData;

    let drawerEl = null;
    let drawerScroll = null;
    let drawerList = null;
    let drawerMore = null;
    let drawerRows = new Map;
    let drawerRendered = 0;
    let drawerKeySig = "";
    let drawerGen = 0;
    let drawerNativeHost = null;
    let drawerOwnMode = true;
    let drawerMountFails = 0;
    let drawerScrollBound = false;

    let drawerSpacer = null;
    let drawerScroller = null;
    let drawerSpacerGeom = null;
    const drawerData = new Map;
    let drawerDataCountry = "";
    let prefetchSig = "";
    let nativeTplPlain = null;
    let nativeTplCut = null;
    let nativeCartBtnProto = null;
    let nativeIndex = null;
    let nativeIndexAt = 0;
    let nativeLookOk = true;
    let nativeSaneProbed = false;
    let tagTable = null;
    let tagTablePending = null;

    function syncLowOnly() {
        const ownMode = lowOnly && drawerOwnMode;
        if (ownMode) {
            lowMarkedVersion = -1;
        } else if (lowOnly) {
            try {
                if (!lowFilterStyle) {
                    const parent = (styleNode && styleNode.parentNode) || document.head || document.documentElement;
                    if (parent) {
                        lowFilterStyle = document.createElement("style");
                        parent.insertBefore(lowFilterStyle, styleNode ? styleNode.nextSibling : null);
                    }
                }
                const nextIds = new Set();
                for (const { key, id } of wishlistIds.values()) {
                    const info = prices[key];
                    if (!info || !isAtHistoricalLow(info.lowest, info.current)) continue;
                    nextIds.add(id);
                }
                let changed = nextIds.size !== lowIdSet.size;
                if (!changed) for (const id of nextIds) if (!lowIdSet.has(id)) { changed = true; break; }
                if (changed) {
                    lowIdSet.clear();
                    nextIds.forEach(id => lowIdSet.add(id));
                    lowSetVersion++;
                }

                const anchors = [];
                const anchorOf = id => anchorVariants > 1
                    ? [ `a[href*="/app/${id}/"]`, `a[href$="/app/${id}"]`, `a[href*="/app/${id}?"]`, `a[href*="/app/${id}#"]` ]
                    : [ `a[href*="/app/${id}/"]` ];

                const anchored = new Set();
                for (const row of document.querySelectorAll(ROW_SELECTOR)) {
                    if (anchors.length >= 160) break;
                    const id = rowAppId(row);
                    if (id == null || !lowIdSet.has(id) || anchored.has(id)) continue;
                    anchored.add(id);
                    anchors.push(...anchorOf(id));
                }
                const rules = [ `body.shc-low-only :is(${ROW_SELECTOR})[data-shc-low="0"] { display: none !important; }` ];
                if (anchors.length) {
                    rules.push(`body.shc-low-only :is(${ROW_SELECTOR}):not([data-shc-low]):not(:has(${anchors.join(",")})) { display: none !important; }`);
                }
                const rule = rules.join("\n");
                if (lowFilterStyle && lowFilterStyle.textContent !== rule) lowFilterStyle.textContent = rule;

                markAllRowsLow();
                if (anchorVariants === 1 && lowIdSet.size) {
                    for (const row of document.querySelectorAll(ROW_SELECTOR)) {
                        const id = rowAppId(row);
                        if (id == null || !lowIdSet.has(id)) continue;
                        if (row.getAttribute("data-shc-low") === "1") continue;
                        if (row.matches(`:has(a[href*="/app/${id}/"])`)) continue;
                        anchorVariants = 4;
                        return syncLowOnly();
                    }
                }
            } catch (e) {
            }
        } else if (lowMarkedVersion !== -1) {
            lowMarkedVersion = -1;
        }
        document.body.classList.toggle("shc-low-only", lowOnly);
        const host = rowsHost();
        if (!host) return null;
        if (!host.id) host.id = "shc-low-drawer";
        host.classList.toggle("shc-low-drawer-open", lowOnly);
        return host;
    }

    function handleExternalRecords(records) {
        for (let i = 0; i < records.length; i++) {
            const r = records[i];
            const target = r.target;
            const el = target && target.nodeType === 1 ? target : target && target.parentElement;
            const row = el && el.closest ? el.closest(ROW_SELECTOR) : null;
            if (row && lowOnly && r.type !== "characterData") markRowLow(row);
            if (r.type !== "childList") continue;
            const added = r.addedNodes;
            for (let j = 0; j < added.length; j++) {
                const node = added[j];
                const nodeEl = node.nodeType === 1 ? node : node.parentElement;
                const owner = nodeEl && nodeEl.closest ? nodeEl.closest(ROW_SELECTOR) : null;
                if (owner) addDirtyRow(owner);
                if (!lowOnly || node.nodeType !== 1) continue;
                if (node.matches(ROW_SELECTOR)) paintRow(node);
                else node.querySelectorAll(ROW_SELECTOR).forEach(paintRow);
            }
            const removed = r.removedNodes;
            for (let j = 0; j < removed.length; j++) {
                const node = removed[j];
                const nodeEl = node.nodeType === 1 ? node : node.parentElement;
                const owner = nodeEl && nodeEl.closest ? nodeEl.closest(ROW_SELECTOR) : null;
                if (owner) addDirtyRow(owner);
            }
        }
        if (!lowOnly) return;
        const now = performance.now();
        if (now - lastLowSyncAt < 250) return;
        lastLowSyncAt = now;
        const host = cachedRowsHost();
        if (host && !host.classList.contains("shc-low-drawer-open")) syncLowOnly();
    }
    function restoreNativeLowCount() {
        if (nativeLowCountNode && nativeLowCountNode.isConnected) {
            if (nativeLowCountNode.textContent !== nativeLowCountText) nativeLowCountNode.textContent = nativeLowCountText;
        }
        nativeLowCountNode = null;
        nativeLowCountText = "";
    }
    let nativeLowCountApplied = null;
    function syncNativeLowCount(count) {
        if (!lowOnly) {
            nativeLowCountApplied = null;
            return restoreNativeLowCount();
        }
        if (nativeLowCountApplied === count && nativeLowCountNode && nativeLowCountNode.isConnected) return;
        let node = findCountNode();
        if (node && node.children.length) {
            let leaf = null;
            textOwners(node, el => {
                if (el.children.length || readCountFromText(el.textContent) == null) return;
                if (!leaf || el.textContent.length < leaf.textContent.length) leaf = el;
            });
            node = leaf;
        }
        if (!node) return restoreNativeLowCount();
        if (nativeLowCountNode !== node) {
            restoreNativeLowCount();
            nativeLowCountNode = node;
            nativeLowCountText = node.textContent;
        }
        const text = nativeLowCountText.replace(/[\d][\d,.]*/, String(count));
        if (node.textContent !== text) node.textContent = text;
        nativeLowCountApplied = count;
    }

    let lowToggleNode = null;
    let lowToggleFromTemplate = false;
    function findSteamMenuTemplate() {
        if (!steamMenuTemplate || !steamMenuTemplate.isConnected) {
            steamMenuTemplate = [...document.querySelectorAll("#StoreTemplate button[aria-expanded]")].find(button =>
                !button.closest(OWN_SELECTOR) && button.firstElementChild && button.querySelector('svg[viewBox="0 0 12 12"]')
            ) || null;
        }
        return steamMenuTemplate;
    }
    function buildLowToggle() {
        const tpl = findSteamMenuTemplate();
        lowToggleFromTemplate = !!tpl;
        const button = tpl ? tpl.cloneNode(true) : document.createElement("button");
        button.classList.add("shc-low-toggle");
        button.setAttribute("type", "button");
        if (tpl) {
            const label = button.firstElementChild;
            [...label.childNodes].forEach(node => { if (node.nodeType === 3) node.remove(); });
        } else {
            button.innerHTML = '<span></span><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" fill="none" role="presentation"><path fill="currentColor" fill-rule="evenodd" clip-rule="evenodd" d="M5.81026 6.36084L8.50899 3.66211L9.6875 4.84062L5.81026 8.71786L1.93302 4.84062L3.11153 3.66211L5.81026 6.36084Z"></path></svg>';
        }
        button.addEventListener("click", event => {
            event.preventDefault();
            event.stopPropagation();
            toggleLowOnlyDrawer();
        });
        return button;
    }
    function syncLowToggle(slot, text, expanded, controls, title) {
        if (lowToggleNode && !lowToggleFromTemplate && findSteamMenuTemplate()) {
            lowToggleNode.remove();
            lowToggleNode = null;
        }
        if (!lowToggleNode) lowToggleNode = buildLowToggle();
        if (lowToggleNode.parentNode !== slot) slot.insertBefore(lowToggleNode, slot.firstChild);
        const label = lowToggleNode.firstElementChild || lowToggleNode;
        let textNode = null;
        for (const n of label.childNodes) {
            if (n.nodeType === 3) { textNode = n; break; }
        }
        if (!textNode) {
            textNode = document.createTextNode("");
            label.insertBefore(textNode, label.firstChild);
        }
        if (textNode.nodeValue !== text) textNode.nodeValue = text;
        const expandedText = String(expanded);
        if (lowToggleNode.getAttribute("aria-expanded") !== expandedText) lowToggleNode.setAttribute("aria-expanded", expandedText);
        if (lowToggleNode.getAttribute("aria-controls") !== controls) lowToggleNode.setAttribute("aria-controls", controls);
        if (lowToggleNode.title !== title) lowToggleNode.title = title;
        lowToggleNode.classList.toggle(STEAM_MENU_ACTIVE_CLASS, expanded);
    }
    function removeLowToggle() {
        if (lowToggleNode && lowToggleNode.isConnected) lowToggleNode.remove();
    }
    function repaintRowsAfterToggle() {
        const pass = () => {
            observeRows();
            const vh = window.innerHeight || document.documentElement.clientHeight || 0;
            const near = [];
            for (const row of document.querySelectorAll(ROW_SELECTOR)) {
                const rect = row.getBoundingClientRect();
                if (rect.bottom >= -300 && rect.top <= vh + 300) near.push(row);
            }
            near.forEach(paintRow);
        };
        pass();
        [150, 400, 800, 1500].forEach(ms => setTimeout(pass, ms));
    }
    let lowToggleVerify = 0;
    function verifyLowOnly(attempt = 0) {
        clearTimeout(lowToggleVerify);
        lowToggleVerify = setTimeout(() => {
            if (document.body.classList.contains("shc-low-only") === lowOnly) return;
            if (attempt >= 3) return;
            syncLowOnly();
            renderSummary();
            verifyLowOnly(attempt + 1);
        }, 220);
    }

    function loadTagTable() {
        if (tagTable) return Promise.resolve(tagTable);
        if (tagTablePending) return tagTablePending;
        const cached = store.read(TAG_TABLE_KEY, TAG_TABLE_TTL);
        if (cached) { tagTable = cached; return Promise.resolve(tagTable); }
        tagTablePending = getJSON({
            url: `https://store.steampowered.com/tagdata/populartags/${IS_ZH ? "schinese" : "english"}`,
            headers: { Accept: "application/json" },
            timeout: 15e3
        }).then(list => {
            const map = {};
            (Array.isArray(list) ? list : []).forEach(t => {
                if (t && t.tagid != null && t.name) map[String(t.tagid)] = String(t.name);
            });
            tagTable = map;
            tagTablePending = null;
            try { store.write(TAG_TABLE_KEY, map); } catch (_) {}
            return map;
        }).catch(() => {
            tagTable = {};
            tagTablePending = null;
            return tagTable;
        });
        return tagTablePending;
    }

    const ROW_DATA_VERSION = 5;
    const rowDataKeyOf = country => `steamRowDataV${ROW_DATA_VERSION}_${String(country).toUpperCase()}_${IS_ZH ? "zh" : "en"}`;
    let rowDataBucket = null, rowDataBucketKey = "", rowDataDirty = false;
    function rowDataStore(country) {
        const key = rowDataKeyOf(country);
        if (rowDataBucket && rowDataBucketKey === key) return rowDataBucket;
        if (rowDataDirty) writeRowDataNow();
        const entry = store.readEntry(key);
        rowDataBucket = entry && entry.value && typeof entry.value === "object" ? entry.value : {};
        rowDataBucketKey = key;
        return rowDataBucket;
    }
    function writeRowData(appid, shaped, country) {
        const native = nativeStoreCountry();
        if (country && String(country).toLowerCase() !== native) return;
        const bucket = rowDataStore(native);
        bucket[String(appid)] = Object.assign({ t: Date.now() }, shaped);
        rowDataDirty = true;
        flushRowData();
    }
    function writeRowDataNow() {
        if (cacheWiped) return;
        if (!rowDataDirty || !rowDataBucketKey) return;
        rowDataDirty = false;
        try { store.write(rowDataBucketKey, rowDataBucket); } catch (_) {}
    }
    const flushRowData = debounce(writeRowDataNow, 1500);
    function readCachedDrawerData(appid) {
        const hit = rowDataStore(nativeStoreCountry())[String(appid)];
        if (!hit || hit.v !== ROW_DATA_VERSION) return null;
        return Date.now() - (hit.t || 0) < DRAWER_DATA_TTL ? hit : null;
    }
    function shapeRowData(it, appid) {
        const assets = it.assets || {};
        const fmt = assets.asset_url_format || "";
        const file = assets.header || "header.jpg";

        const cover = fmt
            ? `https://shared.st.dl.eccdnx.com/store_item_assets/${fmt.replace("${FILENAME}", file)}`
            : `https://cdn.cloudflare.steamstatic.com/steam/apps/${appid}/header.jpg`;
        const rel = it.release && it.release.steam_release_date;
        const rev = it.reviews && (it.reviews.summary_filtered || it.reviews.summary_language_specific);
        const po = it.best_purchase_option || {};

        const reviewCount = rev ? Number(rev.review_count) || 0 : 0;
        const rawLabel = (rev && rev.review_score_label) || "";
        const noReview = !rev || reviewCount <= 0 || /无用户评测|暂无评测|No user reviews/i.test(rawLabel);
        const tags = (Array.isArray(it.tags) ? it.tags : [])
            .filter(t => t && t.tagid != null)
            .sort((a, b) => (Number(b.weight) || 0) - (Number(a.weight) || 0))
            .slice(0, 5)
            .map(t => tagTable && tagTable[String(t.tagid)])
            .filter(Boolean);
        return {
            appid: String(appid),
            name: it.name || "",
            cover: cover,
            release: rel ? Number(rel) : null,
            reviewLabel: noReview ? "" : rawLabel,
            reviewTitle: noReview ? ""
                : (IS_ZH
                    ? `此游戏的 ${rev.review_count} 篇用户评测中有 ${rev.percent_positive}% 为好评。`
                    : `${rev.percent_positive}% of the ${rev.review_count} user reviews for this game are positive.`),
            tags: tags,
            priceText: po.formatted_final_price || "",
            origPriceText: po.formatted_original_price || "",
            packageid: Number(po.packageid) > 0 ? Number(po.packageid) : null,
            bundleid: Number(po.bundleid) > 0 ? Number(po.bundleid) : null,
            v: ROW_DATA_VERSION,
            cut: Number(po.discount_pct) > 0 ? Number(po.discount_pct) : 0,
            added: null,
            free: !!it.is_free,
            comingSoon: !!it.is_coming_soon,
            buyable: !!po && !it.is_free && Number(po.final_price_in_cents) > 0
                && (Number(po.packageid) > 0 || Number(po.bundleid) > 0),
            slug: it.store_url_path || `app/${appid}`
        };
    }
    function fetchDrawerData(appids, gen) {
        const country = nativeStoreCountry().toUpperCase();

        if (drawerDataCountry && drawerDataCountry !== country) {
            drawerData.clear();
            prefetchSig = "";
        }
        drawerDataCountry = country;
        const need = appids.filter(id => !drawerData.has(id));
        if (!need.length) return Promise.resolve();
        const chunks = [];
        for (let i = 0; i < need.length; i += DRAWER_BATCH) chunks.push(need.slice(i, i + DRAWER_BATCH));
        return loadTagTable().then(() => mapPool(chunks, async chunk => {
            const input = {
                ids: chunk.map(appid => ({ appid: Number(appid) })),
                context: { language: IS_ZH ? "schinese" : "english", country_code: country },
                data_request: {
                    include_basic_info: true, include_reviews: true, include_release: true,
                    include_tag_count: true, include_assets: true, include_all_purchase_options: true
                }
            };
            try {
                const d = await getJSON({
                    url: STEAM_GETITEMS + "?input_json=" + encodeURIComponent(JSON.stringify(input)),
                    headers: { Accept: "application/json" },
                    timeout: 20e3
                });

                if (country !== nativeStoreCountry().toUpperCase()) return;

                ((d.response || {}).store_items || []).forEach(it => {
                    if (!it || it.id == null) return;
                    const id = String(it.id);
                    const shaped = shapeRowData(it, id);
                    drawerData.set(id, shaped);
                    writeRowData(id, shaped, country);
                });
            } catch (_) {  }
        }, 3));
    }

    const T_RELEASE_LABEL = IS_ZH ? "发行日期" : "Release Date";
    const T_ADDED_LABEL = IS_ZH ? "添加时间" : "Added";

    const T_CART = IS_ZH ? "添加到购物车" : "Add to cart";
    const T_IN_CART = IS_ZH ? "在购物车中" : "In cart";
    const T_OPEN_STORE = IS_ZH ? "打开商店页" : "Open store page";
    const T_REMOVE = IS_ZH ? "移除" : "Remove";
    const fmtDate = sec => sec
        ? new Date(sec * 1000).toLocaleDateString(IS_ZH ? "zh-CN" : "en-US", { year: "numeric", month: "long", day: "numeric" })
        : "";

    const drawerCartState = new Map;
    const el = (tag, cls, text) => {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text != null) node.textContent = text;
        return node;
    };
    function renderDrawerRowOwn(d) {
        const info = prices[`app/${d.appid}`] || null;
        const url = `https://store.steampowered.com/app/${d.appid}/`;
        const row = el("div", "shc-low-row");
        row.setAttribute("data-shc-low-id", d.appid);
        const inner = el("div", "shc-row-inner");

        const capsule = el("a", "shc-row-capsule");
        capsule.href = url;
        capsule.target = "_blank";
        capsule.rel = "noopener";
        const img = el("img");
        img.src = d.cover || `https://cdn.cloudflare.steamstatic.com/steam/apps/${d.appid}/header.jpg`;
        img.alt = "";
        img.loading = "lazy";
        capsule.appendChild(img);

        const body = el("div", "shc-row-body");
        const title = el("a", "shc-row-title", d.name || `App ${d.appid}`);
        title.href = url;
        title.target = "_blank";
        title.rel = "noopener";
        body.appendChild(title);

        const meta = el("div", "shc-row-meta");
        if (d.reviewLabel) {
            const rev = el("span", "shc-row-review", d.reviewLabel);
            if (d.reviewTitle) rev.title = d.reviewTitle;
            meta.appendChild(rev);
        }
        const kv = (label, value) => {
            if (!value) return;
            const wrap = el("span", "shc-row-kv");
            wrap.appendChild(el("span", "k", label));
            wrap.appendChild(el("span", "v", value));
            meta.appendChild(wrap);
        };
        kv(T_RELEASE_LABEL, fmtDate(d.release));
        kv(T_ADDED_LABEL, fmtDate(d.added));
        if (meta.childNodes.length) body.appendChild(meta);

        if (d.tags && d.tags.length) {
            const tags = el("div", "shc-row-tags");
            d.tags.forEach(name => tags.appendChild(el("span", "shc-row-tag", name)));
            body.appendChild(tags);
        }

        const side = el("div", "shc-row-side");
        if (info) {
            const state = info.regionLocked ? "locked" : "price";
            const price = createPriceElement(info, state, false);
            price.dataset.sig = state === "price" ? priceSignature(info) : state;
            price.dataset.layoutVersion = String(priceLayoutVersion);
            price.classList.add("side");
            side.appendChild(price);
            const cur = info.current || (info.regionLocked ? info : null);
            const end = cur && Number(cur.discountEndsAt);
            if (Number(cur && cur.cut) > 0 && Number.isFinite(end) && end > Date.now()) {
                const cd = el("div", "shc-discount-time shc-row-countdown");
                cd.dataset.end = String(end);
                paintDiscountTime(cd);
                side.appendChild(cd);
            }
        }
        const actions = el("div", "shc-row-actions");
        const cartState = drawerCartState.get(d.appid);
        const cartBtn = el("button", "shc-row-btn shc-row-cart", cartState === "in" ? T_IN_CART : T_CART);
        cartBtn.type = "button";
        cartBtn.dataset.shcAct = cartState === "fail" ? "store" : "cart";
        if (cartState === "fail") cartBtn.textContent = T_OPEN_STORE;
        if (cartState === "in") cartBtn.classList.add("in");
        actions.appendChild(cartBtn);
        if (typeof window.RemoveFromWishlist === "function") {
            const rm = el("button", "shc-row-btn shc-row-remove", T_REMOVE);
            rm.type = "button";
            rm.dataset.shcAct = "remove";
            actions.appendChild(rm);
        }
        side.appendChild(actions);

        inner.append(capsule, body, side);
        row.appendChild(inner);
        return row;
    }

    const RE_LABEL_END = /[:：]\s*$/;
    const RE_RELEASE = /发行日期|release\s*date/i;
    const RE_REVIEW = /评测|review/i;
    const RE_CATEGORY = /类别|categor/i;
    const RE_TAGS = /标签|\btags?\b/i;
    const RE_ADDED = /添加时间|\badded\b/i;
    const RE_CART = /购物车|\bcart\b/i;
    const RE_REMOVE = /移除|\bremove\b/i;
    const RE_IN_CART = /在购物车|已在购物车|查看购物车|in\s*cart/i;
    const RE_PRICE = /[¥$€£₽]\s?[\d.,]+|\d+[.,]\d{2}/;
    const RE_PCT = /^-\s*\d+\s*%$|^\d+\s*%\s*off$/i;
    const CONTROL_SEL = 'button, [role="button"], input';
    const looksLikePrice = s => RE_PRICE.test(s || "");
    const nativeRows = () => [ ...document.querySelectorAll(ROW_SELECTOR) ].filter(r => !r.closest("#shc-own-drawer"));
    const isDragHandle = n => {
        if (!n || !n.querySelector) return false;
        if (n.matches && n.matches("[data-rfd-drag-handle-draggable-id]")) return true;
        return !!n.querySelector('img[src^="data:"]');
    };

    const liveOf = new WeakMap();
    const propsOf = new WeakMap();

    function pairWithLive(live, clone) {
        const walk = (l, c) => {
            if (!l || !c) return;
            liveOf.set(c, l);
            const ln = l.childNodes, cn = c.childNodes;
            if (ln.length !== cn.length) return;
            for (let i = 0; i < ln.length; i++) walk(ln[i], cn[i]);
        };
        walk(live, clone);
    }
    function reactProps(el) {
        if (!el) return null;
        for (const k in el) {
            if (k.indexOf("__reactProps$") === 0 || k.indexOf("__reactEventHandlers$") === 0) {
                const p = el[k];
                if (p && typeof p === "object") return p;
            }
        }
        return null;
    }

    function setBtnText(btn, text) {
        const spans = btn.querySelectorAll("span");
        if (spans.length) { spans[spans.length - 1].textContent = text; return; }
        const walker = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
        let node, last = null;
        while ((node = walker.nextNode())) last = node;
        if (last) last.nodeValue = text;
        else btn.appendChild(document.createTextNode(text));
    }

    function sanitizeNativeClone(root) {
        root.querySelectorAll(".shc-price, .shc-release-discount-time, .shc-discount-time, .shc-row-countdown")
            .forEach(n => n.remove());
        root.classList.remove("shc-mobile-price-card");
        root.querySelectorAll(".shc-mobile-price-card").forEach(n => n.classList.remove("shc-mobile-price-card"));
        const KILL = /^(data-index|data-shc.*|data-spc.*|data-rfd.*|id|aria-describedby|draggable)$/;
        [ root, ...root.querySelectorAll("*") ].forEach(n => {
            [ ...n.attributes ].forEach(a => { if (KILL.test(a.name)) n.removeAttribute(a.name); });
            const st = n.getAttribute("style");
            if (!st) return;
            if (/(transform|translate|top\s*:|left\s*:|right\s*:|bottom\s*:|position\s*:|height\s*:|width\s*:|padding-bottom)/i.test(st)) {
                const keep = st.split(";").map(s => s.trim()).filter(s => s.startsWith("--"));
                if (keep.length) n.setAttribute("style", keep.join("; "));
                else n.removeAttribute("style");
            }
        });
    }

    function nativeRowFor(appid, force) {
        if (force || !nativeIndex || Date.now() - nativeIndexAt > 3000) {
            nativeIndex = new Map;
            nativeRows().forEach(r => {
                const a = r.querySelector('a[href*="/app/"]');
                const m = a && /\/app\/(\d+)/.exec(a.getAttribute("href") || "");
                if (m && !nativeIndex.has(m[1])) nativeIndex.set(m[1], r);
            });
            nativeIndexAt = Date.now();
        }
        return nativeIndex.get(String(appid)) || null;
    }

    function captureNativeTemplates() {
        if (!nativeLookOk) return;
        const pick = { cut: null, plain: null, cutBare: null, plainBare: null };
        for (const src of nativeRows()) {
            const clone = src.cloneNode(true);
            sanitizeNativeClone(clone);
            const links = [ ...clone.querySelectorAll('a[href*="/app/"]') ];
            const hasCover = links.some(a => a.querySelector("img"));
            const hasTitle = links.some(a => !a.querySelector("img") && a.textContent.trim() && !looksLikePrice(a.textContent));
            if (!hasCover || !hasTitle) continue;
            const priceLink = links.find(a => !a.querySelector("img") && looksLikePrice(a.textContent)) || null;
            const hasPct = !!(priceLink && [ ...priceLink.querySelectorAll("*") ]
                .some(n => !n.children.length && RE_PCT.test((n.textContent || "").trim())));
            const hasCart = [ ...clone.querySelectorAll("button") ].some(b => RE_CART.test(b.textContent || ""));

            if (hasCart && !nativeCartBtnProto) {
                const srcBtn = [ ...src.querySelectorAll("button") ].find(b => RE_CART.test(b.textContent || ""));
                const wrap = srcBtn && srcBtn.parentElement;
                if (wrap && wrap !== src) {
                    nativeCartBtnProto = wrap.cloneNode(true);
                    sanitizeNativeClone(nativeCartBtnProto);
                }
            }
            const key = (hasPct ? "cut" : "plain") + (hasCart ? "" : "Bare");
            if (!pick[key]) pick[key] = clone;
            if (pick.cut && pick.plain) break;
        }
        nativeTplCut = pick.cut || pick.cutBare;
        nativeTplPlain = pick.plain || pick.plainBare;
    }
    function nativeTemplateFor(cut) {
        if (!nativeTplCut && !nativeTplPlain) captureNativeTemplates();
        return cut > 0 ? (nativeTplCut || nativeTplPlain) : (nativeTplPlain || nativeTplCut);
    }

    function fillNativeTags(lab, d) {
        const box = lab.parentElement;
        if (!box) return;
        const proto = box.querySelector("button");
        const cls = proto ? proto.className : "";
        [ ...box.children ].forEach(c => { if (c !== lab) c.remove(); });
        if (!d.tags || !d.tags.length) {
            const wrap = box.parentElement && box.parentElement.children.length === 1 ? box.parentElement : box;
            wrap.remove();
            return;
        }
        d.tags.forEach(name => {
            const b = document.createElement("button");
            if (cls) b.className = cls;
            b.type = "button";
            b.textContent = name;
            decorateTagChip(b);
            box.appendChild(b);
        });
    }

    function decorateTagChip(chip) {
        if (!chip || chip.dataset.shcTagDeco === "1") return;
        chip.dataset.shcTagDeco = "1";
        chip.classList.add("shc-tag-deco");
        chip.removeAttribute("data-shc-act");
        chip.removeAttribute("data-shc-deleg");
        chip.removeAttribute("data-tag");
        if (chip.tagName === "A") {
            chip.removeAttribute("href");
            chip.removeAttribute("target");
            chip.removeAttribute("rel");
        } else if (chip.tagName === "BUTTON") {
            chip.type = "button";
        }
        chip.tabIndex = -1;
        chip.setAttribute("aria-hidden", "true");
    }

    function markTagButtons(row) {
        const lab = [ ...row.querySelectorAll("*") ]
            .find(n => !n.children.length && RE_TAGS.test((n.textContent || "").trim()));
        const box = lab && lab.parentElement;
        if (!box) return;
        [ ...box.querySelectorAll("button, a[href], [role=\"button\"]") ].forEach(b => {
            const t = (b.textContent || "").trim();
            if (!t) return;
            decorateTagChip(b);
        });
    }

    function wireDelegation(row, own) {
        if (!own) return;
        [ ...row.querySelectorAll(CONTROL_SEL) ].forEach(node => {
            const live = liveOf.get(node);
            if (!live) return;
            const p = reactProps(live);
            if (p) propsOf.set(node, p);
            node.dataset.shcDeleg = "1";
        });
    }

    function renderDrawerRowNative(d) {
        const own = nativeRowFor(d.appid);
        const tpl = own ? null : nativeTemplateFor(Number(d.cut) > 0);
        if (!own && !tpl) return null;
        const row = own ? own.cloneNode(true) : tpl.cloneNode(true);
        if (own) { pairWithLive(own, row); sanitizeNativeClone(row); }

        const url = `https://store.steampowered.com/app/${d.appid}/`;
        const links = [ ...row.querySelectorAll('a[href*="/app/"]') ];
        links.forEach(a => { a.href = url; });

        const img = links.map(a => a.querySelector("img")).find(Boolean) || null;
        const title = links.find(a => !a.querySelector("img") && a.textContent.trim() && !looksLikePrice(a.textContent)) || null;
        let priceLink = links.find(a => !a.querySelector("img") && looksLikePrice(a.textContent)) || null;

        const handleImg = row.querySelector('img[src^="data:"]');
        const handle = handleImg && handleImg.parentElement;
        const leftBlock = handle && handle.parentElement;
        if (leftBlock) leftBlock.remove();
        else {
            if (handle) handle.remove();
            const prioInput = row.querySelector('input[type="text"]');
            if (prioInput && prioInput.parentElement) prioInput.parentElement.remove();
        }

        [ ...row.querySelectorAll("*") ].filter(n => {
            if (n.children.length) return false;
            const t = (n.textContent || "").trim();
            return t && t.length <= 24 && RE_LABEL_END.test(t) && RE_CATEGORY.test(t);
        }).forEach(lab => {
            const block = lab.parentElement && lab.parentElement.parentElement;
            if (block && block !== row && block.parentElement) block.remove();
            else if (lab.parentElement) lab.parentElement.remove();
        });

        if (!own) {
            if (img) {
                img.src = d.cover || `https://cdn.cloudflare.steamstatic.com/steam/apps/${d.appid}/header.jpg`;
                img.removeAttribute("srcset");
                img.removeAttribute("sizes");
                img.setAttribute("loading", "lazy");
            }
            if (title) title.textContent = d.name || `App ${d.appid}`;
            const prio = row.querySelector('input[type="text"]');
            if (prio && prio.parentElement) prio.parentElement.classList.add("shc-native-priority");

            const labels = [ ...row.querySelectorAll("*") ].filter(n => {
                if (n.children.length) return false;
                const t = (n.textContent || "").trim();
                return t && t.length <= 24 && RE_LABEL_END.test(t);
            });
            labels.forEach(lab => {
                const text = lab.textContent.trim();
                const pair = lab.parentElement;
                if (RE_CATEGORY.test(text)) {
                    const host = pair && pair.parentElement;
                    if (pair) pair.remove();
                    if (host && !host.children.length && !host.textContent.trim()) host.remove();
                    return;
                }
                if (RE_TAGS.test(text)) { fillNativeTags(lab, d); return; }
                const value = lab.nextElementSibling;
                if (!value || !pair) return;
                if (RE_RELEASE.test(text)) {
                    if (d.release) value.textContent = fmtDate(d.release);
                    else pair.remove();
                    return;
                }
                if (RE_REVIEW.test(text)) {
                    if (!d.reviewLabel) { pair.remove(); return; }
                    const span = value.querySelector("span") || value;
                    span.textContent = d.reviewLabel;
                    if (d.reviewTitle) span.title = d.reviewTitle; else span.removeAttribute("title");
                }
            });

            const addedNode = [ ...row.querySelectorAll("*") ]
                .find(n => !n.children.length && RE_ADDED.test((n.textContent || "").trim()));
            if (addedNode) {
                if (d.added) addedNode.textContent = `${T_ADDED_LABEL} ${fmtDate(d.added)}`;
                else addedNode.remove();
            }

            if (priceLink) {
                const cut = Number(d.cut) > 0 ? Number(d.cut) : 0;
                const leafs = [ ...priceLink.querySelectorAll("*") ]
                    .filter(n => !n.children.length && (n.textContent || "").trim());
                const pctLeafs = leafs.filter(n => RE_PCT.test(n.textContent.trim()));
                const priceLeafs = leafs.filter(n => looksLikePrice(n.textContent));
                const finalLeaf = priceLeafs.length ? priceLeafs[priceLeafs.length - 1] : null;
                const origLeafs = priceLeafs.slice(0, -1);
                const finalText = d.priceText || (d.free ? (IS_ZH ? "免费" : "Free") : "");
                if (!finalText) {
                    priceLink.remove();
                    priceLink = null;
                } else {
                    if (cut > 0) {
                        pctLeafs.forEach((n, i) => { if (i === 0) n.textContent = `-${cut}%`; else n.remove(); });
                        origLeafs.forEach((n, i) => {
                            if (i === 0 && d.origPriceText) n.textContent = d.origPriceText; else n.remove();
                        });
                    } else {
                        pctLeafs.forEach(n => n.remove());
                        origLeafs.forEach(n => n.remove());
                    }
                    if (finalLeaf) finalLeaf.textContent = finalText;
                }
            }
        }

        const buttons = [ ...row.querySelectorAll("button") ];
        if (!buttons.some(b => RE_CART.test(b.textContent || ""))) {
            [ ...row.querySelectorAll('[role="button"], a[href*="/cart"], a[href*="cart/"]') ]
                .filter(b => !b.querySelector("button") && !b.querySelector('a[href*="/app/"]') && !isDragHandle(b))
                .forEach(b => buttons.push(b));
        }
        let cartBtn = buttons.find(b => RE_CART.test(b.textContent || "")) || null;
        const rmBtn = buttons.find(b => RE_REMOVE.test(b.textContent || "")) || null;
        let cartState = drawerCartState.get(d.appid);
        if (cartBtn && !cartState && RE_IN_CART.test(cartBtn.textContent || "")) cartState = "in";

        if (!cartBtn && d.buyable !== false && !nativeCartBtnProto) captureNativeTemplates();
        if (!cartBtn && d.buyable !== false && nativeCartBtnProto && priceLink && priceLink.parentElement) {
            const wrap = nativeCartBtnProto.cloneNode(true);
            const btn = wrap.matches("button") ? wrap : wrap.querySelector("button");
            if (btn) {
                priceLink.parentElement.insertBefore(wrap, priceLink.nextSibling);
                buttons.push(btn);
                cartBtn = btn;
            }
        }
        if (cartBtn) {
            const buyable = d.buyable !== false;
            cartBtn.dataset.shcAct = cartState === "in" ? "cartview" : cartState === "fail" ? "store" : "cart";
            cartBtn.classList.toggle("shc-in-cart", cartState === "in");

            if (!own) {
                if (!buyable) cartBtn.remove();
                else setBtnText(cartBtn, cartState === "in" ? T_IN_CART : cartState === "fail" ? T_OPEN_STORE : T_CART);
            } else if (cartState === "in") setBtnText(cartBtn, T_IN_CART);
            else if (cartState === "fail") setBtnText(cartBtn, T_OPEN_STORE);
            else if (!buyable) cartBtn.remove();
        }
        if (rmBtn) {
            rmBtn.dataset.shcAct = "remove";
            if (!own) setBtnText(rmBtn, T_REMOVE);
        }

        const anchor = priceLink && priceLink.parentElement ? priceLink : (cartBtn && cartBtn.isConnected ? cartBtn : null);
        const slot = anchor ? anchor.parentElement : null;
        const info = prices[`app/${d.appid}`] || null;
        if (info && slot && anchor) {
            const state = info.regionLocked ? "locked" : "price";

            const mobile = mobileLayoutOf(row);
            const price = createPriceElement(info, state, mobile);
            price.dataset.sig = state === "price" ? priceSignature(info) : state;
            price.dataset.layoutVersion = String(priceLayoutVersion);
            if (mobile) {
                price.classList.add("mobile-info");
                const card = drawerCardGrid(row);
                const lower = card && [ ...card.children ]
                    .find(n => /\blower\b/.test(getComputedStyle(n).gridArea || ""));
                if (lower) {
                    card.classList.add("shc-mobile-price-card");
                    lower.appendChild(price);
                } else {
                    price.style.gridColumn = "1 / -1";
                    (card || slot).appendChild(price);
                }
            } else {
                price.classList.add("side");
                slot.insertBefore(price, anchor);
            }

            const cur = info.current || (info.regionLocked ? info : null);
            const end = cur && Number(cur.discountEndsAt);
            if (Number(cur && cur.cut) > 0 && Number.isFinite(end) && end > Date.now()) {
                const cd = el("div", "shc-discount-time shc-row-countdown");
                cd.dataset.end = String(end);
                paintDiscountTime(cd);
                row.appendChild(cd);
            }
        }

        wireDelegation(row, !!own);
        markTagButtons(row);

        row.classList.add("shc-low-row", "shc-native-row");
        row.setAttribute("data-shc-low-id", d.appid);
        return row;
    }

    function drawerCardGrid(row) {
        if (!row) return null;
        const isCard = n => {
            const s = getComputedStyle(n);
            return s.display === "grid" && /\bpurchase\b/.test(s.gridTemplateAreas || "");
        };
        if (isCard(row)) return row;
        const grid = row.querySelector(".Panel");
        if (grid && isCard(grid)) return grid;
        return [ ...row.querySelectorAll("*") ].find(isCard) || null;
    }

    function baseMarginRightOf(price, sig) {
        if (price._shcBaseMarginSig === sig && typeof price._shcBaseMarginRight === "number") {
            return price._shcBaseMarginRight;
        }
        const prev = price.style.marginRight;
        price.style.marginRight = "";
        const base = Number.parseFloat(getComputedStyle(price).marginRight) || 0;
        price.style.marginRight = prev;
        price._shcBaseMarginRight = base;
        price._shcBaseMarginSig = sig;
        return base;
    }

    function pinCountdownRightEdge(row, cd) {
        const card = row.querySelector(".Panel") || row;
        const cs = getComputedStyle(card);
        const limit = card.getBoundingClientRect().right
            - (parseFloat(cs.paddingRight) || 0) - (parseFloat(cs.borderRightWidth) || 0);
        if (!limit) return;
        const price = row.querySelector(".shc-price");
        let target = limit;
        if (price && price.parentElement) {
            const over = price.getBoundingClientRect().right - limit;

            const base = baseMarginRightOf(price, Math.round(row.getBoundingClientRect().width));
            price.style.marginRight = `${Math.round((base + Math.max(0, over)) * 10) / 10}px`;
            const priceRight = price.getBoundingClientRect().right;

            target = (limit - priceRight) <= 24 ? Math.min(priceRight, limit) : limit;
        }
        if (cd && cd.parentElement && cd.parentElement !== row) {
            const host = cd.parentElement;
            const hs = getComputedStyle(host);
            const hostRight = host.getBoundingClientRect().right
                - (parseFloat(hs.paddingRight) || 0) - (parseFloat(hs.borderRightWidth) || 0);

            const m = Math.max(0, Math.round(hostRight - target));
            cd.style.marginRight = `${m}px`;
        }
    }

    function alignDrawerCountdown(row) {
        if (!row || !row.isConnected) return;
        const cd = row.querySelector(".shc-row-countdown");
        if (!cd) return;
        const mobile = mobileLayoutOf(row);
        const noCategory = !directLabelOf(row, CATEGORY_LABEL_RE);
        const rightAlign = mobile || noCategory;
        const cdSig = `${Math.round(row.getBoundingClientRect().width)}|${mobile ? 1 : 0}|${noCategory ? 1 : 0}`;
        const settled = cd.dataset.shcCdMode === "mid" && cd.parentElement && cd.parentElement !== row;
        if (settled && cd._shcCdSig === cdSig && (!rightAlign || cd._shcPinSig === cdSig)) return;
        cd._shcCdSig = cdSig;
        const grid = row.querySelector(".Panel") || row;
        const midCell = [ ...grid.children ]
            .find(n => /(^|\s)mid(\s|$)/.test(getComputedStyle(n).gridArea || ""));
        const parkInMid = () => {
            cd.style.position = "";
            cd.style.left = cd.style.top = "";

            cd.style.alignSelf = "center";

            cd.style.margin = rightAlign ? "0 0 0 auto" : "0";
            if (rightAlign) cd.style.display = "flex";
        };

        if (settled) {
            parkInMid();
        } else if (cd.parentElement !== row) {
            return;
        } else if (midCell && (noCategory || !cellOccupiedByOthers(midCell, cd))) {
            midCell.appendChild(cd);
            cd.dataset.shcCdMode = "mid";
            parkInMid();
        } else {
            const leaf = (re) => [ ...row.querySelectorAll("*") ]
                .find(n => !n.children.length && re.test((n.textContent || "").trim()));
            const releaseLab = leaf(RE_RELEASE);
            const anchor = midCell || (releaseLab && (releaseLab.parentElement || releaseLab));
            if (!anchor) {
                const purchase = row.querySelector('[class*="_5obTMJByPr0-"]') || row.querySelector(".shc-price.side");
                if (purchase && purchase.parentElement) {
                    purchase.parentElement.insertBefore(cd, purchase.parentElement.firstChild);
                    cd.style.position = "";
                    cd.style.left = "";
                    cd.style.top = "";
                }
                return;
            }

            const rr = row.getBoundingClientRect();
            if (!rr.width) return;
            const ar = anchor.getBoundingClientRect();
            const cdH = cd.getBoundingClientRect().height || 16;
            cd.style.left = `${Math.round(ar.left - rr.left)}px`;
            cd.style.top = `${Math.round(ar.top - rr.top + Math.max(0, (ar.height - cdH) / 2))}px`;
            return;
        }
        if (rightAlign) {
            pinCountdownRightEdge(row, cd);
            cd._shcPinSig = cdSig;
        }
    }

    function placeDrawerPrice(row) {
        if (!row || !row.isConnected) return;
        const price = row.querySelector(".shc-price.mobile-info");
        if (!price) return;

        if (price.dataset.shcPlaced === "1" && price.parentElement && price.parentElement.dataset.shcLower === "1") return;
        if (!(mobileLayoutOf(row))) return;
        const card = drawerCardGrid(row);
        const lower = card && [ ...card.children ]
            .find(n => /\blower\b/.test(getComputedStyle(n).gridArea || ""));
        if (!lower) return;
        card.classList.add("shc-mobile-price-card");
        if (price.parentElement !== lower) lower.appendChild(price);
        price.style.gridColumn = "";
        price.style.marginLeft = "auto";
        price.style.marginRight = "";
        price.dataset.shcPlaced = "1";
        lower.dataset.shcLower = "1";

        const cd = row.querySelector(".shc-row-countdown");
        if (cd) cd._shcPinSig = null;
    }
    function alignDrawerCountdowns() {
        document.querySelectorAll("#shc-own-drawer .shc-low-row").forEach(row => {
            placeDrawerPrice(row);
            alignDrawerCountdown(row);
        });
    }
    let drawerCdObserver = null;
    function observeDrawerCountdowns(rows) {
        if (!drawerCdObserver) {
            drawerCdObserver = new ResizeObserver(entries => {
                entries.forEach(e => alignDrawerCountdown(e.target));
            });
        }
        (rows || [ ]).forEach(row => {
            if (row.dataset.shcCdObserved) return;
            row.dataset.shcCdObserved = "1";
            drawerCdObserver.observe(row);
        });
    }
    let drawerAlignRaf = 0, drawerAlignTimer = 0;
    function scheduleAlignDrawerCountdowns() {
        alignDrawerCountdowns();
        if (!drawerAlignRaf) drawerAlignRaf = requestAnimationFrame(() => { drawerAlignRaf = 0; alignDrawerCountdowns(); });
        clearTimeout(drawerAlignTimer);
        drawerAlignTimer = setTimeout(alignDrawerCountdowns, 260);
    }

    function nativeRowLooksSane(row) {
        if (!row || !row.isConnected) return true;
        const r = row.getBoundingClientRect();
        if (r.width < 200 || r.height < 40) return false;
        if (r.height > Math.max(460, r.width * 1.6)) return false;
        const img = row.querySelector('a[href*="/app/"] img');
        if (img) {
            const ir = img.getBoundingClientRect();
            if (ir.width < 60 || ir.width > r.width + 8) return false;
            if (ir.height > Math.max(260, r.width * 0.9)) return false;
        }
        return !!row.querySelector('a[href*="/app/"]');
    }

    function renderDrawerRow(d) {
        if (nativeLookOk) {
            const row = renderDrawerRowNative(d);
            if (row) return row;
        }
        return renderDrawerRowOwn(d);
    }

    let drawerActionsBound = false;
    function steamSessionId() {
        try {
            const m = /(?:^|;\s*)sessionid=([^;]+)/.exec(document.cookie || "");
            if (m) return decodeURIComponent(m[1]);
        } catch (_) {}
        try { if (typeof g_sessionID !== "undefined" && g_sessionID) return String(g_sessionID); } catch (_) {}
        return "";
    }
    function syntheticClick(node, live) {
        const target = live || node;
        return {
            type: "click", bubbles: true, cancelable: true,
            target: target, currentTarget: target,
            nativeEvent: new MouseEvent("click", { bubbles: true, cancelable: true }),
            isDefaultPrevented: () => false, isPropagationStopped: () => false,
            preventDefault() {}, stopPropagation() {}, persist() {}
        };
    }
    function liveControlByOrder(row, ctl) {
        const list = [ ...row.querySelectorAll(CONTROL_SEL) ].filter(n => !isDragHandle(n));
        const i = list.indexOf(ctl);
        if (i < 0) return null;
        const live = nativeRowFor(row.getAttribute("data-shc-low-id"), true);
        if (!live) return null;
        return [ ...live.querySelectorAll(CONTROL_SEL) ].filter(n => !isDragHandle(n))[i] || null;
    }
    function fireNative(ctl, row) {
        let live = liveOf.get(ctl);
        if (live && live.isConnected) {
            try { live.click(); return { mode: "live", live: live }; } catch (_) {}
        }
        live = liveControlByOrder(row, ctl);
        if (live && live.isConnected) {
            liveOf.set(ctl, live);
            const p = reactProps(live);
            if (p) propsOf.set(ctl, p);
            try { live.click(); return { mode: "live", live: live }; } catch (_) {}
        }
        const p = propsOf.get(ctl);
        if (p && typeof p.onClick === "function") {
            try { p.onClick(syntheticClick(ctl, live)); return { mode: "props", live: live || null }; } catch (_) {}
        }
        return null;
    }
    function dropDrawerRow(appid, row) {
        if (row && row.isConnected) row.remove();
        drawerRows.delete(appid);
        wishlistIds.delete(`app/${appid}`);
        drawerUpdateMore(drawerLowIds());
    }
    function syncBtnFromLive(ctl) {
        const row = ctl.closest(".shc-low-row");
        const live = liveOf.get(ctl);
        if (!row || !live || !live.isConnected) return;
        const t = (live.textContent || "").trim();
        if (!t) return;
        const id = row.getAttribute("data-shc-low-id");
        if (RE_IN_CART.test(t)) {
            setBtnText(ctl, T_IN_CART);
            if (id) drawerCartState.set(id, "in");
            ctl.classList.add("shc-in-cart");
            ctl.dataset.shcAct = "cartview";
            return;
        }

        if (id && drawerCartState.get(id) === "in" && RE_CART.test(t)) {
            drawerCartState.delete(id);
            ctl.classList.remove("shc-in-cart");
            ctl.dataset.shcAct = "cart";
            setBtnText(ctl, T_CART);
        }
    }
    function delegateInput(input, row) {
        let live = liveOf.get(input);
        if (!live || !live.isConnected) live = liveControlByOrder(row, input);
        if (!live) return;
        try {
            const desc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
            if (desc && desc.set) desc.set.call(live, input.value);
            else live.value = input.value;
            live.dispatchEvent(new Event("input", { bubbles: true }));
            live.dispatchEvent(new Event("change", { bubbles: true }));
        } catch (_) {}
    }
    function bindDrawerActions() {
        if (drawerActionsBound) return;
        drawerActionsBound = true;
        document.addEventListener("click", e => {
            const target = e.target;
            if (!target || !target.closest || !target.closest("#shc-own-drawer")) return;
            if (target.closest("#shc-own-drawer .shc-tag-deco")) {
                e.preventDefault();
                e.stopPropagation();
                return;
            }
            const row = target.closest("#shc-own-drawer .shc-low-row");
            const ctl = target.closest("#shc-own-drawer [data-shc-deleg], #shc-own-drawer [data-shc-act]");
            if (ctl && row) {
                e.preventDefault();
                e.stopPropagation();
                const id = row.getAttribute("data-shc-low-id");
                const fired = ctl.dataset.shcDeleg === "1" ? fireNative(ctl, row) : null;
                if (fired) {
                    const act = ctl.dataset.shcAct || "";
                    const text = (ctl.textContent || "").trim();

                    if (act === "cartview" || (ctl.tagName === "A" && /cart/.test(ctl.getAttribute("href") || ""))) {
                        window.open("https://store.steampowered.com/cart/", "_blank", "noopener");
                    } else if (act === "remove" || RE_REMOVE.test(text)) {
                        setTimeout(() => dropDrawerRow(id, row), 300);
                    } else if (act === "cart" || RE_CART.test(text)) {
                        const cid = row.getAttribute("data-shc-low-id");
                        if (cid) drawerCartState.set(cid, "in");
                        ctl.classList.add("shc-in-cart");
                        ctl.dataset.shcAct = "cartview";
                        setBtnText(ctl, T_IN_CART);
                        setTimeout(() => syncBtnFromLive(ctl), 1200);
                    }
                    return;
                }
                if (ctl.dataset.shcAct) handleDrawerAction(ctl);
                return;
            }
            if (!row || target.closest("a")) return;
            const id = row.getAttribute("data-shc-low-id");
            if (id) window.open(`https://store.steampowered.com/app/${id}/`, "_blank", "noopener");
        });
        document.addEventListener("change", e => {
            const t = e.target;
            if (!t || !t.closest || !t.closest("#shc-own-drawer")) return;
            if (t.tagName !== "INPUT" || t.dataset.shcDeleg !== "1") return;
            const row = t.closest(".shc-low-row");
            if (row) delegateInput(t, row);
        }, true);
    }
    function handleDrawerAction(btn) {
        const row = btn.closest(".shc-low-row");
        const id = row && row.getAttribute("data-shc-low-id");
        if (!id) return;
        const act = btn.dataset.shcAct;
        if (act === "cart") shcAddToCart(id, btn);
        else if (act === "store") window.open(`https://store.steampowered.com/app/${id}/`, "_blank", "noopener");
        else if (act === "cartview") window.open("https://store.steampowered.com/cart/", "_blank", "noopener");
        else if (act === "remove") shcRemoveFromWishlist(id, row);
    }
    function shcAddToCart(appid, btn) {
        if (drawerCartState.get(appid) === "in" || drawerCartState.get(appid) === "pending") return;
        const info = prices[`app/${appid}`] || {};
        const cur = info.current || info;
        const rowData = drawerData.get(String(appid)) || {};
        const subid = Number(cur && cur.packageid) > 0 ? Number(cur.packageid)
            : Number(rowData.packageid) > 0 ? Number(rowData.packageid) : 0;
        const bundleid = !subid && Number(cur && cur.bundleid) > 0 ? Number(cur.bundleid)
            : !subid && Number(rowData.bundleid) > 0 ? Number(rowData.bundleid) : 0;
        const fail = () => {
            drawerCartState.set(appid, "fail");
            btn.disabled = false;
            btn.classList.remove("shc-in-cart", "in");
            btn.dataset.shcAct = "store";
            setBtnText(btn, T_OPEN_STORE);
        };
        if (!subid && !bundleid) { fail(); return; }
        drawerCartState.set(appid, "pending");

        btn.classList.add("shc-in-cart");
        btn.dataset.shcAct = "cartview";
        setBtnText(btn, T_IN_CART);
        const body = new URLSearchParams;
        body.append(subid ? "subid" : "bundleid", String(subid || bundleid));
        body.append("action", "add_to_cart");
        body.append("sessionid", steamSessionId());
        body.append("originating_snr", "1_direct-navigation_");
        fetch(`${location.origin}/cart/addtocart`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
            body: body.toString()
        }).then(r => {
            if (!r.ok) throw new Error("http " + r.status);
            return r.text();
        }).then(t => {
            let j = null;
            try { j = JSON.parse(t); } catch (_) {}
            if (j && (j.success === 0 || j.success === false || j.error)) throw new Error("addtocart rejected");
            drawerCartState.set(appid, "in");
            btn.classList.add("shc-in-cart");
            btn.dataset.shcAct = "cartview";
            setBtnText(btn, T_IN_CART);
        }).catch(() => {
            drawerCartState.delete(appid);
            btn.classList.remove("shc-in-cart", "in");
            btn.dataset.shcAct = "cart";
            setBtnText(btn, T_CART);
        });
    }

    function shcRemoveFromWishlist(appid, row) {
        const done = () => dropDrawerRow(appid, row);
        if (typeof window.RemoveFromWishlist === "function") {
            try { window.RemoveFromWishlist(Number(appid)); done(); return; } catch (_) {}
        }
        fetch("https://store.steampowered.com/api/removefromwishlist", {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
                "X-Requested-With": "XMLHttpRequest"
            },
            body: new URLSearchParams({ sessionid: steamSessionId(), appid: String(appid) }).toString()
        }).then(r => {
            if (!r.ok) throw new Error("http " + r.status);
            done();
        }).catch(() => {
            window.open(`https://store.steampowered.com/app/${appid}/`, "_blank", "noopener");
        });
    }

    function drawerRowReport() {
        const host = document.querySelector("#shc-own-drawer .shc-low-list");
        if (!host) return [];
        return [ ...host.querySelectorAll(".shc-low-row") ].map(row => ({
            id: row.getAttribute("data-shc-low-id"),
            kind: row.classList.contains("shc-native-row") ? "native" : "own-css",
            delegated: row.querySelectorAll("[data-shc-deleg]").length,
            cart: !!row.querySelector('[data-shc-act="cart"], [data-shc-act="cartview"], [data-shc-act="store"]'),
            remove: !!row.querySelector('[data-shc-act="remove"]'),
            handle: !!row.querySelector('img[src^="data:"]'),
            text: (row.textContent || "").replace(/\s+/g, " ").slice(0, 120)
        }));
    }
    try { window.__shcDrawerReport = drawerRowReport; } catch (_) {}

    function ensureDrawer() {
        if (drawerEl && drawerEl.isConnected) return drawerEl;
        drawerEl = document.createElement("div");
        drawerEl.id = "shc-own-drawer";
        drawerScroll = document.createElement("div");
        drawerScroll.className = "shc-low-scroll";
        drawerList = document.createElement("div");
        drawerList.className = "shc-low-list";
        drawerMore = document.createElement("div");
        drawerMore.className = "shc-low-more";
        drawerScroll.append(drawerList, drawerMore);
        drawerEl.appendChild(drawerScroll);
        return drawerEl;
    }
    function drawerMount() {
        const host = rowsHost();
        if (!host && !drawerSpacer) return false;
        ensureDrawer();
        syncDrawerCoverSize();
        if (!drawerScroller) drawerScroller = findDrawerScroller(host);
        if (!drawerSpacer && host) drawerSpacer = findDrawerSpacer(host);
        if (!drawerSpacer) return false;
        if (!drawerSpacerGeom) {
            const r = drawerSpacer.getBoundingClientRect();
            drawerSpacerGeom = {
                width: Math.round(r.width) || 1200,
                height: r.height,
                inlineHeight: drawerSpacer.style.height || ""
            };
        }
        const target = drawerSpacer.parentElement;
        if (target && drawerEl.parentElement !== target) target.insertBefore(drawerEl, drawerSpacer);

        if (drawerEl.style.width !== "100%") drawerEl.style.width = "100%";
        return true;
    }
    function drawerUnmount() {
        if (drawerScroller && drawerScroller.isConnected) {
            try { drawerScroller.scrollTop = 0; } catch (e) {}
        }
        if (drawerSpacer) drawerSpacer.classList.remove("shc-spacer-offscreen");
        if (drawerNativeHost) {
            drawerNativeHost.classList.remove("shc-native-hidden");
            drawerNativeHost = null;
        }
        document.body.classList.remove("shc-low-own-drawer");
        if (drawerEl) drawerEl.remove();
        if (drawerCdObserver) drawerCdObserver.disconnect();
        drawerQueue = [];
        drawerQueued = new Set();
        if (drawerQueueTimer) { clearTimeout(drawerQueueTimer); drawerQueueTimer = 0; }
        drawerRows = new Map;
        drawerRendered = 0;
        drawerKeySig = "";
        nativeTplPlain = nativeTplCut = null;
        nativeIndex = null;
        drawerSpacer = null;
        drawerScroller = null;
        drawerSpacerGeom = null;
        drawerGen++;
    }
    function drawerShow() {
        if (!drawerOwnMode) return false;
        if (drawerEl && drawerEl.isConnected && document.body.classList.contains("shc-low-own-drawer")) return true;
        const host = rowsHost();
        if (!host) return false;
        if (!drawerMount()) return false;
        if (drawerNativeHost && drawerNativeHost !== host) drawerNativeHost.classList.remove("shc-native-hidden");
        drawerNativeHost = host;
        host.classList.add("shc-native-hidden");
        if (drawerSpacer) drawerSpacer.classList.add("shc-spacer-offscreen");
        document.body.classList.add("shc-low-own-drawer");
        return true;
    }

    let lowIdsCache = null;
    function drawerLowIds() {
        const sig = `${dataVersion}|${wishlistIds.size}`;
        if (lowIdsCache && lowIdsCache.sig === sig) return lowIdsCache.ids;
        const ids = [];
        for (const { key, id } of wishlistIds.values()) {
            const info = prices[key];
            if (!info || info.noPrice) continue;
            if (isAtHistoricalLow(info.lowest, info.current)) ids.push(id);
        }
        lowIdsCache = { sig: sig, ids: ids };
        return ids;
    }
    function placeholderDrawerData(id) {
        const item = wishlistIds.get(`app/${id}`);
        const info = prices[`app/${id}`] || null;
        if (!item && !info) return null;
        const current = info && info.current;
        return {
            appid: String(id),
            name: "",
            cover: `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/header.jpg`,
            release: null,
            reviewLabel: "",
            reviewTitle: "",
            tags: [],
            priceText: "",
            origPriceText: "",
            packageid: current && Number(current.packageid) > 0 ? Number(current.packageid) : null,
            bundleid: current && Number(current.bundleid) > 0 ? Number(current.bundleid) : null,
            v: ROW_DATA_VERSION,
            cut: current && Number(current.cut) > 0 ? Number(current.cut) : 0,
            added: (item && item.added) || null,
            free: false,
            comingSoon: false,
            buyable: false,
            slug: `app/${id}`,
            pending: true
        };
    }
    function drawerAppendRows(ids, gen) {
        if (gen !== drawerGen || !drawerList) return;
        drawerLastIds = ids;
        for (const id of ids) {
            if (drawerQueued.has(id)) continue;
            drawerQueued.add(id);
            drawerQueue.push(id);
        }

        if (!drawerQueueTimer) drawerFlushRows();
    }
    function coverImgOf(root) {
        if (!root) return null;
        return root.querySelector(".shc-row-capsule img")
            || root.querySelector('a[href*="/app/"] img')
            || root.querySelector("img");
    }
    function reuseLoadedCover(existing, fresh) {
        const oldImg = coverImgOf(existing);
        const newImg = coverImgOf(fresh);
        if (!oldImg || !newImg || oldImg === newImg) return;
        if ((oldImg.getAttribute("src") || "") !== (newImg.getAttribute("src") || "")) return;
        newImg.replaceWith(oldImg);
    }
    function renderDrawerRowById(id) {
        let d = drawerData.get(id);
        if (!d) {
            d = placeholderDrawerData(id);
            if (!d) return false;
        }
        if (!d.added) {
            const item = wishlistIds.get(`app/${id}`);
            if (item && item.added) d.added = item.added;
        }
        const sig = `${priceSignature(prices[`app/${id}`] || {})}|${d.cover || ""}|${(d.tags || []).join(",")}|${d.reviewLabel || ""}|${d.added || ""}|${d.priceText || ""}|${d.origPriceText || ""}|${d.pending ? "p" : "f"}`;
        const existing = drawerRows.get(id);
        if (existing) {
            if (existing.isConnected && existing.dataset.sig === sig) return false;
            const fresh = renderDrawerRow(d);
            reuseLoadedCover(existing, fresh);
            fresh.dataset.sig = sig;
            if (existing.isConnected) existing.replaceWith(fresh);
            else drawerList.appendChild(fresh);
            drawerRows.set(id, fresh);
            return true;
        }
        const row = renderDrawerRow(d);
        row.dataset.sig = sig;
        drawerRows.set(id, row);
        drawerList.appendChild(row);
        return true;
    }

    function drawerFlushRows() {
        drawerQueueTimer = 0;
        if (!drawerList || !drawerList.isConnected || !lowOnly || !drawerOwnMode) {
            drawerQueue = [];
            drawerQueued = new Set();
            return;
        }
        const gen = drawerGen;
        const t0 = performance.now();
        while (drawerQueue.length) {
            const id = drawerQueue.shift();
            drawerQueued.delete(id);
            renderDrawerRowById(id);
            if (performance.now() - t0 >= DRAWER_BUDGET_MS) break;
        }

        if (nativeLookOk && drawerList) {
            const first = drawerList.querySelector(".shc-native-row");
            if (first && !nativeRowLooksSane(first)) {
                if (!nativeSaneProbed) {
                    nativeSaneProbed = true;
                    setTimeout(() => {
                        if (gen !== drawerGen || !drawerList || !nativeLookOk) return;
                        const row = drawerList.querySelector(".shc-native-row");
                        if (row && nativeRowLooksSane(row)) return;
                        drawerFallbackToOwnRender();
                    }, 400);
                } else {
                    drawerFallbackToOwnRender();
                }
            }
        }
        if (drawerQueue.length) {
            observeDrawerCountdowns(drawerList.querySelectorAll(".shc-low-row:not([data-shc-cd-observed])"));
            const now = performance.now();
            if (now - drawerLastAlignAt >= 300) {
                drawerLastAlignAt = now;
                scheduleAlignDrawerCountdowns();
                drawerUpdateMore(drawerLowIds());
            }
            drawerQueueTimer = setTimeout(drawerFlushRows, 0);
            return;
        }
        drawerLastAlignAt = performance.now();
        observeDrawerCountdowns([ ...drawerList.querySelectorAll(".shc-low-row") ]);
        scheduleAlignDrawerCountdowns();
        drawerUpdateMore(drawerLowIds());
    }
    function drawerFallbackToOwnRender() {
        nativeLookOk = false;
        nativeTplPlain = nativeTplCut = null;
        nativeIndex = null;
        if (drawerList) drawerList.textContent = "";
        drawerRows = new Map;
        drawerAppendRows(drawerLastIds, drawerGen);
    }

    function drawerRebuildForLayout() {
        if (!drawerList || !drawerRows.size) return;

        if (!nativeLookOk) {
            nativeLookOk = true;
            nativeTplPlain = nativeTplCut = null;
            nativeIndex = null;
        }
        nativeSaneProbed = false;
        const ids = [ ...drawerRows.keys() ];
        ids.forEach(id => {
            const row = drawerRows.get(id);
            if (row && row.isConnected) row.dataset.sig = `layout:${priceLayoutVersion}`;
        });
        drawerAppendRows(ids, drawerGen);
    }
    function drawerUpdate() {
        if (!lowOnly || !drawerOwnMode) return;
        if (!drawerShow()) return;
        const ids = drawerLowIds();
        const sig = ids.join(",");
        if (sig !== drawerKeySig) {
            drawerKeySig = sig;
            drawerGen++;
            const gen = drawerGen;

            const keep = new Set(ids);
            for (const [id, row] of [ ...drawerRows ]) {
                if (keep.has(id)) continue;
                if (row && row.isConnected) row.remove();
                drawerRows.delete(id);
            }
            drawerQueue = drawerQueue.filter(id => keep.has(id));
            drawerQueued = new Set(drawerQueue);
            if (!ids.length) {
                drawerRendered = 0;
                const empty = document.createElement("div");
                empty.className = "shc-low-empty";
                empty.textContent = IS_ZH ? "当前没有处于史低的游戏" : "No games at historical low right now";
                drawerList.appendChild(empty);
                drawerMore.textContent = "";
                return;
            }

            const page = ids.slice(0, DRAWER_PAGE);
            page.forEach(id => {
                if (drawerData.has(id)) return;
                const cached = readCachedDrawerData(id);
                if (cached) drawerData.set(id, cached);
            });
            drawerRendered = page.length;
            drawerAppendRows(page, gen);
            drawerUpdateMore(ids);
            fetchDrawerData(page, gen).then(() => {
                if (gen !== drawerGen) return;
                drawerAppendRows(page, gen);
                drawerUpdateMore(ids);
            });
            return;
        }
        const gen = drawerGen;
        const page = ids.slice(0, Math.max(drawerRendered, DRAWER_PAGE));
        drawerAppendRows(page, gen);
        drawerUpdateMore(ids);
    }
    function drawerUpdateMore(ids) {
        if (!drawerMore) return;
        const left = ids.length - drawerRows.size;
        drawerMore.textContent = left > 0
            ? (IS_ZH ? `向下滚动加载更多（${drawerRows.size}/${ids.length}）` : `Scroll for more (${drawerRows.size}/${ids.length})`)
            : "";
    }
    function drawerLoadMore() {
        if (!lowOnly || !drawerOwnMode || !drawerList) return;
        const ids = drawerLowIds();
        if (drawerRendered >= ids.length) return;
        drawerRendered = Math.min(ids.length, drawerRendered + DRAWER_PAGE);
        const gen = drawerGen;
        const page = ids.slice(0, drawerRendered);
        drawerAppendRows(page, gen);
        drawerUpdateMore(ids);
        fetchDrawerData(page, gen).then(() => {
            if (gen !== drawerGen) return;
            drawerAppendRows(page, gen);
            drawerUpdateMore(ids);
        });
    }
    function bindDrawerScroll() {
        if (drawerScrollBound) return;
        drawerScrollBound = true;
        window.addEventListener("resize", scheduleAlignDrawerCountdowns, { passive: true });

        const onScroll = () => {
            if (!lowOnly || !drawerOwnMode) return;
            const sc = drawerScroller;
            if (!sc || !sc.isConnected) return;
            if (sc.scrollHeight - sc.scrollTop - sc.clientHeight < 500) drawerLoadMore();
        };
        document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    }

    function prefetchDrawerData() {
        const ids = drawerLowIds();
        if (!ids.length) return;
        const page = ids.slice(0, DRAWER_PAGE);
        const need = page.filter(id => !drawerData.has(id));
        if (!need.length) return;
        const sig = need.join(",");
        if (sig === prefetchSig) return;
        prefetchSig = sig;
        let missing = 0;
        need.forEach(id => {
            const cached = readCachedDrawerData(id);
            if (cached) drawerData.set(id, cached); else missing++;
        });
        if (!missing) return;
        const run = () => { fetchDrawerData(page, drawerGen).catch(() => {}); };
        if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 3000 });
        else setTimeout(run, 800);
    }

    function drawerOnPrices() {
        if (!lowOnly || !drawerOwnMode) return prefetchDrawerData();
        drawerUpdate();
    }

    // ---- 抽屉封面尺寸跟随原生愿望单行 ----
    function syncDrawerCoverSize() {
        if (!drawerEl) return;
        const src = nativeRows()[0];
        if (!src || !src.isConnected) return;
        const img = src.querySelector('a[href*="/app/"] img')
            || src.querySelector(".search_result_row img") || src.querySelector("img");
        if (!img) return;
        const r = img.getBoundingClientRect();
        if (!(r.width > 0 && r.height > 0)) return;
        const w = Math.round(r.width), h = Math.round(r.height);
        if (drawerEl.style.getPropertyValue("--shc-cover-w") !== `${w}px`
            || drawerEl.style.getPropertyValue("--shc-cover-h") !== `${h}px`) {
            drawerEl.style.setProperty("--shc-cover-w", `${w}px`);
            drawerEl.style.setProperty("--shc-cover-h", `${h}px`);
        }
    }

    // ---- 原生「详细 / 简洁」视图切换适配 ----
    let nativeViewSig = null;
    function nativeViewSignature() {
        const row = nativeRows()[0];
        if (!row || !row.isConnected) return null;
        const kids = [ ...row.children ].filter(n => !/shc-/.test(n.className || ""));
        const cs = getComputedStyle(row);
        const panel = row.querySelector("div.Panel") || row;
        const areas = getComputedStyle(panel).gridTemplateAreas || "";
        return [ kids.length, cs.display,
            String(cs.gridTemplateColumns || "").slice(0, 48),
            areas.replace(/\s+/g, "") ].join("|");
    }
    function rebuildDrawerForViewMode() {
        if (!lowOnly || !drawerOwnMode) return;
        nativeViewSig = nativeViewSignature();
        nativeTplPlain = nativeTplCut = nativeCartBtnProto = null;
        nativeIndex = null;
        invalidateSteamMobile();
        syncDrawerCoverSize();
        drawerRebuildForLayout();
    }
    function checkNativeViewChange() {
        if (!lowOnly || !drawerOwnMode) return;
        const sig = nativeViewSignature();
        if (!sig) return;
        if (nativeViewSig === null) { nativeViewSig = sig; return; }
        if (sig === nativeViewSig) return;
        nativeViewSig = sig;
        nativeTplPlain = nativeTplCut = nativeCartBtnProto = null;
        nativeIndex = null;
        invalidateSteamMobile();
        syncDrawerCoverSize();
        drawerRebuildForLayout();
    }

    if (!IS_CART_PAGE) {
        document.addEventListener("change", ev => {
            const t = ev.target;
            if (!t || (t.name || "").toLowerCase() !== "viewmode") return;
            if (!lowOnly || !drawerOwnMode) return;
            setTimeout(rebuildDrawerForViewMode, 120);
            setTimeout(rebuildDrawerForViewMode, 420);
        }, true);
    }

    function drawerWatchdog() {
        if (!lowOnly || !drawerOwnMode) return;
        checkNativeViewChange();
        const alive = !!(drawerEl && drawerEl.isConnected)
            && document.body.classList.contains("shc-low-own-drawer");
        if (alive) return;
        drawerSpacer = null;
        drawerScroller = null;
        drawerNativeHost = null;
        drawerSpacerGeom = null;
        drawerRows = new Map;
        drawerRendered = 0;
        drawerKeySig = "";
        drawerGen++;
        try {
            if (drawerShow()) drawerUpdate();
        } catch (e) {  }
    }
    if (!IS_CART_PAGE) setInterval(drawerWatchdog, 1500);

    function toggleLowOnlyDrawer() {
        lowOnly = !lowOnly;
        invalidateFilteredView();
        syncLowOnly();
        if (!lowOnly) {
            drawerUnmount();
            resetNativePricePlacements();
            if (lastLayoutSig !== null && paintedLayoutSig !== lastLayoutSig) relayoutRows(lastLayoutSig);
            renderSummary();
            verifyLowOnly();
            repaintRowsAfterToggle();
            return;
        }
        if (drawerOwnMode) {
            drawerGen++;
            const ok = drawerShow();
            if (!ok) {
                if (++drawerMountFails >= 3) {
                    drawerOwnMode = false;
                    syncLowOnly();
                }
            } else {
                drawerMountFails = 0;
                bindDrawerScroll();
                bindDrawerActions();
                checkNativeViewChange();
                drawerUpdate();
            }
        }
        renderSummary();
        verifyLowOnly();
        if (lowOnly && !drawerOwnMode) return;
        if (!lowOnly) return;
        const host = rowsHost();
        if (host) {
            host.classList.add("shc-low-drawer-enter");
            setTimeout(() => host.classList.remove("shc-low-drawer-enter"), 260);
        }
        queuePrices();
        scrollWishlistToTop(false);
    }
    function renderSummary() {
        const drawerHost = syncLowOnly();
        const box = getSummaryBox();
        if (!box) return;
        const slots = summaryParts(box);
        placeControls(box);
        syncBarSurface(box);
        const s = summarize();
        if (!fxLive && !fxPending && !fxRetryTimer && s.currencies.some(currency => currency !== "CNY")) {
            ensureRates().then(scheduleSummary);
        }
        syncNativeLowCount(s.atLow);
        if (s.total === 0) {
            removeLowToggle();
            writeIfChanged(slots.stats, `<span class="dim">${collecting ? T.loadingWishlist : T.empty}</span>`);
            revealBar(box);
            updateCollectionProgress();
            updateBulkCartButton(s);
            return;
        }
        const noLowAtAll = s.counted > 0 && s.noLow === s.counted;
        const totalText = (cny, map) => {
            const keys = Object.keys(map).filter(c => c !== "CNY" && map[c] > 0);
            if (!(fxLive || fxStale) && keys.length) return Object.keys(map).filter(c => map[c] > 0).map(c => formatPrice(map[c], c)).join(" + ");
            return keys.length === 1 ? formatPrice(map[keys[0]], keys[0]) + T.native(formatCNY(cny)) : formatCNY(cny);
        };
        const seg = html => `<span class="shc-seg">${html}</span>`;
        const parts = [];
        if (s.newLow > 0) parts.push(`<span class="newlow">${T.atNewLow(s.newLow)}</span>`);
        parts.push(seg(`<span class="label">${T.lowTotal}</span> <span class="main">${noLowAtAll ? "—" : totalText(s.lowSum, s.lowNative)}</span>`));
        if (!lowOnly) parts.push(seg(`<span class="dim">${T.currentTotal}</span> <span class="cur">${totalText(s.curSum, s.curNative)}</span>`));
        const saveVal = lowOnly ? s.lowViewSave : s.save;
        const saveHtml = lowOnly
            ? T.saveNow(`<span class="shc-money">${formatCNY(s.lowViewSave)}</span>`)
            : T.saveAtLow(`<span class="shc-money">${formatCNY(s.save)}</span>`);
        if (lowOnly || saveVal > .005) parts.push(`<span class="save">${saveHtml}</span>`);
        const nonCNY = s.currencies.filter(c => c !== "CNY");
        if (nonCNY.length && s.currencies.length > 1) parts.push(`<span class="dim">${T.includes(nonCNY.join("/"))}</span>`);
        if (s.ratesMissing) parts.push(`<span class="warn">${T.ratesMissing}</span>`);
        if (s.noData) {
            const lastNet = netLog.length ? netLog[netLog.length - 1] : "";
            parts.push(`<span class="warn"${lastNet ? ` title="${escAttr(lastNet)}"` : ""}>${T.noData(s.noData)}</span>`);
        }
        if (s.atLow > 0 || lowOnly) {
            syncLowToggle(slots.slot, T.atLow(s.atLow), lowOnly, drawerHost && drawerHost.id || "shc-low-drawer", lowOnly ? T.hideLow : T.showLow);
        } else {
            removeLowToggle();
        }

        writeIfChanged(slots.stats, parts.filter(Boolean).join(""));
        revealBar(box);
        updateCollectionProgress();
        updateBulkCartButton(s);
    }
    function bulkTitleHost() {
        const title = [ ...document.querySelectorAll("h1, h2") ].find(el => /愿望单|wishlist/i.test(el.textContent));
        if (!title) return null;
        const row = title.parentElement;
        return [ row, row && row.parentElement ]
            .find(el => el && getComputedStyle(el).display === "flex") || null;
    }
    function ensureBulkCartButton() {
        const host = bulkTitleHost();
        if (!host) return null;
        host.classList.add("shc-bulk-title-row");
        if (!bulkCartButton) {
            bulkCartButton = document.createElement("button");
            bulkCartButton.id = "shc-bulk-cart";
            bulkCartButton.type = "button";
            bulkCartButton.className = "Focusable";
            bulkCartButton.setAttribute("aria-live", "polite");
            bulkCartButton.addEventListener("click", addBulkToCart);
        }
        if (bulkCartButton._shcHost && bulkCartButton._shcHost !== host) {
            bulkCartButton._shcHost.classList.remove("shc-bulk-title-row");
        }
        bulkCartButton._shcHost = host;
        if (bulkCartButton.parentElement !== host) host.appendChild(bulkCartButton);
        return bulkCartButton;
    }
    function updateBulkCartButton(summary) {
        const button = ensureBulkCartButton();
        if (!button) return;
        const count = lowOnly ? (summary || summarize()).atLow : wishlistIds.size;
        const scope = T.bulkScope(lowOnly, count);
        if (bulkCartBusy) {
            button.disabled = true;
            button.title = scope;
            return;
        }
        const status = bulkCartStatus;
        button.textContent = status ? status.text : T.bulkAdd;
        button.disabled = !wishlistIds.size || !!(status && status.disabled);
        button.title = [ status && status.title, scope ].filter(Boolean).join("\n");
    }
    function setBulkStatus(text, title, disabled, ms = 5000) {
        clearTimeout(bulkCartStatusTimer);
        bulkCartStatus = { text: text, title: title, disabled: disabled };
        updateBulkCartButton();
        bulkCartStatusTimer = setTimeout(() => {
            bulkCartStatus = null;
            updateBulkCartButton();
        }, ms);
    }
    const accountIdSet = value => new Set((Array.isArray(value) ? value : Object.keys(value || {})).map(String));
    function loadOwnedAccount() {
        if (!ownedAccountPromise) {
            ownedAccountPromise = fetch(`${location.origin}/dynamicstore/userdata/?_=${Date.now()}`, {
                headers: { Accept: "application/json", "Cache-Control": "no-cache" }, credentials: "include"
            }).then(r => r.ok ? r.json() : Promise.reject(new Error(T.networkError))).then(data => {
                if (!data || !data.rgOwnedApps && !data.rgOwnedPackages) throw new Error(T.networkError);
                return {
                    apps: accountIdSet(data.rgOwnedApps),
                    packages: accountIdSet(data.rgOwnedPackages),
                    bundles: accountIdSet(data.rgOwnedBundles)
                };
            }).catch(error => {
                ownedAccountPromise = null;
                throw error;
            });
        }
        return ownedAccountPromise;
    }
    function buildBulkBatch(keys, account) {
        const items = [], seen = new Set;
        const skipped = { owned: 0, locked: 0, unavailable: 0, duplicate: 0, added: 0 };
        keys.forEach(key => {
            const info = prices[key];
            if (lowOnly && !isAtHistoricalLow(info && info.lowest, info && info.current)) return;
            const appid = key.split("/")[1];
            if (account.apps.has(appid)) {
                skipped.owned++;
                return;
            }
            if (info && info.regionLocked) {
                skipped.locked++;
                return;
            }
            const current = info && info.current;
            if (!current || info.noPrice || !(Number(current.price && current.price.amount) > 0)) {
                skipped.unavailable++;
                return;
            }
            const type = current.packageid ? "subid" : current.bundleid ? "bundleid" : "";
            const id = type === "subid" ? String(current.packageid) : type === "bundleid" ? String(current.bundleid) : "";
            if (!type) {
                skipped.unavailable++;
                return;
            }
            if (type === "subid" && account.packages.has(id) || type === "bundleid" && account.bundles.has(id)) {
                skipped.owned++;
                return;
            }
            const token = `${type}/${id}`;
            if (bulkAdded.has(token)) {
                skipped.added++;
                return;
            }
            if (seen.has(token)) {
                skipped.duplicate++;
                return;
            }
            seen.add(token);
            items.push({ key: key, type: type, id: id });
        });
        return { items: items, skipped: skipped };
    }
    function bulkCartFields(items) {
        const fields = items.length === 1 ? [ [ items[0].type, items[0].id ] ]
            : items.map(item => [ `${item.type}[]`, item.id ]);
        fields.push([ "action", "add_to_cart" ]);
        return fields;
    }
    async function postBulkCart(items) {
        const body = new URLSearchParams;
        bulkCartFields(items).forEach(([ key, value ]) => body.append(key, value));
        const resp = await fetch(`${location.origin}/cart/addtocart`, {
            method: "POST", body: body, credentials: "include"
        });
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        return resp.json();
    }
    function nativeAccountLink(root, section) {
        return [ ...root.querySelectorAll("a[href]") ].find(link => {
            if (!link.querySelector("svg")) return false;
            try {
                const url = new URL(link.getAttribute("href"), location.origin);
                return url.origin === location.origin && new RegExp(`^/${section}/?$`).test(url.pathname);
            } catch (_) {
                return false;
            }
        }) || null;
    }
    async function syncNativeCartLink() {
        let resp;
        try { resp = await fetch(location.href, { credentials: "include", cache: "no-store" }); }
        catch { return; }
        if (!resp.ok) return;
        const freshDocument = new DOMParser().parseFromString(await resp.text(), "text/html");
        const freshCart = nativeAccountLink(freshDocument, "cart");
        if (!freshCart) return;
        const currentCart = nativeAccountLink(document, "cart");
        if (currentCart) {
            currentCart.replaceWith(document.importNode(freshCart, true));
            return;
        }
        const freshWishlist = nativeAccountLink(freshDocument, "wishlist");
        const currentWishlist = nativeAccountLink(document, "wishlist");
        if (!freshWishlist || !currentWishlist) return;
        const freshGroup = freshWishlist.parentElement;
        const currentGroup = currentWishlist.parentElement;
        if (freshGroup && currentGroup) currentGroup.replaceWith(document.importNode(freshGroup, true));
    }
    async function waitForBulkPrices() {
        while (collecting) await sleep(200);
        wishlistIds.forEach((item, key) => {
            const current = prices[key] && prices[key].current;
            const missingPurchase = current && current.packageid == null && current.bundleid == null;
            if (!pendingIds.has(key) && (!doneIds.has(key) || missingPurchase)) {
                doneIds.delete(key);
                pendingIds.set(key, item);
            }
        });
        drainPrices();
        while (draining || pendingIds.size) {
            drainPrices();
            await sleep(200);
        }
        while (xhhInflight > 0) await xhhChain;
    }
    async function addBulkToCart() {
        if (bulkCartBusy) return;
        const view = lowOnly, run = generation;
        clearTimeout(bulkCartStatusTimer);
        bulkCartStatus = null;
        bulkCartBusy = true;
        updateBulkCartButton();
        if (bulkCartButton) bulkCartButton.textContent = T.bulkPreparing;
        try {
            const [ , account ] = await Promise.all([ waitForBulkPrices(), loadOwnedAccount() ]);
            if (view !== lowOnly || run !== generation) throw new Error(T.bulkViewChanged);
            const batch = buildBulkBatch([ ...wishlistIds.keys() ], account);
            if (!batch.items.length) {
                setBulkStatus(T.bulkNone, T.bulkSkipped(batch.skipped), true);
                return;
            }
            if (bulkCartButton) bulkCartButton.textContent = T.bulkAdding(batch.items.length);
            const data = await postBulkCart(batch.items);
            if (!data || !data.success) {
                const detail = data && typeof data.contents === "string" ? data.contents : T.networkError;
                throw new Error(detail);
            }
            batch.items.forEach(item => bulkAdded.add(`${item.type}/${item.id}`));
            syncNativeCartLink().catch(() => {});
            setBulkStatus(T.bulkAdded(batch.items.length), T.bulkSkipped(batch.skipped), true);
        } catch (error) {
            ownedAccountPromise = null;
            setBulkStatus(T.bulkFailed, error && error.message || T.networkError, false, 8000);
        } finally {
            bulkCartBusy = false;
            updateBulkCartButton();
        }
    }
    let progressCompleted = false;
    let progressCompletionTimer = null;

    let checkedCountCache = { checked: -1, wish: -1, value: 0 };
    function countChecked() {
        if (checkedCountCache.checked === checkedIds.size && checkedCountCache.wish === wishlistIds.size) {
            return checkedCountCache.value;
        }
        let checked = 0;
        for (const key of wishlistIds.keys()) if (checkedIds.has(key)) checked++;
        checkedCountCache = { checked: checkedIds.size, wish: wishlistIds.size, value: checked };
        return checked;
    }
    function resetProgressCompletion() {
        clearTimeout(progressCompletionTimer);
        progressCompletionTimer = null;
        progressCompleted = false;
    }
    function updateCollectionProgress() {
        const total = Math.max(expectedCount, wishlistIds.size);
        const busy = !!(collecting || draining || pendingIds.size > 0 || xhhInflight > 0);
        if (!total) {
            resetProgressCompletion();
            return collecting ? setProgress(T.loadingWishlist, true) : setProgress(T.backToTop, false);
        }
        const checked = Math.min(countChecked(), total);

        if (!serverWishlistReady) {
            resetProgressCompletion();
            return setProgress(T.loadingWishlist, true);
        }
        if (checked < total) {
            resetProgressCompletion();
            return setProgress(T.checked(checked, total), true);
        }
        if (!progressCompleted) {
            progressCompleted = true;
            setProgress(T.loaded, false);
            progressCompletionTimer = setTimeout(() => {
                progressCompletionTimer = null;
                setProgress(T.backToTop, false, true);
            }, 1600);
            return;
        }
        setProgress(progressCompletionTimer ? T.loaded : T.backToTop, false);
    }
    async function startCollection() {
        const run = generation;
        collecting++;
        serverWishlistLoaded = false;
        serverWishlistReady = false;
        try {
            syncRows();
            renderSummary();
            const serverItems = await wishlistItemsPromise;
            if (run !== generation) return;
            if (serverItems) {
                expectedCount = Math.max(expectedCount, serverItems.length);
                const serverKeys = new Set(serverItems.map(item => item.key));
                if (isOwnWishlist() || [ ...wishlistIds.keys() ].every(key => serverKeys.has(key))) {
                    serverWishlistLoaded = true;
                    serverItems.forEach(item => wishlistIds.set(item.key, item));
                }
            }
            queuePrices();
            renderSummary();
        } catch {} finally {
            if (run === generation) serverWishlistReady = true;
            collecting = Math.max(0, collecting - 1);
            if (isFilteredView()) queuePrices();
            renderSummary();
        }
    }
    function isPriceText(text) {
        const t = (text || "").trim();
        if (t.length === 0 || t.length > 20) return false;
        if (/^-\s?\d{1,3}\s?%$/.test(t)) return true;
        if (!/[\d.,]/.test(t)) return false;
        return /\p{Sc}/u.test(t) || /(?:USD|CNY|INR|EUR|GBP|RUB|BRL|PLN|KRW|TWD|SGD|MXN|AUD|CAD|HKD|TRY|ARS)\b/.test(t);
    }
    function textOwners(scope, fn, limit = Infinity) {
        const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
        const seen = new Set;
        let visited = 0;
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (!node.nodeValue.trim()) continue;
            const el = node.parentElement;
            if (el && !seen.has(el)) {
                seen.add(el);
                if (++visited > limit) break;
                fn(el);
            }
        }
    }

    const PRICE_HINT_RE = /[\p{Sc}]|-{1,2}\s?\d{1,3}\s?%|(?:USD|CNY|INR|EUR|GBP|RUB|BRL|PLN|KRW|TWD|SGD|MXN|AUD|CAD|HKD|TRY|ARS)\b/u;
    function findPriceLeaf(scope, bottomSide) {
        if (!PRICE_HINT_RE.test(scope.textContent || "")) return null;
        const rect = scope.getBoundingClientRect();
        const minLeft = rect.left + rect.width * .4;
        let best = null, mark = bottomSide ? -Infinity : Infinity;
        textOwners(scope, node => {
            if (bottomSide ? node.children.length : node.closest(".shc-price")) return;
            if (!isPriceText(node.textContent)) return;
            if (!bottomSide) for (const child of node.children) if (isPriceText(child.textContent)) return;
            const r = node.getBoundingClientRect();
            if (!r.width || !r.height) return;
            if (bottomSide) {
                if (r.bottom > mark) {
                    best = node;
                    mark = r.bottom;
                }
            } else if (r.left >= minLeft && r.left < mark) {
                best = node;
                mark = r.left;
            }
        });
        return best;
    }
    function priceRowItem(row, leaf) {
        let node = leaf;
        while (node.parentElement && node.parentElement !== row) {
            const parent = node.parentElement;
            if (parent.children.length >= 2 && ![ ...parent.children ].every(n => isPriceText(n.textContent))) return node;
            node = parent;
        }
        return node;
    }
    function isVerticalBox(node) {
        const cs = getComputedStyle(node);
        if (cs.display === "flex" || cs.display === "inline-flex") return cs.flexDirection === "column" || cs.flexDirection === "column-reverse";
        return cs.display === "block" || cs.display === "grid" || cs.display === "list-item";
    }
    function rowHost(row, link) {
        const wide = row.getBoundingClientRect().width * .3;
        let node = link;
        while (node && node !== row) {
            const parent = node.parentElement;
            if (!parent) break;
            if (isVerticalBox(parent) && parent.children.length >= 2 && parent.getBoundingClientRect().width >= wide) return parent;
            node = parent;
        }
        return row;
    }
    function fallbackIntoRow(el, row, link) {
        const cs = getComputedStyle(row);
        if (cs.display === "flex" || cs.display === "inline-flex") {
            noteHostStyle(el, row, [ "flexWrap" ]);
            row.style.flexWrap = "wrap";
            el.style.flex = "0 0 100%";
        } else if (cs.display.includes("grid")) {
            el.style.gridColumn = "1 / -1";
        }
        const indent = Math.max(0, link.getBoundingClientRect().left - row.getBoundingClientRect().left);
        el.style.paddingLeft = `${Math.round(indent + 10)}px`;
    }
    function titleLinkOf(row, link) {
        const r = keyOfHref(link.href);
        if (!r) return link;
        let best = null, bestLen = -1;
        row.querySelectorAll('a[href*="store.steampowered.com"]').forEach(a => {
            const k = keyOfHref(a.href);
            if (!k || k.key !== r.key) return;
            const len = a.textContent.trim().length;
            if (len > bestLen) {
                best = a;
                bestLen = len;
            }
        });
        return best || link;
    }
    let measureCtx = null;
    let measureRange = null;
    function alignToPriceLine(el, leaf, box) {
        measureCtx = measureCtx || document.createElement("canvas").getContext("2d");
        measureRange = measureRange || document.createRange();
        const lineRect = node => {
            const range = measureRange;
            range.selectNodeContents(node);
            const rects = [ ...range.getClientRects() ].filter(r => r.width > 1 && r.height > 1);
            return rects[0] || node.getBoundingClientRect();
        };
        const baseline = node => {
            const r = lineRect(node);
            const cs = getComputedStyle(node);
            measureCtx.font = `${cs.fontStyle} ${cs.fontVariant} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
            const m = measureCtx.measureText("Mg");
            const lead = Math.max(0, (r.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2);
            return r.top + lead + m.fontBoundingBoxAscent;
        };
        const offset = () => Math.round(baseline(leaf) - baseline(el));
        const raw = offset();
        if (Math.abs(raw) < 3) return;
        el.style.alignSelf = "center";
        const centered = offset();
        if (Math.abs(centered) >= Math.abs(raw)) {
            el.style.alignSelf = "";
            return;
        }
        if (Math.abs(centered) < 3) return;
        const boxBefore = box.getBoundingClientRect();
        el.style.marginTop = `${centered}px`;
        const boxAfter = box.getBoundingClientRect();
        const line = lineRect(el);
        if (Math.abs(offset()) >= Math.abs(centered) || line.top - boxAfter.top < -1 || boxAfter.bottom - line.bottom < -1 || boxAfter.height > boxBefore.height + 1) {
            el.style.marginTop = "";
        }
    }
    function cardGridOf(row, from, includeRow = false) {
        const img = row.querySelector("img");
        let node = from || row;
        while (node) {
            const isGrid = getComputedStyle(node).display === "grid" && node.getBoundingClientRect().width > 120 && (!img || node.contains(img));
            if (isGrid && (includeRow || node !== row)) return node;
            if (node === row) break;
            node = node.parentElement;
        }
        return null;
    }
    function lockedTagInfoOf(row) {
        const tagLabel = [ ...row.querySelectorAll("*") ]
            .find(n => !n.children.length && RE_TAGS.test((n.textContent || "").trim()));
        const tagRow = tagLabel && tagLabel.parentElement;
        const tagChip = tagRow && [ ...tagRow.querySelectorAll('button, a, [role="button"]') ]
            .find(b => !b.closest(".shc-price") && (b.textContent || "").trim());
        return { tagRow, tagChip };
    }
    function nativeTagRight(tagRow) {
        if (!tagRow || !tagRow.isConnected) return null;
        let right = null;
        for (const b of tagRow.querySelectorAll('button, a, [role="button"]')) {
            if (b.closest(".shc-price") || !(b.textContent || "").trim()) continue;
            const r = b.getBoundingClientRect();
            if (r.width <= 0 || r.height <= 0) continue;
            if (right == null || r.right > right) right = r.right;
        }
        return right;
    }
    function alignLockedChip(el) {
        const hostRow = el.parentElement;
        if (!hostRow || !hostRow.isConnected) return;
        const row = (el._shcRow && el._shcRow.isConnected) ? el._shcRow : (hostRow.closest(ROW_SELECTOR) || null);
        let tagRow = el._shcTagRow;
        if (!tagRow || !tagRow.isConnected || (row && !row.contains(tagRow))) {
            tagRow = row ? lockedTagInfoOf(row).tagRow : null;
            el._shcTagRow = tagRow;
        }
        const tagRight = nativeTagRight(tagRow);
        const rs = getComputedStyle(hostRow);
        const flexRow = /flex/.test(rs.display) && /^row/.test(rs.flexDirection);
        if (flexRow) {
            if (el.style.position === "absolute") {
                el.style.position = el.style.top = el.style.right = el.style.transform = "";
                restoreHostStyles(el);
            }
            el.style.margin = "";
            el.style.marginLeft = "auto";
            el.style.flex = "0 0 auto";
            el.style.marginRight = "";
            const rr = hostRow.getBoundingClientRect();
            const dx = tagRight != null && rr.width > 0 ? Math.round(rr.right - tagRight) : 0;
            if (dx > 1) el.style.marginRight = `${dx}px`;
            return;
        }
        else {
            noteHostStyle(el, hostRow, [ "position" ]);
            if (rs.position === "static") hostRow.style.position = "relative";
            el.style.marginLeft = "";
            el.style.marginRight = "";
            el.style.flex = "";
            const rr = hostRow.getBoundingClientRect();
            const shift = tagRight != null && rr.width > 0
                ? Math.max(0, Math.round(rr.right - tagRight)) : 0;
            el.style.position = "absolute";
            el.style.top = "50%";
            el.style.right = `${shift}px`;
            el.style.transform = "translateY(-50%)";
            el.style.margin = "0";
        }
    }
    function placeLockedBlock(el, row) {
        const releaseLabel = directLabelOf(row, RELEASE_LABEL_RE);
        const releaseGroup = releaseLabel && releaseLabel.parentElement;
        if (!releaseGroup || releaseGroup === row) return false;
        const reviewLabel = directLabelOf(row, RE_REVIEW);
        const reviewGroup = reviewLabel && reviewLabel.parentElement;
        let hostRow = releaseGroup;
        if (reviewGroup && reviewGroup !== releaseGroup) {
            for (let n = releaseGroup; n && n !== row; n = n.parentElement) {
                if (n.contains(reviewGroup)) { hostRow = n; break; }
            }
        }
        const { tagRow } = lockedTagInfoOf(row);
        el.className = "shc-price locked shc-lock-chip";
        el.removeAttribute("style");
        el._shcRow = row;
        el._shcTagRow = tagRow;
        el.style.color = "#e74c3c";
        hostRow.appendChild(el);
        alignLockedChip(el);
        return true;
    }
    let lockedAlignRaf = 0;
    function scheduleLockedChipAlign() {
        if (lockedAlignRaf) return;
        lockedAlignRaf = requestAnimationFrame(() => {
            lockedAlignRaf = 0;
            document.querySelectorAll(".shc-price.locked.shc-lock-chip").forEach(el => {
                if (el.isConnected) alignLockedChip(el);
            });
        });
    }
    function insertPriceLine(row, link, info, state) {
        const mobile = mobileLayoutOf(row);
        const el = createPriceElement(info, state, mobile);
        el.dataset.sig = state === "price" ? priceSignature(info) : state;
        el.dataset.layoutVersion = String(priceLayoutVersion);
        const anchor = titleLinkOf(row, link);
        const host = rowHost(row, anchor);
        const leaf = findPriceLeaf(row, false);
        const item = leaf && priceRowItem(row, leaf);
        if (state === "locked" && placeLockedBlock(el, row)) return;
        if (mobile) {
            el.classList.add("mobile-info");
            const card = cardGridOf(row, leaf || item || anchor, true);
            const lower = card && [ ...card.children ].find(n => /\blower\b/.test(getComputedStyle(n).gridArea));
            if (lower) {
                card.classList.add("shc-mobile-price-card");
                lower.appendChild(el);
            }
            else {
                el.style.gridColumn = "1 / -1";
                (card || host).appendChild(el);
            }
            return;
        }
        if (item && item.parentElement && host !== row) {
            const before = host.getBoundingClientRect().height;
            el.classList.add("side");
            item.parentElement.insertBefore(el, item);
            const inserted = el.getBoundingClientRect();

            const parent = item.parentElement;
            const itemLeaf = findPriceLeaf(item, true) || leaf;
            const leafW = (itemLeaf || item).getBoundingClientRect().width || 0;
            const noRoom = parent.clientWidth > 0 && inserted.width + leafW + 40 > parent.clientWidth + 1;
            if (host.getBoundingClientRect().height > before + 1
                || inserted.width < 40
                || noRoom) {
                el.remove();
                el.classList.remove("side");
            } else {
                alignToPriceLine(el, itemLeaf, parent);
                return;
            }
        }
        if (host === row) fallbackIntoRow(el, row, anchor);
        else if (getComputedStyle(host).display.includes("grid")) el.style.gridColumn = "1 / -1";
        host.appendChild(el);

        if (host !== row) {
            const r = el.getBoundingClientRect();
            if (r.width < 64 && r.height > 60) {
                restoreHostStyles(el);
                el.remove();
                el.style.gridColumn = "";
                fallbackIntoRow(el, row, anchor);
                row.appendChild(el);
            }
        }
    }
    function discountTimeText(end, now = Date.now()) {
        const left = Math.ceil((end - now) / 1000);
        if (left <= 0) return "";
        const days = Math.floor(left / 86400);
        const hours = Math.floor(left % 86400 / 3600);
        const minutes = Math.floor(left % 3600 / 60);
        const seconds = left % 60;
        const parts = [];
        if (days > 0) parts.push(`${days}${T.days}`);
        if (days > 0 || hours > 0) parts.push(`${hours}${T.hours}`);
        parts.push(`${minutes}${T.minutes}`, `${seconds}${T.seconds}`);
        return `${T.discountLeft}${parts.join("")}`;
    }
    function discountPartElements(el) {
        let label = el.querySelector(".shc-discount-label");
        let value = el.querySelector(".shc-discount-value");
        if (!label || !value) {
            el.textContent = "";
            label = document.createElement("span");
            label.className = "shc-discount-label";
            value = document.createElement("span");
            value.className = "shc-discount-value";
            el.append(label, value);
        }
        return { label, value };
    }
    function paintDiscountTime(el, now = Date.now()) {
        const end = Number(el.dataset.end);
        if (!Number.isFinite(end) || end <= now) {
            removeDiscountTime(el);
            return;
        }
        const text = discountTimeText(end, now);
        const colon = text.indexOf("：") >= 0 ? text.indexOf("：") : text.indexOf(":");
        const labelText = colon >= 0 ? text.slice(0, colon + 1) : "";
        const valueText = (colon >= 0 ? text.slice(colon + 1) : text).trim();
        const parts = discountPartElements(el);
        if (parts.label.textContent !== labelText) parts.label.textContent = labelText;
        if (parts.value.textContent !== valueText) parts.value.textContent = valueText;
        const title = T.discountEndsAt(new Date(end).toLocaleString(IS_ZH ? "zh-CN" : "en-US"));
        if (el.title !== title) el.title = title;
    }
    function mobileDiscountHosts(row) {
        const card = cardGridOf(row, row, true);
        if (!card) return null;
        const cellOfArea = name => [ ...card.children ]
            .find(cell => new RegExp(`\\b${name}\\b`).test(getComputedStyle(cell).gridArea));
        return { capsule: cellOfArea("capsule"), title: cellOfArea("title") };
    }
    function placeMobileDiscount(el, row) {
        const hosts = mobileDiscountHosts(row);
        const capsule = hosts && hosts.capsule;
        if (!capsule) return false;
        const capRect = capsule.getBoundingClientRect();
        el.style.position = "absolute";
        el.style.display = "flex";
        el.style.alignItems = "center";
        el.style.right = "0px";
        el.style.left = "auto";
        el.style.transform = "translateY(-50%)";
        el.style.width = "max-content";
        el.style.margin = "0";
        el.style.whiteSpace = "nowrap";
        el.style.maxWidth = `${Math.round(capRect.width * 0.5)}px`;
        el.style.overflow = "hidden";
        el.style.textOverflow = "ellipsis";
        el.style.zIndex = "10";
        noteHostStyle(el, capsule, [ "position", "overflow" ]);
        if (getComputedStyle(capsule).position === "static") capsule.style.position = "relative";
        if (getComputedStyle(capsule).overflow !== "visible") capsule.style.overflow = "visible";
        if (el.parentElement !== capsule) capsule.appendChild(el);
        el._shcMobileAnchor = { capsule, title: hosts.title };
        lockDiscountPlace(el, row, capsule, "mobile", true);
        syncMobileDiscountTop(el);
        return true;
    }
    function syncMobileDiscountTop(el) {
        const anchor = el._shcMobileAnchor;
        if (!anchor || !anchor.capsule.isConnected) return;
        const capRect = anchor.capsule.getBoundingClientRect();
        const titleRect = anchor.title && anchor.title.isConnected && anchor.title.getBoundingClientRect();
        const titleCenter = titleRect ? titleRect.top + titleRect.height / 2 : capRect.top + capRect.height / 2;
        const top = `${Math.max(0, Math.round(titleCenter - capRect.top))}px`;
        if (el.style.top !== top) el.style.top = top;
    }
    function categoryLineOf(row) {
        const label = directLabelOf(row, CATEGORY_LABEL_RE);
        let line = label && label.parentElement;
        if (!line) return null;
        for (let i = 0; i < 3; i++) {
            const up = line.parentElement;
            if (!up || up === row) break;
            if (!getComputedStyle(up).display.includes("flex")) break;
            if (up.getBoundingClientRect().width < line.getBoundingClientRect().width * 1.2) break;
            line = up;
        }
        return { line, label };
    }
    function nodeHasForeignContent(node, self) {
        if (!node) return false;
        if (node.nodeType === 3) return (node.nodeValue || "").trim() !== "";
        if (node.nodeType !== 1) return false;
        if (node === self) return false;
        if (self && node.contains(self)) {
            return [ ...node.childNodes ].some(child => nodeHasForeignContent(child, self));
        }
        if ((node.textContent || "").trim() !== "") return true;
        return !!(node.querySelector && node.querySelector("img, svg, input, button, a, video, canvas"));
    }
    function cellOccupiedByOthers(cell, self) {
        if (!cell) return false;
        return [ ...cell.childNodes ].some(node => nodeHasForeignContent(node, self));
    }
    function lockDiscountPlace(el, row, host, mode, mobile) {
        el._shcPlace = { row, host, mode, mobile: !!mobile };
    }
    function discountPlaceAlive(el, row, mobile) {
        const lock = el._shcPlace;
        if (!lock || lock.row !== row) return false;
        if (lock.mobile !== !!mobile) return false;
        if (!lock.host || !lock.host.isConnected) return false;
        return el.parentElement === lock.host;
    }
    function placeDiscountOnCategoryLine(el, row) {
        const target = categoryLineOf(row);
        if (!target) return false;
        const line = target.line;
        el.style.position = "static";
        el.style.left = el.style.top = el.style.height = el.style.right = "";
        el.style.transform = "";
        el.style.display = "inline-flex";
        el.style.alignItems = "center";
        el.style.alignSelf = "center";
        el.style.margin = "0 0 0 auto";
        el.style.width = "max-content";
        el.style.maxWidth = "55%";
        el.style.overflow = "hidden";
        el.style.whiteSpace = "nowrap";
        el.style.flex = "0 0 auto";
        el.style.zIndex = "10";
        if (el.parentElement !== line) line.appendChild(el);
        el._shcCategoryLine = line;
        el._shcMidCell = null;
        el._shcMobileAnchor = null;
        lockDiscountPlace(el, row, line, "category", mobileLayoutOf(row));
        return true;
    }

    function placeDiscountInMidCell(el, row, force) {
        if (!row) return false;
        const mobile = mobileLayoutOf(row);
        if (!force && !mobile) return false;
        const card = row.querySelector("div.Panel") || (getComputedStyle(row).display === "grid" ? row : null);
        if (!card) return false;
        const mid = [ ...card.children ]
            .find(n => /(^|\s)mid(\s|$)/.test(getComputedStyle(n).gridArea || ""));
        if (!mid) return false;
        if (!force && cellOccupiedByOthers(mid, el)) return false;
        el.style.position = "static";
        el.style.left = el.style.top = el.style.height = el.style.right = "";
        el.style.transform = "";
        el.style.textAlign = "";

        el.style.display = "flex";
        el.style.alignItems = "center";
        el.style.alignSelf = "center";
        el.style.margin = "0 0 0 auto";
        el.style.width = "max-content";
        el.style.maxWidth = "100%";
        el.style.overflow = "hidden";
        el.style.textOverflow = "ellipsis";
        el.style.whiteSpace = "nowrap";
        el.style.flex = "0 0 auto";
        el.style.zIndex = "10";
        if (el.parentElement !== mid) mid.appendChild(el);
        el._shcMidCell = mid;
        el._shcCategoryLine = null;
        el._shcMobileAnchor = null;
        el._shcWeakPlace = false;
        lockDiscountPlace(el, row, mid, "mid", mobile);
        pinCountdownRightEdge(row, el);
        return true;
    }

    function tickDiscountTexts() {
        const els = document.querySelectorAll(".shc-discount-time[data-end]");
        if (!els.length) return;
        const now = Date.now();
        els.forEach(el => paintDiscountTime(el, now));
    }
    function updateDiscountTimes() {
        const els = document.querySelectorAll(".shc-discount-time[data-end]");
        if (!els.length) return;
        const now = Date.now();
        els.forEach(el => {
            if (el.classList.contains("shc-release-discount-time")) {
                const row = el.closest("div.Panel");
                const lock = el._shcPlace;
                const alive = !!lock && !!lock.host && lock.host.isConnected && el.parentElement === lock.host;
                const noCategory = row && !directLabelOf(row, CATEGORY_LABEL_RE);
                if (!alive) {
                    if (row && !placeDiscountOnCategoryLine(el, row) && !placeDiscountInMidCell(el, row, noCategory)) {
                        if (el._shcMobileAnchor) syncMobileDiscountTop(el);
                        else if (isMobileUI()) placeMobileDiscount(el, row);
                    }
                } else if (el._shcWeakPlace && lock.mode === "lower" && row) {
                    restoreHostStyles(el);
                    if (placeDiscountInMidCell(el, row, noCategory)) el._shcWeakPlace = false;
                } else if (lock.mode === "mid" && row) {
                    pinCountdownRightEdge(row, el);
                } else if (lock.mode === "mobile") {
                    syncMobileDiscountTop(el);
                }
            }
            paintDiscountTime(el, now);
        });
    }

    const scheduleDiscountPlaces = throttle(updateDiscountTimes, 500);

    const CATEGORY_LABEL_RE = /^(?:我的类别|我的類別|我的分类|我的分類|my categories)\s*[:：]?$/i;
    const RELEASE_LABEL_RE = /^(?:发行日期|發行日期|release date)\s*[:：]?$/i;
    const CART_LABEL_RE = /^(?:添加至购物车|添加到购物车|添加购物车|加入购物车|在购物车中|add to cart|in cart)\s*$/i;
    const PREORDER_LABEL_RE = /^(?:预购|預購|pre-?purchase)$/i;
    function directText(el) {
        return [ ...el.childNodes ].filter(node => node.nodeType === 3)
            .map(node => node.nodeValue).join("").trim();
    }
    function directLabelOf(row, pattern) {
        for (const label of row.querySelectorAll("div,span,button,a")) {
            if (pattern.test(directText(label))) return label;
        }
        return null;
    }

    let steamMobileCache = new WeakMap;
    function steamMobileLayout(row) {
        if (!row) return null;
        const cached = steamMobileCache.get(row);
        if (cached !== undefined) return cached;
        const panel = row.querySelector("div.Panel");
        const areas = panel && getComputedStyle(panel).gridTemplateAreas;
        if (!areas || areas === "none") return null;
        const purchaseRow = (areas.match(/"[^"]+"/g) || []).find(area => /\bpurchase\b/.test(area));
        if (!purchaseRow) return null;
        const result = (purchaseRow.match(/\bpurchase\b/g) || []).length > 1;
        steamMobileCache.set(row, result);
        return result;
    }
    function invalidateSteamMobile() { steamMobileCache = new WeakMap; }
    function mobileLayoutOf(row) { return steamMobileLayout(row) ?? isMobileUI(); }
    const DISCOUNT_PURCHASE_STYLES = [ "position", "paddingTop" ];
    function restoreDiscountPurchase(el) {
        const saved = el._shcDiscountPurchase;
        if (saved) {
            DISCOUNT_PURCHASE_STYLES.forEach(key => { saved.host.style[key] = saved.styles[key]; });
            delete el._shcDiscountPurchase;
        }
        const wrap = el._shcCartWrap;
        if (wrap) {
            wrap.host.style.flexWrap = wrap.value;
            delete el._shcCartWrap;
        }
    }
    function removeDiscountTime(el) {
        restoreDiscountPurchase(el);
        restoreHostStyles(el);
        el.remove();
    }
    function copyDiscountTextStyle(target, source) {
        const style = getComputedStyle(source);
        for (const property of ["fontFamily", "fontSize", "fontWeight", "fontStyle", "lineHeight", "letterSpacing", "color"]) {
            target.style[property] = style[property];
        }
        return style;
    }
    function syncRowDiscountTime(row, info) {
        let el = row.querySelector(".shc-release-discount-time");
        const current = info && (info.current || (info.regionLocked ? info : null));
        const valid = current && Number(current.cut) > 0 && Number.isFinite(current.discountEndsAt) && current.discountEndsAt > Date.now();
        if (!valid) {
            if (el) removeDiscountTime(el);
            return;
        }
        const commit = () => {
            el.dataset.end = String(current.discountEndsAt);
            paintDiscountTime(el);
        };
        const releaseLabel = directLabelOf(row, RELEASE_LABEL_RE);
        const releaseRow = releaseLabel && releaseLabel.parentElement;
        const categoryLabel = directLabelOf(row, CATEGORY_LABEL_RE);
        const steamMobile = steamMobileLayout(row);
        const mobile = steamMobile === true || isMobileUI();
        const priceHost = mobile ? row.querySelector(".shc-price") : null;
        const cartLabel = mobile ? directLabelOf(row, CART_LABEL_RE) : null;
        const cartControl = cartLabel && (cartLabel.closest("a,button") || cartLabel);
        const cartHost = cartControl && cartControl.parentElement;
        if (!categoryLabel && !releaseRow && !priceHost && !cartHost) {
            if (el) removeDiscountTime(el);
            return;
        }
        if (!el) {
            el = document.createElement("span");
            el.className = "shc-discount-time shc-release-discount-time";
        } else if (mobile && discountPlaceAlive(el, row, mobile)) {
            const locked = discountPartElements(el);
            const source = categoryLabel || releaseLabel || priceHost || cartHost;
            if (source) {
                copyDiscountTextStyle(el, source);
                copyDiscountTextStyle(locked.label, source);
                copyDiscountTextStyle(locked.value, (releaseLabel && releaseLabel.nextElementSibling) || source);
            }
            commit();
            return;
        }
        restoreDiscountPurchase(el);
        const parts = discountPartElements(el);
        const textSource = categoryLabel || releaseLabel || priceHost || cartHost;
        const native = copyDiscountTextStyle(el, textSource);
        copyDiscountTextStyle(parts.label, textSource);
        const nativeValue = releaseLabel && releaseLabel.nextElementSibling;
        copyDiscountTextStyle(parts.value, nativeValue || textSource);
        let textGap = Number.parseFloat(native.marginRight);
        if (!Number.isFinite(textGap)) textGap = 6;
        if (releaseLabel && nativeValue) {
            const labelRect = releaseLabel.getBoundingClientRect();
            const valueRect = nativeValue.getBoundingClientRect();
            const measured = valueRect.left - labelRect.right;
            if (measured > 0 && measured <= 32) textGap = measured;
        }
        if (textGap <= 0 && releaseRow) {
            const nativeGap = Number.parseFloat(getComputedStyle(releaseRow).columnGap);
            if (Number.isFinite(nativeGap) && nativeGap > 0) textGap = nativeGap;
        }
        if (textGap <= 0) textGap = 6;
        parts.label.style.marginRight = `${textGap}px`;
        el.style.left = el.style.top = el.style.height = el.style.right = "";
        el.style.width = el.style.maxWidth = el.style.margin = el.style.flex = el.style.gridColumn = el.style.transform = "";
        el.style.overflow = el.style.textOverflow = el.style.whiteSpace = el.style.alignItems = el.style.zIndex = "";
        el.style.position = mobile ? "static" : "";
        el.style.display = "";
        el._shcMobileAnchor = null;
        el._shcCategoryLine = null;
        el._shcMidCell = null;
        el._shcWeakPlace = false;
        el._shcPlace = null;
        if (placeDiscountOnCategoryLine(el, row)) {
            commit();
            return;
        }

        if (!categoryLabel && placeDiscountInMidCell(el, row, true)) {
            commit();
            return;
        }
        if (mobile) {
            if (placeDiscountInMidCell(el, row, !categoryLabel) || placeMobileDiscount(el, row)) {
                commit();
                return;
            }
            const lower = priceHost && priceHost.parentElement;
            if (lower && /\blower\b/.test(getComputedStyle(lower).gridArea)) {
                el.style.margin = "0 0 2px";
                el.style.textAlign = "right";
                el.style.overflow = "hidden";
                el.style.textOverflow = "ellipsis";
                el.style.alignSelf = "flex-end";
                noteHostStyle(el, priceHost, [ "alignSelf" ]);
                priceHost.style.alignSelf = "flex-end";
                if (el.parentElement !== lower || el.nextElementSibling !== priceHost) lower.insertBefore(el, priceHost);
                el._shcCategoryLine = lower;

                el._shcWeakPlace = true;
                lockDiscountPlace(el, row, lower, "lower", true);
                commit();
                return;
            }
            el.style.display = "none";
            commit();
            return;
        }
        if (cartHost) {
            let purchaseHost = cartHost;
            while (purchaseHost && purchaseHost !== row && getComputedStyle(purchaseHost).gridColumn !== "purchase") {
                purchaseHost = purchaseHost.parentElement;
            }
            if (purchaseHost === row) purchaseHost = null;
            const preorderLabel = purchaseHost && [ ...purchaseHost.children ].find(child => PREORDER_LABEL_RE.test(directText(child)));
            if (purchaseHost) {
                el._shcDiscountPurchase = {
                    host: purchaseHost,
                    styles: Object.fromEntries(DISCOUNT_PURCHASE_STYLES.map(key => [ key, purchaseHost.style[key] ]))
                };
                el.style.position = "absolute";
                el.style.left = "0px";
                el.style.width = "max-content";
                el.style.margin = "0";
                if (getComputedStyle(purchaseHost).position === "static") purchaseHost.style.position = "relative";
                purchaseHost.style.paddingTop = preorderLabel ? "" : "20px";
                purchaseHost.insertBefore(el, purchaseHost.firstChild);
                const hostRect = purchaseHost.getBoundingClientRect();
                const preorderRect = preorderLabel && preorderLabel.getBoundingClientRect();
                const countdownHeight = el.getBoundingClientRect().height || 16;
                const top = preorderRect ? preorderRect.top - hostRect.top + (preorderRect.height - countdownHeight) / 2 : (18 - countdownHeight) / 2;
                el.style.top = `${top}px`;
            } else {
                if (el.parentElement !== cartHost || el.nextElementSibling !== cartControl) {
                    cartHost.insertBefore(el, cartControl);
                }
                const hostRect = cartHost.getBoundingClientRect();
                const cartRect = cartControl.getBoundingClientRect();
                const left = Math.max(0, Math.round((cartRect.left - hostRect.left) * 100) / 100);
                const width = `calc(100% - ${left}px)`;
                el.style.width = width;
                el.style.margin = `0 0 8px ${left}px`;
                const hostStyle = getComputedStyle(cartHost);
                if (hostStyle.display.includes("flex")) {
                    el.style.flex = `0 0 ${width}`;
                    if (hostStyle.flexWrap === "nowrap") {
                        el._shcCartWrap = { host: cartHost, value: cartHost.style.flexWrap };
                        cartHost.style.flexWrap = "wrap";
                    }
                }
                if (hostStyle.display.includes("grid")) el.style.gridColumn = "1 / -1";
            }
            commit();
            return;
        }
        if (priceHost) {
            if (el.parentElement !== priceHost || priceHost.firstElementChild !== el) {
                priceHost.insertBefore(el, priceHost.firstChild);
            }
            commit();
            return;
        }
        noteHostStyle(el, releaseRow, [ "position" ]);
        if (getComputedStyle(releaseRow).position === "static") releaseRow.style.position = "relative";
        if (el.parentElement !== releaseRow) releaseRow.appendChild(el);
        const releaseRect = releaseRow.getBoundingClientRect();
        const labelRect = releaseLabel.getBoundingClientRect();
        const categoryRow = categoryLabel && categoryLabel.parentElement;
        const gap = categoryRow ? releaseRect.top - categoryRow.getBoundingClientRect().bottom : 24;
        const height = releaseRect.height || 16;
        const top = gap >= height ? -(gap + height) / 2 : -(height + 4);
        el.style.left = `${Math.max(0, labelRect.left - releaseRect.left)}px`;
        el.style.top = `${Math.round(top * 100) / 100}px`;
        el.style.height = `${height}px`;
        commit();
    }
    function fillPriceElement(div, info, state, mobile, fmt) {
        const compact = mobile ? " compact" : "";
        if (state === "locked") {
            div.className = `shc-price locked${compact}`;
            div.textContent = T.regionLocked;
            return;
        }

        const plain = isNoDiscountGame(info);
        const newLow = !!info.newLow && !plain;
        const atLow = isAtHistoricalLow(info.lowest, info.current);
        const stateCls = newLow ? " at-low" : (atLow || plain) ? " at-historical-low" : "";
        div.className = `shc-price${compact}${stateCls}`;
        const priceText = fmt || formatPrice;
        const line = (cls, label, entry) => {
            if (!entry || !entry.price) return "";
            const cut = Number(entry.cut) > 0 ? `-${entry.cut}%` : "";
            return `<span class="${cls}">${label}${priceText(entry.price.amount, entry.price.currency)}${cut ? ` <span class="shc-discount">${cut}</span>` : ""}</span>`;
        };
        if (newLow) {
            const below = isCurrentBelowLowest(info);
            const newEntry = below ? info.current : (info.lowest || info.current);
            const oldEntry = below ? info.lowest : prevLowOf(info);
            const oldLine = oldEntry ? line("shc-mobile-currentline", T.oldLow, oldEntry) : "";
            div.innerHTML = line("shc-mobile-lowline", T.newLow, newEntry) + oldLine;
        } else {
            const lowLine = (info.lowest && info.lowest.price)
                ? line("shc-mobile-lowline", T.lowest, info.lowest)
                : (info.lowFailed ? `<span class="shc-mobile-lowline shc-low-failed">${T.lowFailed}</span>` : "");
            div.innerHTML = lowLine + line("shc-mobile-currentline", T.current, info.current);
        }
    }
    function createPriceElement(info, state, mobile, fmt) {
        const div = document.createElement("div");
        fillPriceElement(div, info, state, mobile, fmt);
        return div;
    }

    const PRICE_BASE_CLASSES = [ "shc-price", "locked", "at-low", "at-historical-low", "compact" ];
    function reusePriceBlock(el, info, state, sig, fmt) {
        if (!el.isConnected || !el.parentElement) return false;
        if (el.dataset.layoutVersion !== String(priceLayoutVersion)) return false;
        if ((state === "locked") !== el.classList.contains("locked")) return false;
        const keep = [ ...el.classList ].filter(c => PRICE_BASE_CLASSES.indexOf(c) < 0);
        fillPriceElement(el, info, state, el.classList.contains("mobile-info"), fmt);
        if (keep.length) el.classList.add(...keep);
        el.dataset.sig = sig;
        return true;
    }
    function priceSignature(info) {
        const part = entry => entry && entry.price ? `${entry.price.amount}|${entry.price.currency}|${entry.cut || 0}` : "";
        return `${part(info.lowest)}|${part(info.current)}|${part(prevLowOf(info))}|${info.newLow ? 1 : 0}|${info.lowFailed ? 1 : 0}`;
    }
    function rowState(info) {
        if (!info || info.noPrice) return "";
        if (info.regionLocked) return "locked";
        return hasAnyPrice(info) ? "price" : "";
    }
    function misplacedPrice(el, row, link) {
        const rowW = row.getBoundingClientRect().width;
        if (!rowW) return false;
        const host = el.parentElement;
        if (!host) return false;
        const rect = el.getBoundingClientRect();
        if (rect.width < 40 && rect.height > 90) return true;
        if (rect.width < 80 && rect.height > Math.max(90, rect.width * 2)) return true;
        if (el.classList.contains("locked")) return false;
        const wantMobile = mobileLayoutOf(row);
        if (el.classList.contains("mobile-info") !== !!wantMobile) return true;

        if (!el.classList.contains("mobile-info") && rect.width > rowW * .7) {
            if (findPriceLeaf(row, false)) return true;
        }
        if (el.classList.contains("side") || el.classList.contains("mobile-info")) return false;
        if (getComputedStyle(host).display.includes("grid") && rect.width < 40) return true;
        return rowHost(row, link) !== row && !!findPriceLeaf(row, false);
    }

    function paintRow(row) {
        if (!row.isConnected) {
            visibleRows.delete(row);
            return;
        }

        if (lowOnly && drawerOwnMode) return;
        if (row.closest && row.closest("#shc-own-drawer")) return;
        let link = null;
        const appidAttr = row.getAttribute("data-appid");
        let r = appidAttr ? { key: `app/${appidAttr}`, id: appidAttr } : null;
        if (!r) {
            link = rowLink(row);
            r = link && keyOfHref(link.href);
        }
        if (!r) return;
        if (lowOnly && markRowLow(row, r.id) !== "1") {
            const stale = row.querySelector(".shc-price");
            if (stale) {
                restoreHostStyles(stale);
                stale.remove();
            }
            return;
        }

        if (row._shcPaintE === paintEpoch
            && row._shcPaintK === r.key
            && row._shcPaintV === dataVersion && row._shcPaintL === priceLayoutVersion) return;
        row._shcPaintE = paintEpoch;
        row._shcPaintK = r.key;
        row._shcPaintV = dataVersion;
        row._shcPaintL = priceLayoutVersion;
        const info = prices[r.key];

        const discountInfo = info && (info.current || (info.regionLocked ? info : null));
        const needDiscount = !!(discountInfo && Number(discountInfo.cut) > 0
            && Number.isFinite(discountInfo.discountEndsAt) && discountInfo.discountEndsAt > Date.now());
        if (!scrolling && (needDiscount || row.querySelector(".shc-release-discount-time"))) {
            const discStamp = `${r.key}#${needDiscount ? discountInfo.discountEndsAt : "none"}#${priceLayoutVersion}`;
            const nowD = performance.now();
            if (row._shcDiscStamp !== discStamp || nowD - (row._shcDiscAt || 0) > 1000) {
                syncRowDiscountTime(row, info);
                row._shcDiscStamp = discStamp;
                row._shcDiscAt = nowD;
            }
        }
        const state = rowState(info);

        if (!scrolling && (!state || !(mobileLayoutOf(row)))) {
            row.querySelectorAll(".shc-mobile-price-card").forEach(card => card.classList.remove("shc-mobile-price-card"));
        }
        const existing = row.querySelector(".shc-price");
        if (!state) {
            if (existing) {
                restoreHostStyles(existing);
                existing.remove();
            }
            return;
        }
        if (state !== "locked" && !existing && !row._shcNativeBypass && (lowOnly || getComputedStyle(row).display !== "none")) {
            if (nativeWaiters.has(row)) return;

            if (nativeWaiters.size < MAX_NATIVE_WAITERS) { waitNativeThenPaint(row); return; }
        }
        const sig = state === "price" ? priceSignature(info) : state;
        const stamp = sig + "#" + priceLayoutVersion;
        if (row._shcStamp !== stamp) {
            row._shcStamp = stamp;
            row._shcRebuilds = 0;
        }
        let knownMisplaced = false;
        if (existing && existing.dataset.sig === sig && existing.dataset.layoutVersion === String(priceLayoutVersion)) {
            if (scrolling) return;
            const now = performance.now();
            const due = row._shcPlacedOk === undefined || (row._shcDirty && now - (row._shcPlacedAt || 0) > 400);
            if (due) {
                const ok = !misplacedPrice(existing, row, link || rowLink(row));
                row._shcPlacedOk = ok;
                row._shcPlacedAt = now;
                row._shcDirty = false;
                if (ok) return;
                row._shcRebuilds = 0;
                knownMisplaced = true;
            } else {
                if (row._shcPlacedOk) return;
                if ((row._shcRebuilds || 0) >= 3) return;
                knownMisplaced = true;
            }
        }
        if (existing) {
            if (!knownMisplaced && reusePriceBlock(existing, info, state, sig)) {
                row._shcPlacedOk = true;
                row._shcPlacedAt = performance.now();
                row._shcDirty = true;
                if (needDiscount && !scrolling) syncRowDiscountTime(row, info);
                return;
            }
            restoreHostStyles(existing);
            existing.remove();
            row._shcRebuilds = (row._shcRebuilds || 0) + 1;
        }

        row._shcPlacedOk = true;
        row._shcPlacedAt = performance.now();
        row._shcDirty = true;

        if (!takeInsertSlot(scrolling ? 1 : 4)) {
            row._shcPaintE = -1;
            deferRow(row);
            return;
        }
        if (!link) link = rowLink(row);
        insertPriceLine(row, link, info, state);
        if (needDiscount && !scrolling) syncRowDiscountTime(row, info);
    }
    let dirtyRows = null;
    function addDirtyRow(row) {
        if (!dirtyRows) {
            dirtyRows = new Set;
            requestAnimationFrame(() => {
                dirtyRows.forEach(r => { r._shcDirty = true; });
                dirtyRows = null;
            });
        }
        dirtyRows.add(row);
    }
    function noteHostStyle(el, host, props) {
        const list = el._shcHostStyles || (el._shcHostStyles = []);
        if (list.some(item => item.host === host)) return;
        list.push({ host: host, props: Object.fromEntries(props.map(p => [ p, host.style[p] ])) });
    }
    function restoreHostStyles(el) {
        const list = el._shcHostStyles;
        if (!list) return;
        list.forEach(item => {
            if (!item.host || !item.host.isConnected) return;
            Object.keys(item.props).forEach(p => { item.host.style[p] = item.props[p]; });
        });
        delete el._shcHostStyles;
    }
    let scrolling = false;
    let scrollIdleTimer = null;
    let lastLowSyncAt = 0;
    let lastInjectAt = 0;
    let paintEpoch = 0;
    let rowsHostCache = null;
    let insertBudgetAt = 0;
    let insertBudgetCount = 0;
    const deferredRows = new Set();
    let deferredQueued = false;

    const NATIVE_WAIT_MS = 1200;
    const MAX_NATIVE_WAITERS = 12;
    const nativeWaiters = new Map();

    function rowNativePriceReady(row) {
        if (!(lowOnly && row.getAttribute("data-shc-low") === "1") && row.offsetParent === null) return true;
        const links = row.querySelectorAll('a[href*="/app/"]');
        for (const a of links) {
            if (a.closest(".shc-price")) continue;
            const t = (a.textContent || "").trim();
            if (t && PRICE_HINT_RE.test(t)) return true;
        }
        return false;
    }
    function clearNativeWait(row) {
        const w = nativeWaiters.get(row);
        if (!w) return;
        clearTimeout(w.timer);
        try { w.mo.disconnect(); } catch (e) {  }
        nativeWaiters.delete(row);
    }
    function waitNativeThenPaint(row) {
        if (nativeWaiters.has(row)) return;
        const w = { timer: 0, mo: null, queued: false };
        const settle = () => {
            if (nativeWaiters.get(row) !== w) return;
            clearNativeWait(row);
            if (!row.isConnected || row.querySelector(".shc-price")) return;
            row._shcPaintE = -1;
            row._shcNativeBypass = true;
            try { paintRow(row); } finally { row._shcNativeBypass = false; }
        };

        const check = () => {
            if (w.queued) return;
            w.queued = true;
            requestAnimationFrame(() => {
                w.queued = false;
                if (nativeWaiters.get(row) !== w) return;
                if (!row.isConnected || row.querySelector(".shc-price")) { clearNativeWait(row); return; }
                if (rowNativePriceReady(row)) settle();
            });
        };
        w.mo = new MutationObserver(check);

        w.mo.observe(row, { childList: true, subtree: true });
        w.timer = setTimeout(settle, NATIVE_WAIT_MS);
        nativeWaiters.set(row, w);
        check();
    }

    function takeInsertSlot(limit) {
        const now = performance.now();
        if (now - insertBudgetAt > 16) { insertBudgetAt = now; insertBudgetCount = 0; }
        if (insertBudgetCount >= (limit || 2)) return false;
        insertBudgetCount++;
        return true;
    }
    function deferRow(row) {
        deferredRows.add(row);
        if (deferredQueued) return;
        deferredQueued = true;
        requestAnimationFrame(pumpDeferred);
    }
    function pumpDeferred() {
        deferredQueued = false;
        paintEpoch++;
        const list = [ ...deferredRows ];
        deferredRows.clear();
        for (const row of list) {
            if (!row.isConnected) continue;
            if (!takeInsertSlot(scrolling ? 1 : 4)) { deferredRows.add(row); continue; }
            row._shcPaintE = -1;
            paintRow(row);
        }
        if (deferredRows.size) {
            deferredQueued = true;
            requestAnimationFrame(pumpDeferred);
        }
    }
    function cachedRowsHost() {
        if (rowsHostCache && rowsHostCache.isConnected) return rowsHostCache;
        rowsHostCache = rowsHost();
        return rowsHostCache;
    }
    function noteScroll() {
        scrolling = true;
        clearTimeout(scrollIdleTimer);
        scrollIdleTimer = setTimeout(() => {
            scrolling = false;

            document.querySelectorAll(ROW_SELECTOR).forEach(row => {
                row._shcDiscAt = 0;
                row._shcPlacedAt = 0;
                row._shcDirty = true;
            });
            flushRowsChunked();
            scheduleDiscountPlaces();
        }, 180);
    }

    function flushRowsChunked() {
        const token = ++flushToken;
        const all = [ ...document.querySelectorAll(ROW_SELECTOR) ];

        const vh = window.innerHeight || document.documentElement.clientHeight || 0;
        if (lowOnly) all.forEach(row => markRowLow(row));
        const near = [];
        const far = [];
        for (const row of all) {
            if (lowOnly && row.getAttribute("data-shc-low") !== "1") continue;
            const rect = row.getBoundingClientRect();
            (rect.bottom >= -200 && rect.top <= vh + 200 ? near : far).push(row);
        }
        const rows = [ ...near, ...far ];
        let i = 0;
        const step = () => {
            if (token !== flushToken) return;
            paintEpoch++;

            const end = Math.min(i + 2, rows.length);
            for (; i < end; i++) paintRow(rows[i]);
            if (i < rows.length) requestAnimationFrame(step);
        };
        step();
    }
    let flushToken = 0;
    let paintQueued = false;
    function paintVisibleRows() {
        if (paintQueued) return;
        paintQueued = true;
        requestAnimationFrame(() => {
            paintQueued = false;
            paintEpoch++;
            const rows = [ ...document.querySelectorAll(ROW_SELECTOR) ];
            if (!scrolling) { rows.forEach(paintRow); return; }

            const vh = window.innerHeight || document.documentElement.clientHeight || 0;

            const margin = 200;

            if (lowOnly) rows.forEach(row => markRowLow(row));
            const near = [];
            for (const row of rows) {
                if (lowOnly && row.getAttribute("data-shc-low") !== "1") continue;
                const rect = row.getBoundingClientRect();
                if (rect.bottom >= -margin && rect.top <= vh + margin) near.push(row);
            }
            near.forEach(paintRow);
        });
    }
    const rowObserver = IS_CART_PAGE ? null : new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (e.isIntersecting) {
                visibleRows.add(e.target);
                paintRow(e.target);
                scheduleQueuePrices();
            } else visibleRows.delete(e.target);
        });
    }, { rootMargin: "300px 0px" });
    function observeRows() {
        if (!rowObserver) return;
        document.querySelectorAll(ROW_SELECTOR).forEach(row => {
            if (observedRows.has(row)) return;
            observedRows.add(row);
            rowObserver.observe(row);
        });
    }
    let progressTextTimer = null;
    function setProgress(text, loading = true, transition = false) {
        const div = getProgressDiv();
        const label = div.querySelector(".shc-wishlist-progress-text");
        if (label && label.dataset.text !== text) {
            label.dataset.text = text;
            clearTimeout(progressTextTimer);
            progressTextTimer = null;
            if (transition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                label.classList.add("changing");
                progressTextTimer = setTimeout(() => {
                    label.textContent = text;
                    label.classList.remove("changing");
                    progressTextTimer = null;
                }, 150);
            } else {
                label.textContent = text;
                label.classList.remove("changing");
            }
        }
        div.classList.toggle("loading", loading);
        div.classList.add("show");
    }
    function scrollWishlistToTop(smooth = true) {
        const options = { top: 0, behavior: smooth ? "smooth" : "auto" };
        const host = scrollHostOf(document.querySelector(ROW_SELECTOR));
        if (host) {
            if (typeof host.scrollTo === "function") host.scrollTo(options);
            else host.scrollTop = 0;
        }
        window.scrollTo(options);
    }
    const CAT_SPINNER = '<svg viewBox="190 208 1158 1163" aria-hidden="true" focusable="false"><path fill="currentColor" d="M535,541c-.25-7.56,1.82-42.42,9.92-44.8c7.93-2.33,44.19,28.34,50.16,33.34c3.56,2.99,7.06,6.14,9.55,10.12c2.27,3.63,3.49,8.48,6.71,11.32c4.03,3.55,10.1,5.42,14.71,8.32c9.48,5.95,17.53,13.83,24.37,22.65c11.08,14.28,17.48,30.17,26.45,45.56c9.99,17.14,27.3,30.26,44.81,38.96c59.34,29.52,108.99,16.11,170.13,26.66c36.67,6.33,78.62,23.68,108.33,46.21c69.23,52.52,110.51,145.42,112.92,231.25c.78,27.88-.03,55.18-8.35,82.05c-1.67,5.39-7.59,17.32-6.37,22.43c.11,.46,.38,1.58,.66,1.93c4.37,5.32,15.42,.62,20.16-1.58c23.42-10.86,39.26-31.74,48.53-55.3c7.7-19.56,10.83-39.43,10.67-60.39c-.31-40.73-11.21-65.32-30.61-100.19c-8.44-15.16-16.33-29.06-21.54-45.79c-5.07-16.26-6.28-32.04-6.5-48.96c-.29-21.45,5.14-42.59,17.54-60.29c13.97-19.92,27.51-27.14,52.08-26.18c14.61,.58,24.88,13.99,23.86,28.1c-.3,4.16-1.71,8.84-4.55,11.99c-9.92,10.99-22.1,8.77-27.41,26.14c-1.87,6.11-1.64,12.44-1.58,18.76c.39,37.71,22.8,65.15,37.73,97.94c9.23,20.26,16.43,41.76,20.68,63.64c5.6,28.84,3.21,57.65-2.49,86.25c-6.12,30.76-18.13,62.16-38.18,86.6c-19.51,23.79-40.73,41.13-70.22,51.02c-15.34,5.14-32.01,5.5-48.03,5.12c-6.98-.16-14.88-1.14-21.78-.34c-5.19,.61-6.65,3.58-10.36,6.46c-4.94,3.83-13.63,5.73-19.71,6.55c-13.14,1.77-27.14,.92-40.41,.92c-22.23,0-44.46,0-66.69,.05c-22.62,.05-45.24,.15-67.86,.11c-9.29-.01-21.01,1.56-29.87-.9c-6.86-1.91-11.29-8.03-12.46-14.73c-5.46,.24-13.77,1.53-18.95-.52c-15.57-6.18-14.72-29.49-1.2-37.3c2.2-1.28,4.58-1.89,7.09-2.13c9.54-.92,86.49-.91,92.06,.95c0-.66,0-1.32,0-2c-9.57-1.1-21.82-9.5-29.78-14.84c-25.01-16.76-45.48-42.76-47.92-73.74c-.6-7.55,3.04-19.16-2.05-25.27c-5.76-6.92-65.49-32.04-77.25-36.15c-10.54,20.18-17.45,43.31-25.49,64.63c-10.25,27.21-21.69,53.93-31.99,81.11c-4.58,12.09-14.14,43.46-21.28,51.37c-6.15,6.79-18.49,8.88-27.12,9.19c-7.02,.25-14.07,.1-21.09,.19c-14.26,.19-34.23,2.03-37.86-16.32c-2.4-12.11,6.32-24.91,18.02-28.37c5.53-1.63,16.1,.84,19.92-3.32c2.93-3.19,4.96-12.13,5.94-16.37c2.01-8.61,3.08-17.54,4.49-26.27c2.23-13.73,4.58-27.42,6.6-41.19c2.87-19.51,6.6-38.91,8.14-58.59c1.02-13,1.14-26.09-.28-39.06c-57.49,1.03-110.84-16.8-164.32-35.81c-15.42-5.48-42.88-17.23-58.16-18.38c-21.89-1.65-40.94,16.61-62.75,9.02c-.6-.2-1.18-.43-1.76-.69c-32.39-14.09-22.93-52.14,7.33-61.53c7.38-2.29,12.25,1.22,18.62,0c2.73-.52,4.73-2.03,7.12-3.29c3.43-1.79,7.85-2.65,11.67-3.11c8.52-1.04,17.47-.53,26.05-.3c16.15,.45,32.28,1.42,48.39,2.57c29.24,2.09,58.75,3.67,87.81,7.52c-8.44-20.73-8.81-42.56-8.29-64.65c.3-12.66,6.61-23.74-.71-36.35c-9.26-15.95-31.79-2.83-44.77-.26c-7.66,1.51-16.58,1.31-23.85-1.8c-5.03-2.15-10.39-5.88-13.4-10.49c-1.21-1.87-1.93-4.14-3.62-5.66c-1.49-1.35-3.6-2.06-5.32-3.09c-2.88-1.73-5.44-3.94-7.63-6.48c-3.4-3.93-11.91-17.93-12.21-22.85c-.1-1.62,1.22-3.07,2.15-4.26c3.76-4.82,6.55-10.77,8.23-16.64c2.58-9.01,2.16-17.66,2.47-26.88c.69-20.79,8.29-39.2,22.18-54.66c4.86-5.41,10.35-12.36,17.77-13.93c-2.49-10.86-12.41-46.59-10-56c15.48,1.62,47.03,22.77,62,31Z"/><path fill="currentColor" d="M351.49,1192.31c-4.88-4.28-9.03-9.91-13.52-14.67c-30.45-32.27-56.33-69.88-77.21-108.97c-33.02-61.78-55.41-130.74-63.1-200.47c-2.57-23.31-3.14-46.63-3.09-70.06c.04-20.07,.14-40.17,2.11-60.16c10.95-110.84,55.31-218.46,123.85-306.01C440.66,278.5,626.91,197.24,821.13,214.7c142.56,12.81,276.51,80.03,372.49,185.99c29.4,32.46,53.75,67.04,75.29,105.13c19.27,34.07,35.92,68.67,47.5,106.18c3.77,12.18,6.51,24.43,9.57,36.79c3.01,12.18,6.26,24.09,8.54,36.46c5.28,28.65,7.54,57.78,8.38,86.87c1.5,51.9-1.7,102.43-13.2,153.19c-49.14,216.79-220.14,382.81-437.09,428.68c-14.58,3.08-29.02,6.2-43.81,8.14c-24,3.14-48.23,4.12-72.41,4.28c-94.78,.63-183.04-17.13-268.37-59.38c-44.56-22.06-84.34-50.17-122.15-82.28c-12.02-10.21-22.2-22.52-34.38-32.44Zm781.74-5.54c9.52-9.52,19.78-18.09,28.96-28.05c26.58-28.85,49.95-61.67,69.35-95.72c31.6-55.47,55.19-123.31,64.39-186.5c4.01-27.55,5.24-55.33,5.26-83.14c.03-47.38-4.66-95.15-16.51-141.13C1240.86,482.22,1114.74,343.7,949.93,283.8c-12.85-4.67-25.28-9.62-38.51-13.26c-33.34-9.17-69.44-15.75-103.95-18.07c-16.44-1.1-33.11-.77-49.59-.68c-126.12,.69-245.15,51.27-339.06,134.22c-9.52,8.41-19.08,16.71-27.98,25.79c-6.49,6.61-12.1,13.74-18.18,20.67c-55.22,63-95.85,139.09-117.77,219.93c-13.07,48.23-18.95,96.4-19.02,146.32c-.03,17.9,.26,35.81,2.12,53.63c2.55,24.53,7.3,48.99,13.18,72.93c6.7,27.26,14.5,54.6,25.36,80.53c34.3,81.9,89.55,153.01,159.52,207.45c126.11,98.13,286.02,133.93,442.52,102.76c81.39-16.21,159.66-50.67,224.29-103.08c10.18-8.26,21.3-16.73,30.37-26.17Z"/></svg>';
    function getProgressDiv(create = true) {
        const all = document.querySelectorAll("#shc-wishlist-progress");
        if (all.length) {
            all.forEach((el, i) => {
                if (i) el.remove();
            });
            return all[0];
        }
        if (!create) return null;
        const div = document.createElement("div");
        div.id = "shc-wishlist-progress";
        div.title = T.backToTopTitle;
        div.setAttribute("role", "button");
        div.tabIndex = 0;
        const icon = document.createElement("span");
        icon.className = "shc-wishlist-progress-icon";
        const mark = document.createElement("span");
        mark.className = "shc-mark";
        mark.innerHTML = CAT_SPINNER;
        icon.append(mark);
        const label = document.createElement("span");
        label.className = "shc-wishlist-progress-text";
        label.setAttribute("aria-live", "polite");
        label.setAttribute("aria-atomic", "true");
        div.append(icon, label);
        let pointerStart = null;
        let tapped = false;
        const cancelTap = () => { tapped = false; };

        window.addEventListener("pointerdown", event => {
            tapped = event.isPrimary && event.button === 0 && div.contains(event.target);
            pointerStart = tapped ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
        }, { capture: true, passive: true });
        const checkPointer = event => {
            if (!pointerStart || event.pointerId !== pointerStart.id) return;
            if (Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 4) tapped = false;
        };
        window.addEventListener("pointermove", checkPointer, { capture: true, passive: true });
        window.addEventListener("pointerup", event => {
            checkPointer(event);
            if (pointerStart && event.pointerId === pointerStart.id) pointerStart = null;
        }, { capture: true, passive: true });
        window.addEventListener("pointercancel", () => {
            cancelTap();
            pointerStart = null;
        }, { capture: true, passive: true });
        window.addEventListener("wheel", cancelTap, { capture: true, passive: true });
        window.addEventListener("scroll", cancelTap, { capture: true, passive: true });
        div.addEventListener("click", event => {
            event.preventDefault();
            event.stopPropagation();
            const activate = event.detail === 0 || tapped;
            tapped = false;
            if (activate) scrollWishlistToTop();
        });
        div.addEventListener("keydown", event => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            event.stopPropagation();
            scrollWishlistToTop();
        });
        document.body.appendChild(div);
        return div;
    }
    function resetAndReload() {
        const wasLowOnly = lowOnly;
        lowOnly = false;
        if (wasLowOnly) {
            invalidateFilteredView();
            syncLowOnly();
            drawerUnmount();
            resetNativePricePlacements();
            if (lastLayoutSig !== null && paintedLayoutSig !== lastLayoutSig) relayoutRows(lastLayoutSig);
            verifyLowOnly();
            repaintRowsAfterToggle();
        }
        generation++;
        wishlistIds.clear();
        pendingIds.clear();
        doneIds.clear();
        checkedIds.clear();
        fetchedKeys.clear();
        failCount.clear();
        expectedCount = 0;
        serverWishlistLoaded = false;
        serverWishlistReady = false;
        progressCompleted = false;
        checkedCountCache = { checked: -1, wish: -1, value: 0 };
        if (progressCompletionTimer) { clearTimeout(progressCompletionTimer); progressCompletionTimer = null; }
        setProgress(T.loadingWishlist, true);
        loadPriceCache();
        document.querySelectorAll(".shc-price").forEach(e => {
            restoreHostStyles(e);
            e.remove();
        });
        document.querySelectorAll(".shc-release-discount-time").forEach(removeDiscountTime);
        paintVisibleRows();
        startCollection();
    }
    let lastMobile = null;
    let lastSteamMobile = null;
    let lastLayoutSig = null;
    let paintedLayoutSig = null;
    function viewportLayoutSig() {
        const w = window.innerWidth || (document.documentElement && document.documentElement.clientWidth) || 0;
        const coarse = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
        const mobile = w > 0 && (w <= 720 || coarse && w <= 900);
        const band = w <= 500 ? 0 : w <= 720 ? 1 : w <= 910 ? 2 : 3;
        return `${mobile ? 1 : 0}|${band}`;
    }

    function resetNativePricePlacements() {
        document.querySelectorAll(ROW_SELECTOR).forEach(row => {
            if (row.closest("#shc-own-drawer")) return;
            row.querySelectorAll(".shc-release-discount-time").forEach(el => removeDiscountTime(el));
            row.querySelectorAll(".shc-price").forEach(el => {
                restoreHostStyles(el);
                restoreDiscountPurchase(el);
                el.remove();
            });
            row.querySelectorAll(".shc-mobile-price-card").forEach(card => {
                card.classList.remove("shc-mobile-price-card");
            });
            row._shcPlacedOk = undefined;
            row._shcPlacedAt = 0;
            row._shcDirty = true;
            row._shcRebuilds = 0;
            row._shcStamp = "";
            row._shcPaintE = -1;
            row._shcPaintL = -1;
            row._shcDiscStamp = "";
            row._shcDiscAt = 0;
        });
    }
    let relayoutSettleTimer = 0;
    let relayoutLateTimer = 0;
    let relayoutFinalTimer = 0;
    function relayoutRows(sig) {
        priceLayoutVersion++;
        invalidateSteamMobile();
        const countdownRows = new Set();
        document.querySelectorAll(".shc-discount-time").forEach(el => {
            const row = el.closest(ROW_SELECTOR);
            if (row && !row.closest("#shc-own-drawer")) countdownRows.add(row);
        });
        resetNativePricePlacements();
        countdownRows.forEach(row => paintRow(row));
        paintVisibleRows();

        drawerRebuildForLayout();

        const forceRecheck = () => {
            invalidateSteamMobile();
            document.querySelectorAll(ROW_SELECTOR).forEach(row => {
                if (row.closest("#shc-own-drawer")) return;
                row._shcPlacedOk = undefined;
                row._shcDirty = true;
                row._shcPlacedAt = 0;
                row._shcPaintE = -1;

                row._shcRebuilds = 0;
                row._shcStamp = "";
            });
            paintVisibleRows();
        };
        clearTimeout(relayoutSettleTimer);
        clearTimeout(relayoutLateTimer);
        clearTimeout(relayoutFinalTimer);
        relayoutSettleTimer = setTimeout(forceRecheck, 320);
        relayoutLateTimer = setTimeout(forceRecheck, 1000);

        relayoutFinalTimer = setTimeout(forceRecheck, 1800);
        if (!(lowOnly && drawerOwnMode)) paintedLayoutSig = sig;
    }
    const scheduleHarvest = debounce(() => {
        syncRows();
        paintVisibleRows();
        scheduleSummary();
    }, 250);
    function applyViewportMode() {
        invalidateMobileUI();
        invalidateSteamMobile();
        scheduleDiscountPlaces();
        const mobile = isMobileUI();
        const sig = viewportLayoutSig();
        const sigChanged = lastLayoutSig !== null && sig !== lastLayoutSig;
        lastLayoutSig = sig;

        const sampled = steamMobileLayout(nativeRows()[0] || null);
        let steamChanged = false;
        if (sampled !== null) {
            steamChanged = lastSteamMobile !== null && sampled !== lastSteamMobile;
            lastSteamMobile = sampled;
        }
        const previous = lastMobile;
        lastMobile = mobile;
        updateBulkCartButton();
        if (previous === null) { paintedLayoutSig = sig; return; }
        if (!sigChanged && !steamChanged) return;
        relayoutRows(sig);
    }
    const dismissedCartDialogs = new WeakSet;
    function dismissSteamCartDialogs() {
        document.querySelectorAll("dialog").forEach(dialog => {
            if (!dialog.querySelector(".AhNg9jT4hrc-") || dismissedCartDialogs.has(dialog) && !dialog.open) return;
            dismissedCartDialogs.add(dialog);
            const closeButton = dialog.querySelector("button");
            if (closeButton) closeButton.click();
            if (dialog.open && typeof dialog.close === "function") dialog.close();
        });
    }
    function isOwnNode(node) {
        const el = node.nodeType === 1 ? node : node.parentElement;
        return !!(el && el.closest(OWN_SELECTOR));
    }
    function isOwnRecord(r) {
        if (isOwnNode(r.target)) return true;
        if (r.type !== "childList") return false;

        const added = r.addedNodes;
        const removed = r.removedNodes;
        if (!added.length && !removed.length) return false;
        for (let i = 0; i < added.length; i++) if (!isOwnNode(added[i])) return false;
        for (let i = 0; i < removed.length; i++) if (!isOwnNode(removed[i])) return false;
        return true;
    }
    function initWishlist(retry = 0) {
        renderEarlyBar();
        updateCollectionProgress();
        if (document.querySelectorAll(ROW_SELECTOR).length === 0) {
            if (retry < 60) setTimeout(() => initWishlist(retry + 1), retry < 20 ? 100 : 250);
            return;
        }
        if (!countryControls) {
            countryControls = document.createElement("div");
            countryControls.id = "shc-country-controls";
            countdownEl = document.createElement("span");
            countdownEl.id = "shc-sale-countdown";
            countdownEl.style.display = "none";
            countryControls.append(countdownEl, createCountryControl(resetAndReload));
            document.body.appendChild(countryControls);
        }
        loadPriceCache();
        applyViewportMode();
        window.addEventListener("resize", debounce(applyViewportMode, 250));
        window.addEventListener("resize", scheduleLockedChipAlign, { passive: true });

        window.addEventListener("scroll", noteScroll, { capture: true, passive: true });
        startCollection();
        startCountdown();
        new MutationObserver(records => {
            paintEpoch++;

            const nowI = performance.now();
            if (nowI - lastInjectAt > 250) { lastInjectAt = nowI; injectStyle(); }
            if (barNode && barNode.dataset.ready === "1" && !barNode.isConnected) insertSummary(barNode, rowsHost());
            if (bulkCartButton && !bulkCartButton.isConnected) updateBulkCartButton();
            const external = records.filter(r => !isOwnRecord(r));
            if (external.length) {
                handleExternalRecords(external);
                paintVisibleRows();
                if (external.some(r => r.type === "childList" || r.type === "attributes")) scheduleHarvest();
                scheduleDiscountPlaces();
                if (document.querySelector(".shc-price.locked.shc-lock-chip")) scheduleLockedChipAlign();
            }
        }).observe(document.body, {
            childList: true, subtree: true,

            attributes: true, attributeFilter: [ "href", "src", "data-appid", "data-index" ]
        });
        document.addEventListener("visibilitychange", () => {
            if (document.hidden) {
                stopTimers();
                flushPriceCache();
                writeRowDataNow();
            } else {
                injectStyle();
                startCountdown();
            }
        });
        window.addEventListener("pagehide", () => {
            flushPriceCache();
            writeRowDataNow();
        });
        document.addEventListener("change", invalidateFilteredView, true);
        document.addEventListener("input", invalidateFilteredView, true);
        new MutationObserver(dismissSteamCartDialogs).observe(document.body, {
            childList: true, subtree: true, attributes: true, attributeFilter: [ "open" ]
        });
        dismissSteamCartDialogs();
    }
    let wishlistItemsPromise = null;

    function nativeStylesReady(timeout = 4000) {
        const links = () => [ ...document.querySelectorAll("link[rel~=\"stylesheet\"]") ];
        const pending = () => links().filter(l => !l.sheet && !l.disabled && !l._shcLoaded);
        if (!pending().length) return Promise.resolve(0);
        return new Promise(resolve => {
            const t0 = performance.now();
            const check = () => {
                if (!pending().length || performance.now() - t0 > timeout) { resolve(Math.round(performance.now() - t0)); return; }
                setTimeout(check, 60);
            };

            links().forEach(l => {
                if (l.sheet) return;
                l.addEventListener("load", () => { l._shcLoaded = true; check(); }, { once: true });
            });
            check();
        });
    }

    // ================= 购物车页 =================
    const CART_RE_REMOVE = /^\s*(移除|Remove)\s*$/i;
    const CART_PRICE_TEXT = /[¥$€£₽₩₪₹]\s?[\d.,]+|\d+[.,]\d{2}/;
    const CART_COUNTRY_CCY = {
        cn: "CNY", jp: "JPY", kr: "KRW", tw: "TWD", hk: "HKD", sg: "SGD", my: "MYR", th: "THB",
        vn: "VND", ph: "PHP", id: "IDR", in: "INR", us: "USD", ca: "CAD", mx: "MXN", br: "BRL",
        ar: "ARS", cl: "CLP", co: "COP", pe: "PEN", gb: "GBP", de: "EUR", fr: "EUR", it: "EUR",
        es: "EUR", nl: "EUR", pl: "PLN", se: "SEK", no: "NOK", dk: "DKK", fi: "EUR", ch: "CHF",
        at: "EUR", cz: "CZK", hu: "HUF", ro: "RON", tr: "TRY", ua: "UAH", ru: "RUB", za: "ZAR",
        au: "AUD", nz: "NZD", il: "ILS", sa: "SAR", ae: "AED", ng: "NGN", kz: "KZT"
    };
    function cartIsRemoveControl(node) { return CART_RE_REMOVE.test((node.textContent || "").trim()); }
    function cartLooksLikePrice(node) {
        if (!node) return false;
        return !!(node.querySelector('[class*="DiscountBox"], [class*="OriginalPrice"]')
            || CART_PRICE_TEXT.test(node.textContent || ""));
    }
    function cartRows() {
        const all = [ ...document.querySelectorAll('button, [role="button"], a') ].filter(cartIsRemoveControl);
        const rows = new Set();
        const countCache = new Map;
        const countIn = node => {
            let n = countCache.get(node);
            if (n === undefined) {
                n = [ ...node.querySelectorAll('button, [role="button"], a') ].filter(cartIsRemoveControl).length;
                countCache.set(node, n);
            }
            return n;
        };
        all.forEach(btn => {
            let node = btn.parentElement, best = null;
            while (node && node !== document.body) {
                if (countIn(node) !== 1) break;
                best = node;
                node = node.parentElement;
            }
            if (best) rows.add(best);
        });
        return [ ...rows ];
    }
    function cartRowItem(row) {
        const links = [ ...row.querySelectorAll("a[href]") ];
        const cover = links.find(a => a.querySelector("img")) || links[0] || null;
        const href = cover ? (cover.getAttribute("href") || "") : "";
        let m = /\/app\/(\d+)/.exec(href);
        if (m) return { kind: "app", id: m[1] };
        m = /\/(sub|bundle)\/(\d+)/.exec(href);
        if (m) {
            const childIds = [ ...new Set(links
                .filter(a => !a.querySelector("img"))
                .map(a => /\/app\/(\d+)/.exec(a.getAttribute("href") || ""))
                .filter(Boolean).map(x => x[1])) ];
            return { kind: m[1], id: m[2], childIds: childIds };
        }
        return null;
    }
    function cartRowAppid(row) {
        const it = cartRowItem(row);
        return it ? it.id : null;
    }
    function cartPlatformHost(row) {
        const icon = row.querySelector(
            'svg[class*="WindowsLogo"], svg[class*="MacOS"], svg[class*="Linux"], svg[class*="SteamOS"], '
            + 'span[title="Windows"] svg, span[title="Mac"] svg, span[title="Linux"] svg');
        if (!icon) return null;
        let node = icon;
        while (node && node.parentElement && node.parentElement !== row) {
            const parent = node.parentElement;
            const hasPriceSibling = [ ...parent.children ].some(c => c !== node && (
                c.querySelector('[class*="DiscountBox"], [class*="OriginalPrice"]')
                || CART_PRICE_TEXT.test(c.textContent || "")));
            if (hasPriceSibling) return node;
            node = parent;
        }
        return null;
    }
    function cartTitleHost(row) {
        const links = [ ...row.querySelectorAll('a[href*="/app/"]') ];
        const named = links.filter(a => {
            const t = (a.textContent || "").trim();
            return t && !CART_PRICE_TEXT.test(t);
        });
        if (named.length) {
            named.sort((a, b) => b.getBoundingClientRect().width - a.getBoundingClientRect().width);
            return named[0];
        }
        const img = row.querySelector("img[alt]");
        return img && img.parentElement ? img.parentElement : null;
    }
    function cartPriceHost(row) {
        const iconBox = cartPlatformHost(row);
        if (!iconBox || !iconBox.parentElement) return null;
        const sib = iconBox.nextElementSibling;
        if (!sib || sib.classList.contains("shc-cart-info")) return null;
        const isPrice = sib.querySelector('[class*="StoreSaleDiscountBox"], [class*="StoreOriginalPrice"]')
            || CART_PRICE_TEXT.test(sib.textContent || "");
        return isPrice ? sib : null;
    }
    function cartPriceHostOf(wrap) {
        if (!wrap) return null;
        const sib = wrap.nextElementSibling;
        if (sib && !sib.classList.contains("shc-cart-info") && cartLooksLikePrice(sib)) return sib;
        const parent = wrap.parentElement;
        if (!parent) return null;
        for (const n of parent.children) {
            if (n === wrap || n.classList.contains("shc-cart-info")) continue;
            if (cartLooksLikePrice(n)) return n;
        }
        return null;
    }
    function cartDiscountAnchorOf(host) {
        if (!host) return null;
        return host.querySelector('[class*="StoreSaleDiscountBox"]') || host;
    }
    function cartInfoOf(host) {
        let node = host && host.parentElement;
        while (node && node !== document.body) {
            const wrap = node.querySelector(".shc-cart-info");
            if (wrap) return wrap;
            node = node.parentElement;
        }
        return null;
    }
    function cartAddRemoveHost(row) {
        const ctrls = [ ...row.querySelectorAll('button, [role="button"], a') ];
        const rm = ctrls.find(b => cartIsRemoveControl(b));
        if (!rm) return null;
        const add = ctrls.find(b => /^\s*(添加|Add)\s*$/i.test((b.textContent || "").trim()));
        if (add && add !== rm) {
            let node = rm;
            while (node && node !== row && !node.contains(add)) node = node.parentElement;
            if (node && node !== row && node.parentElement) return node;
        }
        let node = rm;
        while (node.parentElement && node.parentElement !== row && node.parentElement.children.length < 2) {
            node = node.parentElement;
        }
        return node.parentElement ? node : null;
    }
    function cartAlignCountdown(wrap, host) {
        if (!wrap || !host || !wrap.isConnected || !host.isConnected) return;
        const price = wrap.querySelector(".shc-price");
        if (!price) return;
        host.style.transform = "";
        const delta = price.getBoundingClientRect().left - host.getBoundingClientRect().left;
        if (Number.isFinite(delta)) host.style.transform = `translateX(${Math.round(delta)}px)`;
    }
    function cartAlignInfo(wrap) {
        if (!wrap || !wrap.isConnected) return;
        const host = cartPriceHostOf(wrap);
        if (!host) return;
        const anchor = cartDiscountAnchorOf(host);
        if (!anchor) return;
        wrap.style.transform = "";
        const a = wrap.getBoundingClientRect();
        const b = anchor.getBoundingClientRect();
        if (!a.height || !b.height) return;
        const dy = Math.round((b.top + b.height / 2) - (a.top + a.height / 2));
        wrap.style.transform = dy ? `translateY(${dy}px)` : "";
    }
    function cartAlignAllCountdowns() {
        document.querySelectorAll(".shc-cart-countdown-host").forEach(host => {
            const wrap = cartInfoOf(host);
            if (wrap) cartAlignCountdown(wrap, host);
        });
    }
    function cartAlignAllInfos() {
        document.querySelectorAll(".shc-cart-info").forEach(cartAlignInfo);
    }

    function startCartEnhancer() {
        try { mountCartStyle(); } catch (_) {}

        function storeCountry() {
            try {
                const m = /(?:^|;\s*)steamCountry=([^;]+)/.exec(document.cookie || "");
                if (m) {
                    const v = decodeURIComponent(m[1]).split("|")[0];
                    if (/^[a-z]{2}$/i.test(v)) return v.toLowerCase();
                }
            } catch (_) {}
            try { return String(GM_getValue("steamHistoryCountry", "cn") || "cn").toLowerCase(); } catch (_) { return "cn"; }
        }
        const country = storeCountry();
        // 与愿望单一致：货币优先从 Steam 格式化价格推断，而非按商店国家硬编码
        const currencyOf = po => {
            const hit = CURRENCY_TABLE.find(h => h[0].test(po && po.formatted_final_price || ""));
            return hit ? hit[1] : ((COUNTRIES[country] && COUNTRIES[country].currency) || CART_COUNTRY_CCY[country] || "USD");
        };

        const gmJSON = url => getJSON({ url: url, headers: { Accept: "application/json" }, timeout: 20000 });

        const LOWS_KEY = `steamCartLows_${country}`;
        const lowsStore = (() => {
            const entry = cacheRaw(LOWS_KEY);
            return entry && entry.v === CACHE_SCHEMA && entry.value && typeof entry.value === "object" ? entry.value : {};
        })();
        let lowsDirty = false, lowsTimer = 0;
        const flushLows = () => {
            if (cacheWiped) return;
            if (lowsTimer) return;
            lowsTimer = setTimeout(() => {
                lowsTimer = 0;
                if (!lowsDirty) return;
                lowsDirty = false;
                if (cacheWiped) return;
                try { GM_setValue(LOWS_KEY, { v: CACHE_SCHEMA, t: Date.now(), value: lowsStore }); } catch (_) {}
            }, 1200);
        };
        window.addEventListener("pagehide", () => {
            if (cacheWiped) return;
            if (!lowsDirty) return;
            lowsDirty = false;
            try { GM_setValue(LOWS_KEY, { v: CACHE_SCHEMA, t: Date.now(), value: lowsStore }); } catch (_) {}
        });

        async function fetchItems(appids) {
            const input = {
                ids: appids.map(appid => ({ appid: Number(appid) })),
                context: { language: IS_ZH ? "schinese" : "english", country_code: country.toUpperCase() },
                data_request: { include_basic_info: true, include_release: false, include_all_purchase_options: false }
            };
            const d = await gmJSON(STEAM_GETITEMS + "?input_json=" + encodeURIComponent(JSON.stringify(input)));
            const out = {};
            ((d && d.response) || {}).store_items?.forEach?.(it => {
                if (!it || it.item_type !== 0) return;
                const po = it.best_purchase_option;
                if (!po || po.final_price_in_cents == null) { out[it.id] = { noPrice: true, free: !!it.is_free }; return; }
                out[it.id] = {
                    name: it.name || "",
                    current: {
                        price: { amount: Number(po.final_price_in_cents) / 100, currency: currencyOf(po) },
                        cut: Number(po.discount_pct) > 0 ? Number(po.discount_pct) : 0,
                        regularCents: Number(po.original_price_in_cents ?? po.final_price_in_cents),
                        discountEndsAt: discountEndMs(po),
                        discountStartsAt: discountStartMs(po)
                    }
                };
            });
            return out;
        }

        // 与愿望单共用同一套数据源与限流：augmented 地区 Aug 优先、小黑盒兜底；
        // 其余地区小黑盒优先、硬失败时 Aug 兜底。货币一律来自 API 响应。
        async function fetchAugLow(appid) {
            if (augCoolingDown()) return null;
            try {
                await augGate();
                const d = await fetchPrices({ app: [ Number(appid) ] }, country);
                const e = d && d[`app/${appid}`];
                const lo = e && e.lowest;
                if (!lo || !lo.price) return null;
                return {
                    lowest: lo, prev: e.prevLow || null, originAt: e.lowOriginAt,
                    count: null, pastMin: null, newLow: null, aug: true
                };
            } catch (_) { return null; }
        }

        async function fetchXhhLow(appid, current) {
            if (xhhCoolingDown()) return null;
            try {
                if (!(await xhhThrottle())) return null;
                const parsed = await fetchXhhLowest(Number(appid), country);
                if (!parsed) return null;
                const low = refineLowForRegion(parsed.lowest, current, country);
                return {
                    lowest: low, prev: parsed.prev || null, originAt: parsed.originAt,
                    count: parsed.count, pastMin: parsed.pastMin, newLow: parsed.newLow, aug: false
                };
            } catch (_) { return null; }
        }

        async function fetchLow(appid, current) {
            const id = String(appid);
            const curCcy = current && current.price && current.price.currency;
            // 史低必须能被正确格式化，且币种要和当前价一致；否则宁可提示重新获取。
            const usable = r => {
                const lo = r && r.lowest && r.lowest.price;
                if (!lo || !CURRENCY_SYMBOLS[lo.currency]) return null;
                if (curCcy && lo.currency !== curCcy) return null;
                return r;
            };
            const hit = usable(lowsStore[id]);
            if (hit && Date.now() - (hit.t || 0) < CACHE_TTL.cartLows) return hit;

            let xhhBlocked = false;
            const tryXhh = async () => {
                // 冷却判断统一由 fetchXhhLow 完成，这里只根据结果标记，避免重复检测。
                const parsed = await fetchXhhLow(appid, current);
                if (!parsed) {
                    if (xhhCoolingDown()) xhhBlocked = true;
                    return null;
                }
                return usable(parsed);
            };

            const useAug = !!(COUNTRIES[country] && COUNTRIES[country].lowSource === "augmented");
            let res = null;
            if (useAug) {
                res = usable(await fetchAugLow(appid));
                if (!res) res = await tryXhh();
            } else {
                // 该地区的史低应由小黑盒提供；被封禁时不要静默回退到 Aug 的错误数据。
                res = await tryXhh();
                if (!res && !xhhBlocked) res = usable(await fetchAugLow(appid));
            }
            if (!res) return xhhBlocked ? { blocked: true } : null;
            const out = Object.assign({}, res, { t: Date.now() });
            lowsStore[id] = out;
            lowsDirty = true;
            flushLows();
            return out;
        }

        // 与愿望单保持一致：只显示货币符号（$、¥、₺…），不要 "US$" / "TRY " 这类前缀。
        const fmtPrice = formatPrice;

        const infoCache = new Map;
        const pending = new Map;
        function loadInfo(appid, item) {
            const key = (item && item.kind !== "app" ? item.kind + ":" : "") + appid;
            if (infoCache.has(key)) return Promise.resolve(infoCache.get(key));
            if (pending.has(key)) return pending.get(key);
            const p = (async () => {
                const items = await fetchItems([ appid ]).catch(() => ({}));
                const base = items[appid];
                if (!base || !base.current) { infoCache.set(key, null); return null; }
                const low = await fetchLow(appid, base.current);
                const blocked = !!(low && low.blocked);
                const lowest = blocked ? null : (low ? low.lowest : null);
                const info = {
                    current: base.current,
                    lowest: lowest,
                    prevLow: !blocked && low && low.lowest === lowest ? low.prev : null,
                    lowOriginAt: !blocked && low ? low.originAt : null,
                    lowAt: !blocked && low ? Date.now() : null,
                    lowAtReal: !!(low && low.aug),
                    lowFailed: !(lowest && lowest.price)
                };
                if (low && low.lowest && low.lowest === lowest && !low.aug) bindXhhMeta(info, low);
                else info.newLow = markNewLow(info);
                infoCache.set(key, info);
                return info;
            })().catch(() => { infoCache.set(key, null); return null; });
            pending.set(key, p);
            return p;
        }

        function makeCountdown(end) {
            const cd = document.createElement("span");
            cd.className = "shc-discount-time shc-release-discount-time";
            cd.dataset.end = String(end);
            discountPartElements(cd);
            paintDiscountTime(cd);
            return cd;
        }

        function renderInto(wrap, info) {
            wrap.textContent = "";
            if (!info || !info.current) return;
            wrap.appendChild(createPriceElement(info, "price", false, fmtPrice));
        }

        function renderCountdown(host, info) {
            host.textContent = "";
            if (!info || !info.current) return;
            const end = Number(info.current.discountEndsAt);
            if (!(Number(info.current.cut) > 0) || !Number.isFinite(end) || end <= Date.now()) return;
            host.appendChild(makeCountdown(end));
        }

        async function bundleWindow(item) {
            const childIds = item.childIds || [];
            if (!childIds.length) return null;
            const kids = await fetchItems(childIds.slice(0, 12)).catch(() => ({}));
            const ds = Object.values(kids)
                .map(x => x && x.current)
                .filter(c => c && Number(c.cut) > 0 && Number.isFinite(c.discountEndsAt));
            if (!ds.length) return null;
            return {
                ends: Math.max(...ds.map(c => c.discountEndsAt)),
                starts: Math.min(...ds.map(c => c.discountStartsAt || c.discountEndsAt))
            };
        }

        function mountRow(row) {
            if (row.querySelector(".shc-cart-info")) return;
            const item = cartRowItem(row);
            if (!item) return;
            const appid = item.id;
            item.row = row;

            if (item.kind !== "app") {
                if (row.querySelector(".shc-cart-countdown-host")) return;
                const actions = cartAddRemoveHost(row);
                if (!actions || !actions.parentElement) return;
                const cdHost = document.createElement("div");
                cdHost.className = "shc-cart-countdown-host";
                cdHost.dataset.appid = appid;
                actions.parentElement.insertBefore(cdHost, actions);
                bundleWindow(item).then(win => {
                    if (!win || !(win.ends > Date.now()) || !cdHost.isConnected) return;
                    cdHost.textContent = "";
                    cdHost.appendChild(makeCountdown(win.ends));
                });
                return;
            }

            const priceBox = cartPriceHost(row);
            const iconBox = priceBox ? null : cartPlatformHost(row);
            const host = priceBox || iconBox || cartTitleHost(row);
            if (!host || !host.parentElement) return;
            const wrap = document.createElement("div");
            wrap.className = "shc-cart-info";
            wrap.dataset.appid = appid;
            wrap.dataset.shcAnchor = priceBox ? "price" : iconBox ? "platform" : "title";
            if (priceBox) host.parentElement.insertBefore(wrap, host);
            else host.parentElement.insertBefore(wrap, host.nextSibling);

            const actions = cartAddRemoveHost(row);
            let cdHost = null;
            if (actions && actions.parentElement) {
                cdHost = row.querySelector(".shc-cart-countdown-host");
                if (!cdHost) {
                    cdHost = document.createElement("div");
                    cdHost.className = "shc-cart-countdown-host";
                    cdHost.dataset.appid = appid;
                    actions.parentElement.insertBefore(cdHost, actions);
                }
            }
            loadInfo(appid, item).then(info => {
                renderInto(wrap, info);
                cartAlignInfo(wrap);
                if (cdHost) {
                    renderCountdown(cdHost, info);
                    cartAlignCountdown(wrap, cdHost);
                }
            });
        }
        function scan() {
            cartRows().forEach(mountRow);
        }

        try { window.__shcCartReport = () => cartRows().map(row => ({
            appid: cartRowAppid(row),
            kind: (cartRowItem(row) || {}).kind || null,
            mounted: !!row.querySelector(".shc-cart-info"),
            anchor: (row.querySelector(".shc-cart-info") || {}).dataset ? row.querySelector(".shc-cart-info").dataset.shcAnchor : null,
            countdown: !!row.querySelector(".shc-cart-countdown-host .shc-discount-time"),
            text: (row.textContent || "").replace(/\s+/g, " ").slice(0, 140)
        })); } catch (_) {}

        const start = () => {
            const realign = () => { cartAlignAllCountdowns(); cartAlignAllInfos(); };
            scan();
            realign();

            let resizeRaf = 0;
            window.addEventListener("resize", () => {
                if (resizeRaf) return;
                resizeRaf = requestAnimationFrame(() => { resizeRaf = 0; realign(); });
            }, { passive: true });

            setInterval(() => {
                const nodes = document.querySelectorAll(".shc-cart-info .shc-discount-time, .shc-cart-countdown-host .shc-discount-time");
                if (!nodes.length) return;
                nodes.forEach(el => paintDiscountTime(el));
            }, 1000);
            let timer = null;
            new MutationObserver(() => {
                if (timer) return;
                timer = setTimeout(() => { timer = null; scan(); realign(); }, 300);
            }).observe(document.body || document.documentElement, { childList: true, subtree: true });
        };
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
        else start();
    }

    let booted = false;
    function boot() {
        if (booted) return;
        booted = true;
        try { injectStyle(); watchNativeStyles(); } catch (e) { }

        wishlistItemsPromise = fetchWishlistItems().catch(() => null);

        try { renderEarlyBar(); updateCollectionProgress(); } catch (e) {  }

        nativeStylesReady(3000).then(() => { initWishlist(); });
    }
    if (!IS_CART_PAGE) {
        try { injectStyle(); watchNativeStyles(); } catch (e) {  }

        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
        else boot();
    }
    if (IS_CART_PAGE) {
        try { mountCartStyle(); } catch (_) {}
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", () => {
                try { mountCartStyle(); } catch (_) {}
                startCartEnhancer();
            }, { once: true });
        } else {
            try { mountCartStyle(); } catch (_) {}
            startCartEnhancer();
        }
    }

    // 油猴脚本菜单：清除数据缓存（保留地区记忆与限流状态）
    try {
        if (typeof GM_registerMenuCommand === "function") {
            GM_registerMenuCommand(
                IS_ZH ? "清除缓存" : "Clear cache",
                () => {
                    const n = clearDataCache();
                    const msg = IS_ZH
                        ? `已清除 ${n} 项缓存（地区与限流状态已保留）。请刷新页面重新获取数据。`
                        : `Cleared ${n} cache entries (region & rate-limit state kept). Please reload the page.`;
                    try { alert(msg); } catch (_) { console.info("[SHC] " + msg); }
                }
            );
        }
    } catch (_) {}
})();
