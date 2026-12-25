/**
 * 虛空收割者：天頂突擊 - Void Harvester
 * 高效能 Canvas2D 渲染引擎（預渲染發光快取 + 視差星域 + 分層機體與五大 Boss）
 */

const Renderer = {
    glowCache: new Map(),

    getGlowSprite(color, size = 64) {
        const key = `${color}_${size}`;
        if (this.glowCache.has(key)) return this.glowCache.get(key);
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const gctx = c.getContext('2d');
        const half = size / 2;
        const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.22, color);
        grad.addColorStop(0.55, this.hexToRgba(color, 0.35));
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        gctx.fillStyle = grad;
        gctx.fillRect(0, 0, size, size);
        this.glowCache.set(key, c);
        return c;
    },

    hexToRgba(hex, alpha) {
        if (!hex || hex[0] !== '#') return `rgba(255,255,255,${alpha})`;
        const clean = hex.length === 4
            ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
            : hex;
        const n = parseInt(clean.slice(1), 16);
        const r = (n >> 16) & 255;
        const g = (n >> 8) & 255;
        const b = n & 255;
        return `rgba(${r},${g},${b},${alpha})`;
    },

    drawGlow(ctx, x, y, radius, color, alpha = 1) {
        const sprite = this.getGlowSprite(color, 64);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = alpha;
        ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
        ctx.restore();
    },

    drawBackground(ctx, width, height, theme, time, bgScroll, stars, structures, warpFactor) {
        // 基底太空漸層
        const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
        bgGrad.addColorStop(0, theme.bgTop);
        bgGrad.addColorStop(1, theme.bgBottom);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        // 漂浮星雲雲團
        const nx1 = width * 0.25 + Math.sin(time * 0.14) * width * 0.08;
        const ny1 = height * 0.28 + Math.cos(time * 0.11) * height * 0.06;
        const neb1 = ctx.createRadialGradient(nx1, ny1, 10, nx1, ny1, Math.max(width, height) * 0.48);
        neb1.addColorStop(0, theme.nebulaA);
        neb1.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = neb1;
        ctx.fillRect(0, 0, width, height);

        const nx2 = width * 0.78 + Math.cos(time * 0.12) * width * 0.07;
        const ny2 = height * 0.68 + Math.sin(time * 0.1) * height * 0.06;
        const neb2 = ctx.createRadialGradient(nx2, ny2, 10, nx2, ny2, Math.max(width, height) * 0.42);
        neb2.addColorStop(0, theme.nebulaB);
        neb2.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = neb2;
        ctx.fillRect(0, 0, width, height);

        // 微弱深空軌道網格（隨速度捲動）
        const gridSpacing = 90;
        const offset = bgScroll % gridSpacing;
        ctx.strokeStyle = theme.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let y = offset; y < height; y += gridSpacing) {
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
        }
        const vSpacing = 120;
        for (let x = (width % vSpacing) / 2; x < width; x += vSpacing) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
        }
        ctx.stroke();

        // 遠景巨型軌道建築剪影
        for (let i = 0; i < structures.length; i++) {
            const st = structures[i];
            ctx.save();
            ctx.translate(st.x, st.y);
            ctx.rotate(st.rot);
            ctx.fillStyle = 'rgba(4, 10, 22, 0.55)';
            ctx.strokeStyle = this.hexToRgba(theme.accent, 0.12);
            ctx.lineWidth = 1.5;
            if (st.kind === 0) {
                // 巨型環形軌道站
                ctx.beginPath();
                ctx.arc(0, 0, st.size, 0, Math.PI * 2);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(0, 0, st.size * 0.72, 0, Math.PI * 2);
                ctx.stroke();
                ctx.fillRect(-st.size * 1.15, -4, st.size * 2.3, 8);
            } else {
                // 遠古巨艦殘骸剪影
                ctx.beginPath();
                ctx.moveTo(0, -st.size);
                ctx.lineTo(st.size * 0.4, -st.size * 0.2);
                ctx.lineTo(st.size * 0.25, st.size);
                ctx.lineTo(-st.size * 0.25, st.size);
                ctx.lineTo(-st.size * 0.4, -st.size * 0.2);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }
            ctx.restore();
        }

        // 三層視差星空 + 超空間躍遷拉絲
        for (let i = 0; i < stars.length; i++) {
            const s = stars[i];
            const twinkle = 0.78 + Math.sin(time * 2.5 + s.seed) * 0.22;
            ctx.fillStyle = `rgba(220, 240, 255, ${s.alpha * twinkle})`;
            if (warpFactor > 0.15) {
                const len = s.size * (2 + warpFactor * 14 * s.layer);
                ctx.fillRect(s.x - s.size * 0.45, s.y - len, s.size * 0.9, len);
            } else {
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    },

    drawPlayer(ctx, player, time, frame) {
        const cx = player.x + player.width / 2;
        const cy = player.y + player.height / 2;

        // 閃避殘影
        for (let i = 0; i < player.afterimages.length; i++) {
            const g = player.afterimages[i];
            ctx.save();
            ctx.globalAlpha = g.alpha * 0.45;
            ctx.translate(g.x + player.width / 2, g.y + player.height / 2);
            ctx.fillStyle = '#00f2fe';
            ctx.beginPath();
            ctx.moveTo(0, -28);
            ctx.lineTo(24, 16);
            ctx.lineTo(0, 8);
            ctx.lineTo(-24, 16);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        // 無敵閃爍
        if (player.invulnerableTime > 0 && Math.floor(frame / 4) % 2 === 0) {
            return;
        }

        // Lv.10 終極聖環
        if (player.weaponLevel >= 10) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(time * 1.4);
            ctx.strokeStyle = 'rgba(0, 242, 254, 0.75)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, 48, 0, Math.PI * 0.8);
            ctx.stroke();
            ctx.strokeStyle = 'rgba(217, 70, 239, 0.75)';
            ctx.beginPath();
            ctx.arc(0, 0, 48, Math.PI, Math.PI * 1.8);
            ctx.stroke();
            ctx.restore();
        }

        // 進化光爆
        if (player.evolutionAura > 0) {
            const p = player.evolutionAura / 40;
            this.drawGlow(ctx, cx, cy, 45 + (1 - p) * 60, '#00f2fe', p * 0.9);
        }

        // 偏轉護盾環
        if (player.hasShield) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.strokeStyle = 'rgba(0, 242, 254, 0.75)';
            ctx.fillStyle = 'rgba(0, 242, 254, 0.08)';
            ctx.lineWidth = 2;
            const r = 36 + Math.sin(time * 6) * 2;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        } else if (player.shieldMaxCd > 0 && player.shieldCd > 0) {
            // 護盾充能進度弧
            const ratio = 1 - (player.shieldCd / player.shieldMaxCd);
            ctx.save();
            ctx.translate(cx, cy);
            ctx.strokeStyle = 'rgba(0, 242, 254, 0.35)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, 35, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
            ctx.stroke();
            ctx.restore();
        }

        // 戰機傾斜透視
        const bank = Math.max(-0.22, Math.min(0.22, player.vx * 0.025));
        const scaleX = 1 - Math.abs(bank) * 0.45;
        const wpnColor = (WEAPON_META[player.weaponType] || WEAPON_META[0]).color;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scaleX, 1);

        // 推進器尾焰
        const flameLen = 16 + player.weaponLevel * 1.8 + Math.sin(time * 48) * 5 + (player.isDashing ? 22 : 0);
        this.drawGlow(ctx, -9, 22, 16, wpnColor, 0.65);
        this.drawGlow(ctx, 9, 22, 16, wpnColor, 0.65);
        ctx.fillStyle = player.isDashing ? '#ffffff' : wpnColor;
        ctx.beginPath();
        ctx.moveTo(-13, 18); ctx.lineTo(-5, 18); ctx.lineTo(-9, 18 + flameLen); ctx.closePath();
        ctx.moveTo(5, 18); ctx.lineTo(13, 18); ctx.lineTo(9, 18 + flameLen); ctx.closePath();
        ctx.fill();

        // Lv.3+ 前掠鴨翼
        if (player.weaponLevel >= 3) {
            ctx.fillStyle = '#25324a';
            ctx.strokeStyle = '#00f2fe';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(-12, -2); ctx.lineTo(-34, 16); ctx.lineTo(-22, 20); ctx.lineTo(-10, 10); ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(12, -2); ctx.lineTo(34, 16); ctx.lineTo(22, 20); ctx.lineTo(10, 10); ctx.closePath();
            ctx.fill(); ctx.stroke();
        }

        // Lv.5+ 雙聯裝重型砲管
        if (player.weaponLevel >= 5) {
            ctx.fillStyle = '#dce7f5';
            ctx.fillRect(-20, -14, 5, 22);
            ctx.fillRect(15, -14, 5, 22);
            ctx.fillStyle = wpnColor;
            ctx.fillRect(-20, -16, 5, 4);
            ctx.fillRect(15, -16, 5, 4);
        }

        // 主翼與裝甲分層
        const hullGrad = ctx.createLinearGradient(0, -30, 0, 26);
        hullGrad.addColorStop(0, '#eef7ff');
        hullGrad.addColorStop(0.35, '#2b3a55');
        hullGrad.addColorStop(1, '#101828');
        ctx.fillStyle = hullGrad;
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -30);
        ctx.lineTo(26, 14);
        ctx.lineTo(14, 22);
        ctx.lineTo(0, 12);
        ctx.lineTo(-14, 22);
        ctx.lineTo(-26, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 能量飾條
        ctx.strokeStyle = wpnColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-21, 10); ctx.lineTo(-7, -8);
        ctx.moveTo(21, 10); ctx.lineTo(7, -8);
        ctx.stroke();

        // Lv.7+ 猩紅副推進翼
        if (player.weaponLevel >= 7) {
            ctx.fillStyle = '#ff3366';
            ctx.beginPath();
            ctx.moveTo(-26, 8); ctx.lineTo(-36, 22); ctx.lineTo(-22, 22); ctx.closePath();
            ctx.moveTo(26, 8); ctx.lineTo(36, 22); ctx.lineTo(22, 22); ctx.closePath();
            ctx.fill();
        }

        // 駕駛艙發光罩
        const cockpit = ctx.createLinearGradient(0, -18, 0, 4);
        cockpit.addColorStop(0, '#ffffff');
        cockpit.addColorStop(0.45, '#00f2fe');
        cockpit.addColorStop(1, '#026aa2');
        ctx.fillStyle = cockpit;
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(6.5, -2);
        ctx.lineTo(0, 6);
        ctx.lineTo(-6.5, -2);
        ctx.closePath();
        ctx.fill();

        // 翼尖閃爍信標
        if (Math.floor(time * 5) % 2 === 0) {
            ctx.fillStyle = '#ff3366';
            ctx.beginPath(); ctx.arc(-25, 13, 2.2, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#00f2fe';
            ctx.beginPath(); ctx.arc(25, 13, 2.2, 0, Math.PI * 2); ctx.fill();
        }

        // Lv.10 雙浮游砲
        if (player.weaponLevel >= 10) {
            const ft = time * 4;
            const fx1 = -40 + Math.cos(ft) * 6;
            const fy1 = Math.sin(ft * 1.3) * 8;
            const fx2 = 40 - Math.cos(ft) * 6;
            const fy2 = -Math.sin(ft * 1.3) * 8;
            this.drawGlow(ctx, fx1, fy1, 14, '#e040fb', 0.9);
            this.drawGlow(ctx, fx2, fy2, 14, '#e040fb', 0.9);
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(fx1, fy1, 4, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(fx2, fy2, 4, 0, Math.PI * 2); ctx.fill();
        }

        ctx.restore();

        // 精準核心判定點（彈幕遊戲黃金標準，讓玩家清楚知道哪裡才是判定區）
        if (player.invulnerableTime <= 0) {
            ctx.save();
            ctx.fillStyle = '#ffffff';
            ctx.strokeStyle = player.hasShield ? '#00f2fe' : '#ff3366';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }
    },

    drawDrone(ctx, d, player, time) {
        const px = player.x + player.width / 2;
        const py = player.y + player.height / 2;

        // 神盾僚機顯示能量連線與圓形力場
        if (d.type === 'aegis') {
            ctx.save();
            ctx.strokeStyle = 'rgba(224, 64, 251, 0.35)';
            ctx.lineWidth = 1.5;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(d.x, d.y);
            ctx.stroke();
            ctx.setLineDash([]);
            const r = 34 + d.level * 8;
            ctx.strokeStyle = 'rgba(224, 64, 251, 0.65)';
            ctx.fillStyle = 'rgba(224, 64, 251, 0.08)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        }

        this.drawGlow(ctx, d.x, d.y, 16, d.color, 0.7);
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.fillStyle = '#182235';
        ctx.strokeStyle = d.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (d.type === 'pulse') {
            ctx.moveTo(0, -10); ctx.lineTo(9, 8); ctx.lineTo(0, 4); ctx.lineTo(-9, 8);
        } else if (d.type === 'aegis') {
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2 + time * 2;
                if (i === 0) ctx.moveTo(Math.cos(a) * 9, Math.sin(a) * 9);
                else ctx.lineTo(Math.cos(a) * 9, Math.sin(a) * 9);
            }
        } else {
            ctx.rect(-7, -7, 14, 14);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    },

    drawEnemy(ctx, e, time) {
        const cx = e.x + e.width / 2;
        const cy = e.y + e.height / 2;
        const flash = e.hitFlashTimer > 0;
        const mainColor = flash ? '#ffffff' : e.color;
        const bodyColor = flash ? '#ffffff' : (e.isElite ? '#2c1e06' : '#192233');

        // 精英光環
        if (e.isElite) {
            this.drawGlow(ctx, cx, cy, e.width * 0.9, '#ffd000', 0.45);
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate(time * 2.2);
            ctx.strokeStyle = 'rgba(255, 208, 0, 0.85)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2;
                const r = e.width * 0.68;
                if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
                else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.restore();
        }

        ctx.save();
        ctx.translate(e.x, e.y);
        const w = e.width;
        const h = e.height;
        ctx.fillStyle = bodyColor;
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = e.isElite ? 2.6 : 2;

        ctx.beginPath();
        if (e.cType === 'interceptor') {
            ctx.moveTo(w * 0.5, h);
            ctx.lineTo(w, h * 0.12);
            ctx.lineTo(w * 0.66, 0);
            ctx.lineTo(w * 0.5, h * 0.25);
            ctx.lineTo(w * 0.34, 0);
            ctx.lineTo(0, h * 0.12);
        } else if (e.cType === 'bomber') {
            ctx.moveTo(w * 0.22, 0);
            ctx.lineTo(w * 0.78, 0);
            ctx.lineTo(w, h * 0.45);
            ctx.lineTo(w * 0.75, h);
            ctx.lineTo(w * 0.25, h);
            ctx.lineTo(0, h * 0.45);
        } else if (e.cType === 'wraith') {
            ctx.moveTo(w * 0.5, h);
            ctx.lineTo(w, h * 0.36);
            ctx.lineTo(w * 0.68, 0);
            ctx.lineTo(w * 0.5, h * 0.2);
            ctx.lineTo(w * 0.32, 0);
            ctx.lineTo(0, h * 0.36);
        } else {
            // cruiser 重型護衛艦
            ctx.moveTo(w * 0.15, 0);
            ctx.lineTo(w * 0.85, 0);
            ctx.lineTo(w, h * 0.3);
            ctx.lineTo(w * 0.9, h * 0.9);
            ctx.lineTo(w * 0.5, h);
            ctx.lineTo(w * 0.1, h * 0.9);
            ctx.lineTo(0, h * 0.3);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 內部裝甲細節與發光核心
        if (!flash) {
            ctx.fillStyle = mainColor;
            if (e.cType === 'cruiser') {
                ctx.fillRect(w * 0.18, h * 0.32, w * 0.14, h * 0.42);
                ctx.fillRect(w * 0.68, h * 0.32, w * 0.14, h * 0.42);
            }
            ctx.beginPath();
            ctx.arc(w * 0.5, h * 0.52, w * 0.14, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(w * 0.5, h * 0.52, w * 0.06, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        // 重型或受傷敵軍顯示俐落血條
        if ((e.hp < e.maxHp && e.maxHp > 2) || e.isElite || e.cType === 'cruiser') {
            const bw = e.width * 0.9;
            const bx = e.x + (e.width - bw) / 2;
            const by = e.y - 8;
            ctx.fillStyle = 'rgba(0,0,0,0.65)';
            ctx.fillRect(bx, by, bw, 4);
            ctx.fillStyle = e.isElite ? '#ffd000' : mainColor;
            ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), 4);
        }
    },

    drawBoss(ctx, boss, time) {
        const w = boss.width;
        const h = boss.height;
        const cx = boss.x + w / 2;
        const cy = boss.y + h / 2;
        const flash = boss.hitFlashTimer > 0;
        const c = flash ? '#ffffff' : (boss.phase === 2 ? '#ff2a6d' : boss.color);

        // Boss 背景能量光暈
        this.drawGlow(ctx, cx, cy, w * 0.72, c, boss.phase === 2 ? 0.5 : 0.32);

        // 雷射預警瞄準線
        if (boss.telegraph) {
            const tl = boss.telegraph;
            ctx.save();
            const pulse = 0.4 + Math.sin(time * 32) * 0.35;
            ctx.strokeStyle = this.hexToRgba(c, pulse);
            ctx.lineWidth = tl.active ? tl.width : 4;
            if (tl.active) {
                ctx.shadowBlur = 0;
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(tl.x - tl.width * 0.32, tl.y, tl.width * 0.64, tl.length);
                ctx.fillStyle = this.hexToRgba(c, 0.45);
                ctx.fillRect(tl.x - tl.width * 0.55, tl.y, tl.width * 1.1, tl.length);
            } else {
                ctx.setLineDash([12, 10]);
                ctx.beginPath();
                ctx.moveTo(tl.x, tl.y);
                ctx.lineTo(tl.x, tl.y + tl.length);
                ctx.stroke();
            }
            ctx.restore();
        }

        ctx.save();
        ctx.translate(boss.x, boss.y);
        ctx.fillStyle = flash ? '#ffffff' : '#121826';
        ctx.strokeStyle = c;
        ctx.lineWidth = 3.5;

        if (boss.cType === 'boss1') {
            // TITAN OMEGA：雙爪重裝主力艦
            ctx.beginPath();
            ctx.moveTo(w * 0.5, h * 0.96);
            ctx.lineTo(w * 0.68, h * 0.68);
            ctx.lineTo(w * 0.96, h * 0.82);
            ctx.lineTo(w, h * 0.15);
            ctx.lineTo(w * 0.65, 0);
            ctx.lineTo(w * 0.35, 0);
            ctx.lineTo(0, h * 0.15);
            ctx.lineTo(w * 0.04, h * 0.82);
            ctx.lineTo(w * 0.32, h * 0.68);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // 裝甲紋理與反應核心
            ctx.fillStyle = c;
            ctx.fillRect(w * 0.14, h * 0.18, w * 0.14, h * 0.38);
            ctx.fillRect(w * 0.72, h * 0.18, w * 0.14, h * 0.38);
            ctx.beginPath(); ctx.arc(w * 0.5, h * 0.44, w * 0.14, 0, Math.PI * 2); ctx.fill();
        } else if (boss.cType === 'boss2') {
            // VOID SERAPHIM：六翼等離子天使
            const flap = Math.sin(time * 4) * 14;
            ctx.fillStyle = this.hexToRgba(c, 0.25);
            ctx.beginPath();
            ctx.moveTo(w * 0.5, h * 0.45);
            ctx.lineTo(w * 1.18, h * 0.05 + flap);
            ctx.lineTo(w * 0.96, h * 0.65);
            ctx.closePath();
            ctx.moveTo(w * 0.5, h * 0.45);
            ctx.lineTo(-w * 0.18, h * 0.05 + flap);
            ctx.lineTo(w * 0.04, h * 0.65);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.fillStyle = flash ? '#fff' : '#0f172a';
            ctx.beginPath();
            ctx.moveTo(w * 0.5, h * 0.92);
            ctx.lineTo(w * 0.78, h * 0.45);
            ctx.lineTo(w * 0.5, h * 0.05);
            ctx.lineTo(w * 0.22, h * 0.45);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = c;
            ctx.beginPath(); ctx.arc(w * 0.5, h * 0.46, w * 0.11, 0, Math.PI * 2); ctx.fill();
        } else if (boss.cType === 'boss3') {
            // CYBER LEVIATHAN：賽博蝠鱝巨獸
            ctx.beginPath();
            ctx.moveTo(w * 0.5, h * 0.94);
            ctx.quadraticCurveTo(w * 0.85, h * 0.72, w, h * 0.28);
            ctx.lineTo(w * 0.68, h * 0.1);
            ctx.lineTo(w * 0.5, h * 0.28);
            ctx.lineTo(w * 0.32, h * 0.1);
            ctx.lineTo(0, h * 0.28);
            ctx.quadraticCurveTo(w * 0.15, h * 0.72, w * 0.5, h * 0.94);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // 生物發光節點
            ctx.fillStyle = c;
            [-0.28, 0, 0.28].forEach((ox) => {
                ctx.beginPath();
                ctx.arc(w * (0.5 + ox), h * (0.45 - Math.abs(ox) * 0.2), w * 0.07, 0, Math.PI * 2);
                ctx.fill();
            });
        } else if (boss.cType === 'boss4') {
            // SYNTH DREADNOUGHT：六角要塞母艦
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
                const rx = w * 0.5 + Math.cos(a) * w * 0.48;
                const ry = h * 0.5 + Math.sin(a) * h * 0.44;
                if (i === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
            }
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            ctx.save();
            ctx.translate(w * 0.5, h * 0.5);
            ctx.rotate(time * 0.8);
            ctx.strokeStyle = c;
            ctx.lineWidth = 3;
            ctx.strokeRect(-w * 0.26, -h * 0.26, w * 0.52, h * 0.52);
            ctx.restore();
            ctx.fillStyle = c;
            ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, w * 0.14, 0, Math.PI * 2); ctx.fill();
        } else {
            // HOLOGRAPHIC OVERLORD：旋轉神聖幾何核心
            ctx.save();
            ctx.translate(w * 0.5, h * 0.5);
            ctx.rotate(time * 0.9);
            ctx.strokeRect(-w * 0.34, -h * 0.34, w * 0.68, h * 0.68);
            ctx.rotate(-time * 1.9);
            ctx.strokeStyle = '#00f2fe';
            ctx.strokeRect(-w * 0.26, -h * 0.26, w * 0.52, h * 0.52);
            ctx.rotate(time * 2.5);
            ctx.strokeStyle = '#e040fb';
            ctx.beginPath();
            ctx.moveTo(0, -w * 0.32);
            ctx.lineTo(w * 0.28, w * 0.18);
            ctx.lineTo(-w * 0.28, w * 0.18);
            ctx.closePath();
            ctx.stroke();
            ctx.fillStyle = c;
            ctx.beginPath(); ctx.arc(0, 0, w * 0.13, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // 高亮內核
        if (!flash) {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(w * 0.5, boss.cType === 'boss1' ? h * 0.44 : h * 0.48, w * 0.055, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    },

    drawBullet(ctx, b) {
        if (b.type === WPN_TYPE.LASER) {
            ctx.save();
            ctx.fillStyle = this.hexToRgba(b.color, 0.38);
            ctx.fillRect(b.x - 4, b.y, b.width + 8, b.height);
            ctx.fillStyle = b.color;
            ctx.fillRect(b.x, b.y, b.width, b.height);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(b.x + b.width * 0.26, b.y, b.width * 0.48, b.height);
            ctx.restore();
        } else if (b.type === WPN_TYPE.MISSILE) {
            this.drawGlow(ctx, b.x + b.width / 2, b.y + b.height / 2, 16, b.color, 0.6);
            ctx.save();
            ctx.translate(b.x + b.width / 2, b.y + b.height / 2);
            ctx.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
            ctx.fillStyle = '#e6fff2';
            ctx.beginPath();
            ctx.moveTo(0, -10);
            ctx.lineTo(5, 8);
            ctx.lineTo(0, 4);
            ctx.lineTo(-5, 8);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        } else {
            this.drawGlow(ctx, b.x + b.width / 2, b.y + b.height / 2, Math.max(b.width, 10) * 1.4, b.color, 0.48);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(b.x + 1, b.y + 1, Math.max(2, b.width - 2), Math.max(4, b.height - 2));
            ctx.fillStyle = b.color;
            ctx.fillRect(b.x, b.y + b.height * 0.65, b.width, b.height * 0.35);
        }
    },

    drawEnemyBullet(ctx, eb) {
        // 彈幕高可讀性：鮮豔光暈 + 清晰白核
        this.drawGlow(ctx, eb.x, eb.y, eb.radius * 2.2, eb.color, 0.55);
        ctx.save();
        ctx.translate(eb.x, eb.y);
        ctx.fillStyle = eb.color;
        ctx.beginPath();
        ctx.arc(0, 0, eb.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, eb.radius * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    },

    drawLightningArc(ctx, arc) {
        ctx.save();
        ctx.globalAlpha = arc.alpha;
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = arc.width;
        ctx.beginPath();
        for (let i = 0; i < arc.points.length; i++) {
            const p = arc.points[i];
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.2, arc.width * 0.42);
        ctx.stroke();
        ctx.restore();
    },

    drawGem(ctx, gem) {
        this.drawGlow(ctx, gem.x, gem.y, 13, gem.color, 0.55);
        ctx.save();
        ctx.translate(gem.x, gem.y);
        ctx.rotate(gem.angle);
        ctx.fillStyle = gem.color;
        ctx.beginPath();
        ctx.moveTo(0, -gem.radius * 1.45);
        ctx.lineTo(gem.radius * 0.9, 0);
        ctx.lineTo(0, gem.radius * 1.45);
        ctx.lineTo(-gem.radius * 0.9, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, -gem.radius * 0.55);
        ctx.lineTo(gem.radius * 0.35, 0);
        ctx.lineTo(0, gem.radius * 0.55);
        ctx.lineTo(-gem.radius * 0.35, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    },

    drawCore(ctx, core) {
        this.drawGlow(ctx, core.x, core.y, 16, '#e040fb', 0.72);
        ctx.save();
        ctx.translate(core.x, core.y);
        ctx.rotate(core.angle);
        ctx.fillStyle = '#e040fb';
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const px = Math.cos(a) * core.radius;
            const py = Math.sin(a) * core.radius;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, core.radius * 0.38, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    },

    drawItem(ctx, item, time) {
        const glowColor = item.type === 'magnet' ? '#00f2fe' : (item.type === 'heal' ? '#ff4d6d' : '#ffd000');
        const pulse = 1 + Math.sin(time * 8) * 0.14;
        this.drawGlow(ctx, item.x, item.y, 24 * pulse, glowColor, 0.7);
        ctx.save();
        ctx.translate(item.x, item.y);
        ctx.scale(pulse, pulse);
        ctx.strokeStyle = glowColor;
        ctx.fillStyle = 'rgba(10, 18, 32, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = '18px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const icon = item.type === 'magnet' ? '🧲' : (item.type === 'heal' ? '❤️' : '💣');
        ctx.fillText(icon, 0, 1);
        ctx.restore();
    }
};
