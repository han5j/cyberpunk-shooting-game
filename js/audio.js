/**
 * 虛空收割者：天頂突擊 - Void Harvester
 * 雙模式程序化音訊引擎：Dark Synthwave / Lo-Fi Wabi-Sabi + 動態打擊音效
 */

const AudioEngine = {
    ctx: null,
    masterGain: null,
    musicGain: null,
    sfxGain: null,
    filter: null,
    noiseBuffer: null,
    vinylNode: null,
    vinylGain: null,
    stepTimer: null,
    stepIndex: 0,
    started: false,
    lastShootSound: 0,
    lastExpSound: 0,
    lastHitSound: 0,
    comboPitch: 0,
    settings: {
        musicMode: 'synthwave',
        musicVol: 0.45,
        sfxVol: 0.7
    },

    init(settings) {
        if (settings) this.settings = { ...this.settings, ...settings };
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();

            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = 0.9;
            this.masterGain.connect(this.ctx.destination);

            this.musicGain = this.ctx.createGain();
            this.musicGain.gain.value = this.settings.musicMode === 'off' ? 0 : this.settings.musicVol;
            this.filter = this.ctx.createBiquadFilter();
            this.filter.type = 'lowpass';
            this.filter.frequency.value = this.settings.musicMode === 'lofi' ? 1600 : 4200;
            this.filter.connect(this.musicGain);
            this.musicGain.connect(this.masterGain);

            this.sfxGain = this.ctx.createGain();
            this.sfxGain.gain.value = this.settings.sfxVol;
            this.sfxGain.connect(this.masterGain);

            // 共用白噪音 buffer（爆炸、軍鼓、黑膠、電弧）
            const len = this.ctx.sampleRate * 1.5;
            this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
            const data = this.noiseBuffer.getChannelData(0);
            for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        }

        if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
        if (!this.started) {
            this.started = true;
            this.startSequencer();
        }
        this.applySettings(this.settings);
    },

    applySettings(settings) {
        this.settings = { ...this.settings, ...settings };
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const targetMusic = this.settings.musicMode === 'off' ? 0 : this.settings.musicVol;
        this.musicGain.gain.setTargetAtTime(targetMusic, now, 0.06);
        this.sfxGain.gain.setTargetAtTime(this.settings.sfxVol, now, 0.04);
        this.filter.frequency.setTargetAtTime(this.settings.musicMode === 'lofi' ? 1500 : 4400, now, 0.12);
        if (this.settings.musicMode === 'lofi') this.ensureVinyl();
        else if (this.vinylGain) this.vinylGain.gain.setTargetAtTime(0, now, 0.1);
    },

    ensureVinyl() {
        if (!this.ctx || !this.noiseBuffer) return;
        if (!this.vinylNode) {
            const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
            const d = buf.getChannelData(0);
            for (let i = 0; i < d.length; i++) {
                d[i] = Math.random() > 0.996 ? (Math.random() - 0.5) * 0.28 : (Math.random() - 0.5) * 0.008;
            }
            this.vinylNode = this.ctx.createBufferSource();
            this.vinylNode.buffer = buf;
            this.vinylNode.loop = true;
            this.vinylGain = this.ctx.createGain();
            this.vinylGain.gain.value = 0;
            this.vinylNode.connect(this.vinylGain);
            this.vinylGain.connect(this.musicGain);
            this.vinylNode.start();
        }
        this.vinylGain.gain.setTargetAtTime(this.settings.musicMode === 'lofi' ? 0.22 : 0, this.ctx.currentTime, 0.15);
    },

    getStateRef: () => ({ state: STATE.MENU, stage: 1, boss: false }),

    startSequencer() {
        if (this.stepTimer) clearInterval(this.stepTimer);
        this.stepTimer = setInterval(() => {
            if (!this.ctx || this.ctx.state !== 'running') return;
            if (this.settings.musicMode === 'off') return;
            const ref = this.getStateRef();
            const isActive = ref.state === STATE.PLAYING || ref.state === STATE.BOSS_FIGHT || ref.state === STATE.WARNING || ref.state === STATE.MENU || ref.state === STATE.HANGAR;
            if (!isActive) return;

            if (this.settings.musicMode === 'synthwave') {
                this.playSynthStep(this.stepIndex, ref.stage, ref.boss, ref.state === STATE.MENU);
            } else {
                this.playLofiStep(this.stepIndex, ref.stage);
            }
            this.stepIndex++;
        }, 125); // 16th note @ ~120 BPM
    },

    midiToFreq(note) {
        return 440 * Math.pow(2, (note - 69) / 12);
    },

    playSynthStep(step, stage, isBoss, isMenu) {
        const now = this.ctx.currentTime;
        const s = step % 16;
        const bar = Math.floor(step / 16) % 4;

        // 暗黑合成器進行 (Dm - Bb - Gm - A / Boss: Em - C - D - B)
        const bassRoots = isBoss ? [40, 36, 38, 35] : [38, 34, 31, 33];
        const root = bassRoots[bar] + ((stage % 3 === 0) ? 2 : 0);

        // 16分音符 Driving Bass
        const bassOsc = this.ctx.createOscillator();
        const bassGain = this.ctx.createGain();
        const bassFilter = this.ctx.createBiquadFilter();
        bassOsc.type = 'sawtooth';
        const octave = (s % 2 === 1 && isBoss) ? 12 : 0;
        bassOsc.frequency.setValueAtTime(this.midiToFreq(root + octave), now);
        bassFilter.type = 'lowpass';
        bassFilter.frequency.setValueAtTime(isBoss ? 900 : 620, now);
        bassFilter.frequency.exponentialRampToValueAtTime(160, now + 0.1);
        bassGain.gain.setValueAtTime(isMenu ? 0.045 : 0.09, now);
        bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.115);
        bassOsc.connect(bassFilter);
        bassFilter.connect(bassGain);
        bassGain.connect(this.filter);
        bassOsc.start(now);
        bassOsc.stop(now + 0.12);

        // 強勁四拍底鼓
        if (!isMenu && (s % 4 === 0 || (isBoss && s === 14))) {
            const kOsc = this.ctx.createOscillator();
            const kGain = this.ctx.createGain();
            kOsc.type = 'sine';
            kOsc.frequency.setValueAtTime(150, now);
            kOsc.frequency.exponentialRampToValueAtTime(38, now + 0.11);
            kGain.gain.setValueAtTime(0.24, now);
            kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
            kOsc.connect(kGain);
            kGain.connect(this.musicGain);
            kOsc.start(now);
            kOsc.stop(now + 0.17);
        }

        // 復古 Gated Snare
        if (!isMenu && (s === 4 || s === 12)) {
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuffer;
            const bp = this.ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.value = 1800;
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.11, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            src.connect(bp);
            bp.connect(g);
            g.connect(this.musicGain);
            src.start(now);
            src.stop(now + 0.13);
        }

        // Hi-hat 律動
        if (!isMenu && s % 2 === 1) {
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuffer;
            const hp = this.ctx.createBiquadFilter();
            hp.type = 'highpass';
            hp.frequency.value = 7200;
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.025, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
            src.connect(hp);
            hp.connect(g);
            g.connect(this.musicGain);
            src.start(now);
            src.stop(now + 0.04);
        }

        // 賽博琶音主旋律
        const arpOffsets = isBoss ? [0, 3, 7, 10, 12, 10, 7, 3] : [0, 7, 12, 7, 3, 7, 10, 12];
        if (s % 2 === 0 || isBoss) {
            const arpNote = root + 24 + arpOffsets[(s + bar * 2) % arpOffsets.length];
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = isBoss ? 'square' : 'triangle';
            osc.frequency.setValueAtTime(this.midiToFreq(arpNote), now);
            g.gain.setValueAtTime(isMenu ? 0.018 : 0.028, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
            osc.connect(g);
            g.connect(this.filter);
            osc.start(now);
            osc.stop(now + 0.14);
        }
    },

    playLofiStep(step, stage) {
        if (step % 2 !== 0) return; // 降速至 60-75 BPM Chill 感
        const now = this.ctx.currentTime;
        const tracks = [
            [60, 62, 64, 67, 69, 67, 64, 60, null, 62, 67, null, 64, 62, 60, null],
            [57, 59, 60, 64, 57, 60, 64, null, 53, 57, 60, 64, 52, 57, 60, null],
            [52, 57, 60, 64, 52, 57, 64, null, 52, 57, 60, 64, 55, 60, 67, null]
        ];
        const basses = [
            [48, null, 48, null, 45, null, 45, null],
            [45, null, 45, null, 41, null, 41, null],
            [40, null, 40, null, 40, null, 40, null]
        ];
        const idx = (stage - 1) % tracks.length;
        const half = Math.floor(step / 2);
        const note = tracks[idx][half % 16];
        const bass = basses[idx][Math.floor(half / 2) % 8];

        if (note) {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = this.midiToFreq(note);
            g.gain.setValueAtTime(0, now);
            g.gain.linearRampToValueAtTime(0.055, now + 0.08);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
            osc.connect(g);
            g.connect(this.filter);
            osc.start(now);
            osc.stop(now + 0.6);
        }
        if (half % 2 === 0 && bass) {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.value = this.midiToFreq(bass) / 2;
            g.gain.setValueAtTime(0.06, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
            osc.connect(g);
            g.connect(this.filter);
            osc.start(now);
            osc.stop(now + 0.75);
        }
    },

    play(type, param = 0) {
        if (!this.ctx || this.ctx.state !== 'running' || this.settings.sfxVol <= 0.001) return;
        const now = this.ctx.currentTime;

        if (type === 'shoot') {
            if (now - this.lastShootSound < 0.045) return;
            this.lastShootSound = now;
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            const jitter = 0.94 + Math.random() * 0.14;
            if (param === WPN_TYPE.LASER) {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(980 * jitter, now);
                osc.frequency.exponentialRampToValueAtTime(320 * jitter, now + 0.09);
                g.gain.setValueAtTime(0.04, now);
            } else if (param === WPN_TYPE.MISSILE) {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(240 * jitter, now);
                osc.frequency.exponentialRampToValueAtTime(520 * jitter, now + 0.08);
                g.gain.setValueAtTime(0.05, now);
            } else if (param === WPN_TYPE.TESLA) {
                osc.type = 'square';
                osc.frequency.setValueAtTime(1400 * jitter, now);
                osc.frequency.exponentialRampToValueAtTime(620 * jitter, now + 0.06);
                g.gain.setValueAtTime(0.032, now);
            } else {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(760 * jitter, now);
                osc.frequency.exponentialRampToValueAtTime(240 * jitter, now + 0.05);
                g.gain.setValueAtTime(0.042, now);
            }
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
            osc.connect(g);
            g.connect(this.sfxGain);
            osc.start(now);
            osc.stop(now + 0.09);
            return;
        }

        if (type === 'hit') {
            if (now - this.lastHitSound < 0.06) return;
            this.lastHitSound = now;
            // 低音衝擊 + 噪音碎裂
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(160, now);
            osc.frequency.exponentialRampToValueAtTime(36, now + 0.19);
            g.gain.setValueAtTime(0.16, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
            osc.connect(g);
            g.connect(this.sfxGain);
            osc.start(now);
            osc.stop(now + 0.24);
            return;
        }

        if (type === 'explode') {
            const scale = Math.min(1.6, Math.max(0.4, param || 0.7));
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuffer;
            const lp = this.ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(900 * scale, now);
            lp.frequency.exponentialRampToValueAtTime(110, now + 0.28 * scale);
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.08 * scale, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.3 * scale);
            src.connect(lp);
            lp.connect(g);
            g.connect(this.sfxGain);
            src.start(now);
            src.stop(now + 0.32 * scale);
            return;
        }

        if (type === 'exp') {
            if (now - this.lastExpSound < 0.035) return;
            this.lastExpSound = now;
            this.comboPitch = Math.min(12, param || 0);
            const base = 780 * Math.pow(1.045, this.comboPitch);
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(base, now);
            osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.075);
            g.gain.setValueAtTime(0.045, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
            osc.connect(g);
            g.connect(this.sfxGain);
            osc.start(now);
            osc.stop(now + 0.1);
            return;
        }

        if (type === 'chip') {
            [1046, 1318].forEach((f, i) => {
                const o = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(f, now + i * 0.045);
                g.gain.setValueAtTime(0.06, now + i * 0.045);
                g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.14);
                o.connect(g);
                g.connect(this.sfxGain);
                o.start(now + i * 0.045);
                o.stop(now + i * 0.045 + 0.15);
            });
            return;
        }

        if (type === 'graze') {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(2200 + Math.random() * 400, now);
            osc.frequency.exponentialRampToValueAtTime(1100, now + 0.04);
            g.gain.setValueAtTime(0.035, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
            osc.connect(g);
            g.connect(this.sfxGain);
            osc.start(now);
            osc.stop(now + 0.05);
            return;
        }

        if (type === 'dash') {
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuffer;
            const bp = this.ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(2600, now);
            bp.frequency.exponentialRampToValueAtTime(420, now + 0.18);
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.14, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
            src.connect(bp);
            bp.connect(g);
            g.connect(this.sfxGain);
            src.start(now);
            src.stop(now + 0.22);
            return;
        }

        if (type === 'shieldBreak') {
            [1200, 880, 420].forEach((f, i) => {
                const o = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(f, now + i * 0.04);
                g.gain.setValueAtTime(0.07, now + i * 0.04);
                g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.18);
                o.connect(g);
                g.connect(this.sfxGain);
                o.start(now + i * 0.04);
                o.stop(now + i * 0.04 + 0.2);
            });
            return;
        }

        if (type === 'warning') {
            [0, 0.36, 0.72].forEach((offset) => {
                const o = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(420, now + offset);
                o.frequency.linearRampToValueAtTime(220, now + offset + 0.28);
                g.gain.setValueAtTime(0.08, now + offset);
                g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.3);
                o.connect(g);
                g.connect(this.sfxGain);
                o.start(now + offset);
                o.stop(now + offset + 0.31);
            });
            return;
        }

        if (type === 'levelup') {
            [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
                const o = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(f, now + i * 0.075);
                g.gain.setValueAtTime(0.085, now + i * 0.075);
                g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.45);
                o.connect(g);
                g.connect(this.sfxGain);
                o.start(now + i * 0.075);
                o.stop(now + i * 0.075 + 0.48);
            });
            return;
        }

        if (type === 'achievement') {
            [587.33, 739.99, 880, 1174.66].forEach((f, i) => {
                const o = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                o.type = 'sine';
                o.frequency.setValueAtTime(f, now + i * 0.09);
                g.gain.setValueAtTime(0.09, now + i * 0.09);
                g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.55);
                o.connect(g);
                g.connect(this.sfxGain);
                o.start(now + i * 0.09);
                o.stop(now + i * 0.09 + 0.58);
            });
            return;
        }

        if (type === 'bomb') {
            const o = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(140, now);
            o.frequency.exponentialRampToValueAtTime(24, now + 0.9);
            g.gain.setValueAtTime(0.32, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
            o.connect(g);
            g.connect(this.sfxGain);
            o.start(now);
            o.stop(now + 1.15);
            this.play('explode', 1.6);
            return;
        }

        if (type === 'ui') {
            const o = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(680, now);
            o.frequency.exponentialRampToValueAtTime(920, now + 0.045);
            g.gain.setValueAtTime(0.04, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
            o.connect(g);
            g.connect(this.sfxGain);
            o.start(now);
            o.stop(now + 0.06);
        }
    }
};
