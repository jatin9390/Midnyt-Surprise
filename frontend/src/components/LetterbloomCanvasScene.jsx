import { useEffect, useRef } from 'react';
import { motion as Motion, useReducedMotion } from 'framer-motion';

// Exact palettes from letterbloom_user_code.html (Ember is default index 0)
const PAL = [
    'Ember 1C1C1B D9603A A8A08A FFD0B8 F4EFE6 0E0B0A',
    'Night 0A1520 F2502E 6F8E9E FFC2AE FFFFFF 05080C',
    'Soft 181F2C EB6F70 8AA6A3 FFD6D2 FFFFFF 0B0E15',
    'Field 22301F E8643C B9C79A FFD8C2 F6F1E6 0F160E',
    'Dusk 2A1E2E F07A5A B49AB8 FFD9CC FFF4EE 140D16',
    'Clay 3A2A22 F28C5B C9B79C FFE0CC FFF6EC 1C130E',
    'Linen F1EBE0 D9472B 5E6B4E FFD3C2 1E1B18 1E1B18',
    'Butter F6E7B8 D8432C 4F6B3A FFCDB8 241D14 241D14',
    'Blush F4D6D0 C83A30 6E7F5C FFE1DA 2A1A18 2A1A18',
    'Mono 0B0B0C E9E4DA 6B6B6B 0B0B0C FFFFFF 0B0B0C'
].map(s => {
    const [n, ...c] = s.split(' ');
    return [n, ...c.map(x => `#${x}`)];
});

const rng = a => () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => 1 - (1 - clamp(t, 0, 1)) ** 3;
const spring = (ms, a = 8, b = 14) =>
    ms <= 0 ? 0 : 1 - Math.exp((-a * ms) / 1000) * Math.cos((b * ms) / 1000);

