/* player.js — програвач кадрів анімації (перенесено з ЛР № 2) */
(function (root) {
  'use strict';
  const S = root.Ode = root.Ode || {};

  /** Програвач: show(index) викликається для кожного кадру від 0 до count − 1. */
  class Player {
    constructor(show) {
      this.show = show;
      this.count = 0;
      this.index = 0;
      this.delay = 400;
      this.timer = null;
      this.onState = null;
    }

    load(count) {
      this.pause();
      this.count = count;
      this.seek(0);
    }

    seek(i) {
      this.index = Math.max(0, Math.min(this.count - 1, i));
      if (this.count) this.show(this.index);
      if (this.onState) this.onState();
    }

    play() {
      if (this.timer || !this.count) return;
      if (this.index >= this.count - 1) this.seek(0);
      const tick = () => {
        if (this.index >= this.count - 1) { this.pause(); return; }
        this.seek(this.index + 1);
        this.timer = setTimeout(tick, this.delay);
      };
      this.timer = setTimeout(tick, this.delay);
      if (this.onState) this.onState();
    }

    pause() {
      clearTimeout(this.timer);
      this.timer = null;
      if (this.onState) this.onState();
    }
  }

  S.Player = Player;
})(typeof globalThis !== 'undefined' ? globalThis : this);
