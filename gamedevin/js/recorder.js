export class GameplayRecorder {
  constructor(options = {}) {
    this.sampleIntervalMs = options.sampleIntervalMs || 100;
    this.samples = [];
    this.elapsedSampleMs = 0;
    this.enabled = true;
    this.stats = {
      shotsFired: 0,
      headshots: 0,
      reloads: 0,
      startTime: Date.now(),
    };
  }

  recordShot(isHeadshot = false) {
    if (!this.enabled) return;
    this.stats.shotsFired++;
    if (isHeadshot) this.stats.headshots++;
  }

  recordReload() {
    if (!this.enabled) return;
    this.stats.reloads++;
  }

  update(dt, snapshot) {
    if (!this.enabled || !snapshot) return;
    this.elapsedSampleMs += dt * 1000;
    if (this.elapsedSampleMs < this.sampleIntervalMs) return;
    this.elapsedSampleMs %= this.sampleIntervalMs;

    this.samples.push({
      t: Number(((Date.now() - this.stats.startTime) / 1000).toFixed(2)),
      state: snapshot.state,
      action: snapshot.action,
    });
  }

  exportJson(filename = null) {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      totalSamples: this.samples.length,
      summary: {
        ...this.stats,
        headshotRate:
          this.stats.shotsFired > 0
            ? Number((this.stats.headshots / this.stats.shotsFired).toFixed(3))
            : 0,
      },
      samples: this.samples,
    };

    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `bot_training_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
}