const LetterbloomCanvasScene = ({ isActive = true, recipientName, onComplete }) => {
    const prefersReducedMotion = useReducedMotion();
    const containerRef = useRef(null);
    const canvasRef = useRef(null);
    const onCompleteRef = useRef(onComplete);

    useEffect(() => {
        onCompleteRef.current = onComplete;
    }, [onComplete]);

    useEffect(() => {
        const app = containerRef.current;
        const cv = canvasRef.current;
        if (!isActive || !app || !cv) return undefined;

        const ctx = cv.getContext('2d');
        if (!ctx) return undefined;

        const [, BG, FL, ST, LN, INK, CORE] = PAL[0]; // Ember default
        const still = Boolean(prefersReducedMotion);
        const rand = Math.random;

        let W = app.clientWidth || window.innerWidth;
        let H = app.clientHeight || window.innerHeight;
        let S = 0;
        let TS = 0;
        let letters = [];
        let flies = [];
        let heads = [];
        let ptr = null;
        let key = performance.now();
        let uid = 0;
        let seed = 1;
        const pace = 0.52;
        const gw = {};

        let cursorHoldStart = 0;
        let completed = false;
        let rafId = 0;
        const timeouts = [];

        const schedule = (fn, ms) => {
            const id = window.setTimeout(fn, ms);
            timeouts.push(id);
            return id;
        };

        const grow = L => {
            const R = rng(L.seed);
            const w = rng(L.wseed);
            const r = (a, b) => a + R() * (b - a);
            const pop = 0.24 + w() * 0.22;
            const leafy = 0.6 + w() * 0.8;
            const lean = w() * 0.6 - 0.3;
            const bloom = 0.85 + w() * 0.45;
            const curvy = 0.8 + w() * 0.6;
            const bridge = 0.45 + w() * 0.35;
            const add = o => {
                o.id = ++uid;
                L.items.push(o);
                return o;
            };
            const flower = (x, y, a, delay, k = 1, extra) => {
                const behind = y > -0.78 && y < 0.05 && Math.abs(x) < L.u / 2;
                const o = add({
                    t: 'f',
                    x,
                    y,
                    r: r(0.17, 0.33) * bloom * k,
                    z: R() < (behind ? 0.78 : 0.4) ? 0 : 1,
                    delay,
                    rot: r(-0.5, 0.5),
                    p: r(0, 6),
                    ...extra
                });
                if (!extra && R() < 0.1) {
                    flower(x + o.r * 0.9, y + 0.05, a, delay + 120, k * r(0.6, 0.9), {});
                }
            };

            function vine(x, y, dir, len, delay, o = {}) {
                const bend = r(-0.6, 0.6);
                const amp = r(0.35, 0.8) * curvy;
                const waves = r(1, 2.6);
                const ph = r(0, 6);
                const pts = [[x, y]];
                for (let i = 1; i <= 40; i++) {
                    const u = i / 40;
                    const a =
                        dir + bend * u + amp * Math.sin(u * Math.PI * waves + ph) * Math.min(1, 3 * u);
                    x += (Math.cos(a) * len) / 40;
                    y += (Math.sin(a) * len) / 40;
                    pts.push([x, y]);
                }
                const end = Math.atan2(y - pts[39][1], x - pts[39][0]);
                const tip = o.tip || (R() < pop ? 'f' : R() < 0.45 ? 'd' : R() < 0.15 ? 'l' : 'c');
                if (tip === 'c') {
                    const side = R() < 0.5 ? 1 : -1;
                    const rad = r(0.05, 0.1);
                    const a0 = end - (side * Math.PI) / 2;
                    const ox = x - Math.cos(a0) * rad;
                    const oy = y - Math.sin(a0) * rad;
                    for (let i = 1; i <= 14; i++) {
                        const u = i / 14;
                        const a = a0 + side * u * Math.PI * 3.2;
                        const q = rad * (1 - u / 2);
                        pts.push([ox + Math.cos(a) * q, oy + Math.sin(a) * q]);
                    }
                }
                const dur = Math.max(320, len * 620);
                const cuts = [0, r(0.15, 0.5), R() < 0.5 ? r(0.55, 0.85) : 1, 1];
                let z = o.z ?? (R() < 0.5 ? 0 : 1);
                const zAt = [];
                for (let i = 0; i < 3; i++) {
                    const a = cuts[i];
                    const b = cuts[i + 1];
                    if (b > a) {
                        add({
                            t: 's',
                            pts,
                            a,
                            b: b - (R() < 0.3 && b < 1 ? r(0.02, 0.05) : 0),
                            z,
                            delay,
                            dur,
                            w: o.side ? 0.014 : 0.017,
                            tend: o.tend
                        });
                        zAt.push([b, z]);
                        z = 1 - z;
                    }
                }
                const at = u => {
                    const idx = Math.round(u * 40);
                    const p = pts[idx];
                    const q = pts[Math.max(0, idx - 1)];
                    const found = zAt.find(seg => u <= seg[0]);
                    return {
                        x: p[0],
                        y: p[1],
                        a: Math.atan2(p[1] - q[1], p[0] - q[0]),
                        z: found ? found[1] : z,
                        delay: delay + dur * (1 - Math.cbrt(1 - u))
                    };
                };
                if (!o.tend) {
                    let side = R() < 0.5 ? 1 : -1;
                    for (let n = Math.floor(R() * 2.8 * leafy); n > 0; n--) {
                        const p = at(r(0.25, 0.85));
                        side = -side;
                        add({
                            t: 'l',
                            ...p,
                            a: p.a + side * r(0.55, 1.05),
                            len: r(0.14, 0.34) * (o.side ? 0.8 : 1)
                        });
                    }
                    if (!o.side && R() < 0.3) {
                        const p = at(r(0.35, 0.7));
                        vine(p.x, p.y, p.a + (R() < 0.5 ? -0.8 : 0.8), len * r(0.35, 0.55), p.delay, {
                            side: 1,
                            z: p.z
                        });
                    }
                }
                const td = delay + dur * 0.8;
                if (tip === 'f') flower(x, y, end, td, o.side ? 0.75 : 1);
                else if (tip !== 'c') {
                    add({
                        t: tip,
                        x,
                        y,
                        a: end,
                        len: tip === 'd' ? r(0.11, 0.16) : r(0.16, 0.32),
                        z,
                        delay: td
                    });
                }
            }

            const u = L.u;
            const up = -Math.PI / 2;
            L.vine = vine;
            L.r = r;
            for (let i = R() < 0.45 ? 2 : 1, n = 0; n < i; n++) {
                vine(
                    r(-0.35, 0.35) * u,
                    r(-0.3, 0),
                    up + lean / 2 + r(-0.35, 0.35),
                    r(0.6, 1.1),
                    n ? 170 : 40,
                    L.first && !n ? { tip: 'f' } : {}
                );
            }
            if (R() < 0.4) {
                vine(r(-0.3, 0.3) * u, r(-0.45, -0.1), -up + r(-0.4, 0.4), r(0.35, 0.7), 160);
            }
            if (L.first) {
                vine(-0.3 * u, r(-0.6, -0.1), Math.PI + r(-0.4, 0.4), r(0.45, 0.75), 120, { tip: 'c' });
            } else if (R() < bridge) {
                vine(0, r(-0.6, -0.05), Math.PI + r(-0.8, 0.8), u * r(0.7, 1.2), 90, {
                    tip: ['c', 'c', 'l', 'f'][Math.floor(R() * 4)]
                });
            }
            vine(0.25 * u, r(-0.5, -0.2), (R() < 0.5 ? 0 : Math.PI) + r(-0.7, 0.7), r(0.45, 0.7), 150, {
                tip: 'c',
                tend: 1
            });
        };

        const width = c => {
            if (!gw[c]) {
                ctx.font = '600 100px "Playfair Display",Georgia,serif';
                gw[c] = (ctx.measureText(c).width / 100) * (c === ' ' ? 1.4 : 1);
            }
            return gw[c];
        };

        const sum = a => a.reduce((n, L) => n + L.u, 0);

        const wrap = (list, max) => {
            const lines = [[]];
            let word = [];
            const flush = () => {
                if (word.length && lines.at(-1).length && sum(lines.at(-1)) + sum(word) > max) {
                    lines.push([]);
                }
                lines.at(-1).push(...word);
                word = [];
            };
            for (const L of list) {
                if (L.c === ' ') {
                    flush();
                    lines.at(-1).push(L);
                } else {
                    word.push(L);
                }
            }
            flush();
            return lines;
        };

        const layout = () => {
            const list = letters.filter(L => !L.dead);
            const max = W * (W < 600 ? 0.68 : 0.8);
            let size = Math.min(H * 0.28, max / (sum(list) || 1));
            let lines = [list];
            if (
                list
                    .map(L => L.c)
                    .join('')
                    .trim()
                    .includes(' ') &&
                size < H * 0.1
            ) {
                let lo = H * 0.03;
                let hi = H * 0.15;
                for (let i = 0; i < 22; i++) {
                    const m = (lo + hi) / 2;
                    const l = wrap(list, max / m);
                    if (l.every(a => sum(a) * m <= max + m) && l.length * 2.1 * m <= H * 0.82) {
                        lo = m;
                    } else {
                        hi = m;
                    }
                }
                size = lo;
                lines = wrap(list, max / lo);
            }
            TS = size;
            lines.forEach((line, k) => {
                const t = [...line];
                while (t.at(-1)?.c === ' ') t.pop();
                let x = W / 2 - (sum(t) * size) / 2;
                const y = H / 2 + (k - (lines.length - 1) / 2) * 2.1 * size + 0.33 * size;
                for (const L of line) {
                    L.x = x + (L.u * size) / 2;
                    L.y = y;
                    x += L.u * size;
                    if (L.cx == null) {
                        L.cx = L.x;
                        L.cy = y;
                    }
                }
            });
        };

        const typeChar = c => {
            key = performance.now();
            const prev = letters.filter(L => !L.dead).at(-1);
            const first = !prev || prev.c === ' ';
            if (c === ' ') {
                if (prev && !first) {
                    const age = (key - prev.born) * (prev.rate || 1);
                    const n = prev.items.length;
                    for (let i = 0, m = 1 + Math.floor(rand() * 3); i < m; i++) {
                        prev.vine(0, prev.r(-0.7, -0.2), -1.1 + prev.r(-0.7, 0.7), prev.r(0.4, 0.85), age, {
                            tip: !i || rand() < 0.5 ? 'f' : 'd'
                        });
                    }
                    prev.items.slice(n).forEach(o => {
                        o.cut = 1;
                    });
                    prev.cut = key;
                }
            } else if (first) {
                seed = Math.floor(rand() * 1e9);
            }
            const L = {
                c,
                u: width(c),
                born: key,
                rate: pace,
                first,
                wseed: seed,
                seed: seed + letters.length * 7919,
                items: [],
                lx: 0,
                ly: 0
            };
            if (c !== ' ') grow(L);
            letters.push(L);
            layout();
        };

        const eraseChar = () => {
            key = performance.now();
            const live = letters.filter(L => !L.dead);
            const L = live.pop();
            const p = live.at(-1);
            if (!L) return;
            L.dead = key;
            L.wd = 440;
            if (p) {
                p.items = p.items.filter(o => !o.cut);
                p.cut = 0;
                p.last = 0;
            }
            layout();
        };

        function shape(p, fill, closed = true) {
            const n = p.length;
            const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
            ctx.beginPath();
            ctx.moveTo(...(closed ? mid(p[n - 1], p[0]) : p[0]));
            for (let i = 0; i < (closed ? n : n - 1); i++) {
                const q = p[(i + 1) % n];
                ctx.quadraticCurveTo(...p[i], ...mid(p[i], q));
            }
            if (closed) {
                ctx.fillStyle = fill;
                ctx.fill();
            } else {
                ctx.lineTo(...p[n - 1]);
                ctx.strokeStyle = fill;
                ctx.stroke();
            }
        }

        const oval = (x, y, a, b, rot, fill, n = 34, f = () => 1) =>
            shape(
                Array.from({ length: n }, (_, i) => {
                    const q = (i / n) * 6.283;
                    const k = f(q);
                    const u = Math.cos(q) * a * k;
                    const v = Math.sin(q) * b * k;
                    return [
                        x + u * Math.cos(rot) - v * Math.sin(rot),
                        y + u * Math.sin(rot) + v * Math.cos(rot)
                    ];
                }),
                fill
            );

        const line = (p, c, w) => {
            ctx.lineWidth = w;
            shape(p, c, false);
        };

        function boil(id, t) {
            if (still) return [0, 0, 0];
            const R = rng(id * 977 + Math.floor(t / 120));
            const m = Math.max(0.8, 0.01 * S);
            return [(R() * 2 - 1) * m, (R() * 2 - 1) * m, (R() * 2 - 1) * 0.035];
        }

        function poppy(o, x, y, R, age, t, petalWither = 1) {
            if (R <= 0.1 || petalWither <= 0.02) return;
            let f = 0;
            let dx = 0;
            let dy = 0;
            if (ptr) {
                const vx = ptr[0] - x;
                const vy = ptr[1] - y;
                const d = Math.hypot(vx, vy) || 1;
                const k = clamp(1 - d / 300, 0, 1);
                const s = k * k * (3 - 2 * k) * Math.min(1, d / 40);
                dx = (vx / d) * s;
                dy = (vy / d) * s;
            }
            o.fx = (o.fx || 0) + (dx - (o.fx || 0)) * 0.09;
            o.fy = (o.fy || 0) + (dy - (o.fy || 0)) * 0.09;
            f = Math.hypot(o.fx, o.fy);
            const b = boil(o.id, t);
            const dir = Math.atan2(o.fy, o.fx);
            ctx.save();
            ctx.translate(x + b[0], y + b[1]);
            ctx.rotate(dir);
            ctx.scale(1 - 0.28 * f, 1);
            ctx.rotate(-dir);
            ctx.rotate(o.rot + b[2] + 0.22 * o.fx);
            [
                [-0.42, -0.24, 0.6, 0.56, -0.4, 0],
                [0.44, -0.22, 0.6, 0.56, 0.4, 0],
                [-0.38, 0.24, 0.6, 0.5, 0.3, 0.12],
                [0.4, 0.26, 0.6, 0.5, -0.3, 0.12]
            ].forEach(([px, py, a, c, rot, depth], i) => {
                const a0 = age - i * 85;
                const s = spring(a0) * petalWither;
                if (s <= 0) return;
                const cx = px * R + o.fx * depth * R;
                const cy = py * R + o.fy * depth * R;
                ctx.save();
                ctx.translate(0, 0.45 * R);
                ctx.scale(s, s);
                ctx.rotate((px < 0 ? -0.5 : 0.5) * (1 - s));
                ctx.translate(0, -0.45 * R);
                oval(
                    cx,
                    cy,
                    a * R,
                    c * R,
                    rot,
                    FL,
                    34,
                    q => 1 + 0.045 * Math.sin(5 * q + o.p + i) + 0.03 * Math.sin(9 * q + o.p * 2) + 0.012 * Math.sin(15 * q + 2 * i)
                );
                const g = clamp((a0 - 200) / 300, 0, 1) * petalWither;
                if (R >= 10 && g > 0.05) {
                    [-0.32, 0.05, 0.36].forEach((off, j) => {
                        const an = Math.atan2(py, px) + off;
                        const len = (Math.hypot(px, py) + (0.55 + 0.05 * j) * a) * R;
                        const at = u => {
                            const d = len * (0.32 + 0.68 * u * g);
                            const an2 = an + 0.08 * Math.sin(u * g * 3.14);
                            return [Math.cos(an2) * d, Math.sin(an2) * d];
                        };
                        line([at(0), at(0.5), at(1)], LN, R * 0.032 * [0.75, 0.9, 0.75][j]);
                    });
                }
                ctx.restore();
            });
            const g = ease((age - 335) / 520) * petalWither;
            if (g > 0.02) {
                const lx = o.fx * 0.3 * R;
                const ly = o.fy * 0.3 * R - 0.02 * R;
                oval(lx, ly, 0.24 * R * g, 0.206 * R * g, 0, CORE, 18, q => 1 + 0.05 * Math.sin(7 * q));
                if (R >= 9) {
                    for (let i = 0; i < 11 && i < g * 12; i++) {
                        const q = i * 0.571;
                        oval(
                            lx + Math.cos(q) * 0.33 * R,
                            ly + Math.sin(q) * 0.29 * R,
                            0.045 * R,
                            0.045 * R,
                            0,
                            CORE,
                            8
                        );
                    }
                }
                oval(
                    o.fx * 0.36 * R,
                    o.fy * 0.36 * R - 0.02 * R,
                    0.085 * R * g,
                    0.075 * R * g,
                    0,
                    ST,
                    10
                );
            }
            ctx.restore();
        }

        function leafOrPod(o, x, y, len, age, t) {
            const s = spring(age, 7, 15);
            if (s <= 0) return;
            const b = boil(o.id, t);
            const L = len * s;
            if (L <= 0.15) return;
            ctx.save();
            ctx.translate(x + b[0], y + b[1]);
            ctx.rotate(o.a + b[2]);
            if (o.t === 'l') {
                const bend = Math.sin(o.id) * 0.09 * L;
                const pts = [];
                for (const side of [1, -1]) {
                    for (let i = 0; i <= 44; i++) {
                        const u = side > 0 ? i / 44 : 1 - i / 44;
                        const q = (u * 5.5 + (side < 0 ? 0.09 : 0)) % 1;
                        const tooth = q < 0.7 ? q / 0.7 : (1 - q) / 0.3;
                        pts.push([
                            u * L,
                            bend * Math.sin(u * 3.14) +
                            side * 0.3 * L * Math.sin(3.14 * u ** 0.8) * (0.28 + 0.72 * tooth)
                        ]);
                    }
                }
                shape(pts, ST);
                line(
                    [
                        [0.05 * L, 0],
                        [0.45 * L, bend],
                        [0.85 * L, bend * 0.4]
                    ],
                    BG,
                    Math.max(0.7, 0.022 * L)
                );
            } else {
                oval(0.55 * L, 0, 0.55 * L, 0.44 * L, 0, ST, 20);
                oval(1.12 * L, 0, 0.1 * L, 0.36 * L, 0, ST, 12);
                for (let i = -2; i <= 2; i++) {
                    line(
                        [
                            [1.06 * L, i * 0.08 * L],
                            [1.24 * L, i * 0.17 * L]
                        ],
                        ST,
                        0.05 * L
                    );
                }
                for (const k of [-0.24, 0, 0.24]) {
                    line(
                        [
                            [0.1 * L, k * 0.3 * L],
                            [0.55 * L, k * L],
                            [0.98 * L, k * 0.3 * L]
                        ],
                        BG,
                        Math.max(0.7, 0.045 * L)
                    );
                }
            }
            ctx.restore();
        }

        function garden(L, z, t) {
            const age = still ? 1e5 : (t - L.born) * (L.rate || 1);
            const deadP = L.dead ? clamp((t - L.dead) / (L.wd || 440), 0, 1) : 0;
            const petalWither = L.dead ? clamp(1 - ease(deadP / 0.56), 0, 1) : 1;
            const stemRetract = L.dead ? clamp(1 - ease(Math.max(0, deadP - 0.12) / 0.84), 0, 1) : 1;
            const die = L.dead ? 1 - ease(deadP) : 1;
            const sec = age / 1000;
            const sw = age < 2500 ? Math.exp(-3.2 * sec) * (L.seed % 2 ? 1 : -1) : 0;

            const P = (x, y) => {
                const h = clamp(-y, 0, 2.5);
                const q = 0.5 * h * h + 0.5 * h;
                return [
                    L.cx + (x + 0.07 * h * sw * Math.sin(11 * sec) + 0.1 * L.lx * q) * S,
                    L.cy + (y + 0.035 * h * sw * Math.sin(11 * sec + 1.2) + 0.05 * L.ly * q) * S
                ];
            };

            for (const o of L.items) {
                if (o.z !== z) continue;
                let a = age - o.delay;
                if (o.tend) {
                    if (!L.last) continue;
                    a = still ? 1e5 : t - L.last - 150;
                }
                if (a <= 0) continue;

                if (o.t === 's') {
                    let g = ease(a / (o.tend ? 450 : o.dur));
                    if (o.tend && L.cut) {
                        g *= 1 - Math.min(0.85, 20 / (0.6 * S)) * Math.min(1, (t - L.cut) / 150);
                    }
                    g *= stemRetract;
                    const n = o.pts.length - 1;
                    const i0 = Math.floor(o.a * n);
                    const i1 = Math.floor(Math.min(o.b, g) * n);
                    if (i1 <= i0) continue;
                    const b = boil(o.id, t);
                    const p = o.pts.slice(i0, i1 + 1).map(q => {
                        const s = P(...q);
                        return [s[0] + b[0], s[1] + b[1]];
                    });
                    line(p, ST, Math.max(0.4, o.w * S * (0.35 + 0.65 * stemRetract)));
                    const m = p.length > 8 && p[p.length >> 1];
                    if (m && o.id % 2) {
                        line([m, [m[0] + 0.03 * S * stemRetract, m[1] - 0.018 * S * stemRetract]], ST, 0.012 * S);
                    }
                } else {
                    const [x, y] = P(o.x, o.y);
                    if (o.t === 'f') {
                        poppy(o, x, y, o.r * S, a, t, petalWither);
                        if (a > 700 && !L.dead) heads.push({ id: o.id, x, y, r: o.r * S });
                    } else {
                        leafOrPod(o, x, y, o.len * S * die, a, t);
                    }
                }
            }
        }

        function drawFly(x, y, tilt, open, s) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(tilt);
            for (const side of [-1, 1]) {
                ctx.save();
                ctx.scale(side * (0.12 + 0.88 * open), 1);
                oval(0.46 * s, 0.28 * s, 0.36 * s, 0.3 * s, 0.5, INK, 18);
                oval(0.55 * s, -0.32 * s, 0.55 * s, 0.36 * s, -0.55, INK, 18);
                if (open > 0.3) {
                    oval(0.82 * s, -0.52 * s, 0.15 * s, 0.11 * s, -0.55, FL, 10);
                    line(
                        [
                            [0.08 * s, -0.05 * s],
                            [0.7 * s, -0.3 * s]
                        ],
                        BG,
                        0.02 * s
                    );
                    line(
                        [
                            [0.08 * s, 0],
                            [0.6 * s, -0.55 * s]
                        ],
                        BG,
                        0.02 * s
                    );
                }
                ctx.restore();
                line(
                    [
                        [0, -0.4 * s],
                        [side * 0.12 * s, -0.7 * s],
                        [side * 0.3 * s, -0.82 * s]
                    ],
                    ST,
                    0.03 * s
                );
            }
            oval(0, 0, 0.07 * s, 0.46 * s, 0, ST, 14);
            ctx.restore();
        }

        function butterfly(b, t, dt) {
            const s = Math.max(14, 0.15 * S);
            const age = t - b.born;
            let h = heads.find(item => item.id === b.on);
            if (!h) {
                if (b.on) {
                    b.on = 0;
                    b.gone = 1;
                } else if (!b.gone) {
                    h = heads
                        .filter(item => !flies.some(f => f.on === item.id))
                        .sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0];
                    if (h) b.on = h.id;
                    else if (age > 3500) b.gone = 1;
                }
            }
            const tx = b.gone
                ? b.x + (b.x < W / 2 ? -200 : 200)
                : h
                    ? h.x
                    : b.cx + Math.sin(age / 400) * 80;
            const ty = b.gone ? -100 : h ? h.y - 0.55 * h.r : b.cy + Math.cos(age / 300) * 50;
            const dx = tx - b.x;
            const dy = ty - b.y;
            const d = Math.hypot(dx, dy) || 1;
            const sit = Boolean(h && (b.sit || d < 6));
            b.sit = sit;
            if (sit) {
                b.x = tx;
                b.y = ty;
                b.vx = b.vy = 0;
                b.rest = b.rest || t + 3000 + Math.random() * 4000;
                if (t > b.rest) {
                    const free = heads.filter(item => !flies.some(f => f.on === item.id));
                    const next = free[Math.floor(Math.random() * free.length)];
                    if (next) {
                        b.on = next.id;
                        b.sit = false;
                    }
                    b.rest = 0;
                }
            } else {
                const v = Math.min(0.34, 0.06 + 0.0016 * d);
                b.vx += ((dx / d) * v + Math.sin((7 * t) / 1000) * 0.03 - b.vx) * 0.06 * (dt / 16);
                b.vy += ((dy / d) * v + Math.cos((4.3 * t) / 1000) * 0.025 - b.vy) * 0.06 * (dt / 16);
                b.x += b.vx * dt;
                b.y += b.vy * dt + Math.sin(0.013 * t) * 0.6;
            }
            const open =
                sit && Math.sin((0.9 * t) / 1000 + b.seed) <= 0.75
                    ? 0.25 + 0.15 * Math.sin(t / 300)
                    : Math.abs(Math.cos(0.017 * t));
            drawFly(b.x, b.y, clamp(b.vx * 2, -0.5, 0.5), open, s);
        }

        let last = performance.now();
        const t0 = last;

        function frame(t) {
            const dt = clamp(t - last, 0, 64);
            const k = still ? 1 : 1 - Math.exp(-dt / 80);
            last = t;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
                cv.width = Math.round(W * dpr);
                cv.height = Math.round(H * dpr);
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.lineCap = ctx.lineJoin = 'round';
            S += (TS - S) * k;

            ctx.fillStyle = BG;
            ctx.fillRect(0, 0, W, H);

            letters = letters.filter(L => !L.dead || t - L.dead < (still ? 0 : (L.wd || 440) + 40));
            const live = letters.filter(L => !L.dead);

            for (const L of letters) {
                L.cx += (L.x - L.cx) * k;
                L.cy += (L.y - L.cy) * k;
                let lx = 0;
                let ly = 0;
                if (ptr && !L.dead) {
                    const dx = ptr[0] - L.cx;
                    const dy = ptr[1] - (L.cy - 0.6 * S);
                    const d = Math.hypot(dx, dy) || 1;
                    const q = clamp(1 - d / Math.max(260, 3.2 * S), 0, 1);
                    const m = q * q * (3 - 2 * q);
                    lx = (dx / d) * m;
                    ly = (dy / d) * m;
                }
                L.lx += (lx - L.lx) * 0.07;
                L.ly += (ly - L.ly) * 0.07;
                const idx = live.indexOf(L);
                const end = idx >= 0 && (!live[idx + 1] || live[idx + 1].c === ' ');
                L.last = end ? L.last || t : 0;
            }

            heads = [];
            letters.forEach(L => garden(L, 0, t));

            ctx.font = `600 ${S}px "Playfair Display",Georgia,serif`;
            ctx.textAlign = 'center';
            letters.forEach(L => {
                const alpha = L.dead ? clamp(1 - ease((t - L.dead) / (L.wd || 440)), 0, 1) : 1;
                if (alpha <= 0.01) return;
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.fillStyle = INK;
                ctx.fillText(L.c, L.cx, L.cy);
                ctx.restore();
            });

            letters.forEach(L => garden(L, 1, t));

            flies = flies.filter(b => !b.gone || b.y > -60);
            flies.forEach(b => butterfly(b, t, dt));

            const holdFadeP = cursorHoldStart
                ? clamp((t - cursorHoldStart) / (still ? 300 : 1100), 0, 1)
                : 0;
            const blinkOn = still || t - key < 500 || Math.floor(t / 530) % 2 === 0;
            if (blinkOn && holdFadeP < 0.98) {
                const L = live.at(-1);
                const s = S || H * 0.28;
                const h = 0.8 * s * (still ? 1 : ease((t - t0) / 600));
                const w = Math.max(2, 0.03 * s);
                const cx = L ? L.cx + (L.u * S) / 2 + 0.07 * s : W / 2;
                const cy = L ? L.cy - 0.33 * s : H / 2;

                ctx.save();
                ctx.globalAlpha = 1 - holdFadeP * 0.85;
                ctx.fillStyle = INK;
                ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
                ctx.restore();
            }
        }

        const resize = () => {
            W = app.clientWidth || window.innerWidth;
            H = app.clientHeight || window.innerHeight;
            layout();
            S = TS;
            letters.forEach(L => {
                L.cx = L.x;
                L.cy = L.y;
            });
        };

        const handlePointerMove = e => {
            ptr = [e.clientX, e.clientY];
        };
        const handlePointerUp = e => {
            if (e.pointerType === 'touch') ptr = null;
        };
        const handlePointerLeave = () => {
            ptr = null;
        };
        const handlePointerDown = e => {
            if (e.target.closest('button')) return;
            ptr = [e.clientX, e.clientY];
            flies.push({
                x: e.clientX < W / 2 ? -30 : W + 30,
                y: Math.random() * H,
                vx: 0,
                vy: 0,
                cx: e.clientX,
                cy: e.clientY,
                born: performance.now(),
                seed: Math.random() * 9
            });
            if (flies.length > 14) flies.shift();
        };

        window.addEventListener('resize', resize);
        app.addEventListener('pointermove', handlePointerMove);
        app.addEventListener('pointerup', handlePointerUp);
        document.addEventListener('pointerleave', handlePointerLeave);
        app.addEventListener('pointerdown', handlePointerDown);

        resize();

        if (document.fonts?.load) {
            document.fonts.load('600 100px "Playfair Display"').then(() => {
                for (const c in gw) delete gw[c];
                letters.forEach(L => {
                    L.u = width(L.c);
                });
                layout();
            });
        }

        const greeting = `Hii ${recipientName || 'Friend'}`;
        const chars = [...greeting];
        const introDelay = still ? 120 : 280;
        const typeInterval = still ? 70 : 480;
        const holdDuration = still ? 650 : 2500;
        const eraseInterval = still ? 80 : 310;

        // Opening: empty canvas + blinking cursor, then progressive typing
        chars.forEach((ch, idx) => {
            schedule(() => typeChar(ch), introDelay + idx * typeInterval);
        });

        // Summon a white butterfly once the bloom has opened
        const typingFinishAt = introDelay + chars.length * typeInterval;
        if (!still) {
            schedule(() => {
                if (heads.length && flies.length < 3) {
                    flies.push({
                        x: -30,
                        y: H * 0.35,
                        vx: 0,
                        vy: 0,
                        cx: W / 2,
                        cy: H / 3,
                        born: performance.now(),
                        seed: Math.random() * 9
                    });
                }
            }, typingFinishAt + 950);
        }

        // Reverse: wither flowers, retract stems, delete character-by-character
        const reverseStartAt = typingFinishAt + holdDuration;
        chars.forEach((_, idx) => {
            schedule(() => eraseChar(), reverseStartAt + idx * eraseInterval);
        });

        // Cursor remains briefly, then transitions cleanly into the surprise intro
        const cursorPauseAt = reverseStartAt + chars.length * eraseInterval + (still ? 120 : 420);
        schedule(() => {
            cursorHoldStart = performance.now();
        }, cursorPauseAt);

        schedule(() => {
            if (!completed) {
                completed = true;
                onCompleteRef.current?.();
            }
        }, cursorPauseAt + (still ? 320 : 1150));

        const loop = t => {
            frame(t);
            rafId = window.requestAnimationFrame(loop);
        };
        rafId = window.requestAnimationFrame(loop);

        return () => {
            window.cancelAnimationFrame(rafId);
            timeouts.forEach(id => window.clearTimeout(id));
            window.removeEventListener('resize', resize);
            app.removeEventListener('pointermove', handlePointerMove);
            app.removeEventListener('pointerup', handlePointerUp);
            document.removeEventListener('pointerleave', handlePointerLeave);
            app.removeEventListener('pointerdown', handlePointerDown);
        };
    }, [isActive, prefersReducedMotion, recipientName]);

    return (
        <Motion.section
            ref={containerRef}
            className="opening-scene letterbloom-canvas-scene"
            aria-label={`Letterbloom greeting for ${recipientName || 'Friend'}`}
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReducedMotion ? 0.15 : 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
            <canvas ref={canvasRef} className="letterbloom-canvas" />
        </Motion.section>
    );
};

export default LetterbloomCanvasScene;
