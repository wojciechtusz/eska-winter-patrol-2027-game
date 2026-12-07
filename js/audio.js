// Dźwięki gry w stylu retro (Web Audio API) — bez plików audio.

// ==========================================
// 1. SYNTEZATOR DŹWIĘKÓW RETRO 16-BIT (WEB AUDIO API)
// ==========================================
class RetroAudio {
    constructor() {
        this.ctx = null;
        this.muted = false;
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.ctx = new AudioCtx();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        return !this.muted;
    }

    playTone(freq, type = 'square', duration = 0.12, gainVal = 0.08, slideTo = null) {
        if (this.muted) return;
        this.init();
        if (!this.ctx) return;

        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
            if (slideTo) {
                osc.frequency.exponentialRampToValueAtTime(slideTo, this.ctx.currentTime + duration);
            }
            gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + duration);
        } catch (e) {}
    }

    playUiMove() {
        this.playTone(520, 'square', 0.05, 0.05);
    }

    playUiSelect() {
        this.playTone(660, 'square', 0.07, 0.07);
        setTimeout(() => this.playTone(880, 'square', 0.09, 0.07), 55);
    }

    playJump() {
        this.playTone(260, 'square', 0.18, 0.09, 620);
    }

    playTrick() {
        this.playTone(587.33, 'triangle', 0.08, 0.09);
        setTimeout(() => this.playTone(783.99, 'triangle', 0.08, 0.09), 65);
        setTimeout(() => this.playTone(1046.5, 'triangle', 0.14, 0.09), 130);
    }

    playGate() {
        this.playTone(659.25, 'square', 0.08, 0.08);
        setTimeout(() => this.playTone(987.77, 'square', 0.14, 0.08), 70);
    }

    playLevelUp() {
        this.playTone(523.25, 'square', 0.08, 0.09);
        setTimeout(() => this.playTone(659.25, 'square', 0.08, 0.09), 80);
        setTimeout(() => this.playTone(783.99, 'square', 0.08, 0.09), 160);
        setTimeout(() => this.playTone(1046.5, 'square', 0.22, 0.09), 240);
    }

    playStar() {
        this.playTone(880, 'sine', 0.07, 0.09);
        setTimeout(() => this.playTone(1318.5, 'sine', 0.14, 0.09), 60);
    }

    playCrash() {
        this.playTone(160, 'sawtooth', 0.28, 0.12, 48);
    }

    playGameOver() {
        const notes = [440, 392, 349.23, 293.66];
        notes.forEach((n, idx) => {
            setTimeout(() => this.playTone(n, 'sawtooth', 0.22, 0.09), idx * 180);
        });
    }
}

const audio = new RetroAudio();
