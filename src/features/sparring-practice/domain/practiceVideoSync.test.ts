import { createPracticeVideoSync } from './practiceVideoSync';

function setup() {
  let now = 0;
  const player = {
    currentTime: 0, playbackRate: 1, playing: false, status: 'readyToPlay', duration: 120,
    play: jest.fn(() => { player.playing = true; }),
    pause: jest.fn(() => { player.playing = false; }),
  };
  const sync = createPracticeVideoSync(player, () => now);
  return { player, sync, time: (value: number) => { now = value; } };
}

describe('native practice video synchronization', () => {
  it('applies control revisions immediately, including small repeated seeks and seek back from end', () => {
    const { player, sync, time } = setup();
    sync({ status: 'RUNNING', mediaOffsetMs: 10000, receivedAt: 0, timelineVersion: 1 });
    time(100);
    sync({ status: 'RUNNING', mediaOffsetMs: 10400, receivedAt: 100, timelineVersion: 2 });
    expect(player.currentTime).toBe(10.4);
    time(200);
    sync({ status: 'PAUSED', mediaOffsetMs: 10200, receivedAt: 200, timelineVersion: 3 });
    expect(player.currentTime).toBe(10.2);
    expect(player.playing).toBe(false);
    time(250);
    sync({ status: 'PAUSED', mediaOffsetMs: 11000, receivedAt: 250, timelineVersion: 4 });
    expect(player.currentTime).toBe(11);
    time(300);
    sync({ status: 'RUNNING', mediaOffsetMs: 11000, receivedAt: 300, timelineVersion: 5 });
    expect(player.playing).toBe(true);
    player.currentTime = 120;
    player.playing = false;
    time(400);
    sync({ status: 'RUNNING', mediaOffsetMs: 20000, receivedAt: 400, timelineVersion: 6 });
    expect(player.currentTime).toBe(20);
    expect(player.playing).toBe(true);
  });

  it('retains the latest pending control while buffering, without replaying it on heartbeat', () => {
    const { player, sync, time } = setup();
    player.status = 'loading';
    sync({ status: 'RUNNING', mediaOffsetMs: 10000, receivedAt: 0, timelineVersion: 1 });
    sync({ status: 'RUNNING', mediaOffsetMs: 20000, receivedAt: 0, timelineVersion: 2 });
    time(500);
    player.status = 'readyToPlay';
    sync({ status: 'RUNNING', mediaOffsetMs: 20000, receivedAt: 0, timelineVersion: 2 });
    expect(player.currentTime).toBe(20.5);
    player.currentTime = 20.3;
    time(600);
    sync({ status: 'RUNNING', mediaOffsetMs: 20600, receivedAt: 600, timelineVersion: 2 });
    expect(player.currentTime).toBe(20.3);
  });

  it('absorbs repeated heartbeat jitter with rate changes instead of seeks', () => {
    const { player, sync, time } = setup();
    sync({ status: 'RUNNING', mediaOffsetMs: 0, receivedAt: 0 });
    for (let t = 5000; t <= 30000; t += 5000) {
      time(t);
      player.currentTime = t / 1000 - 0.3;
      sync({ status: 'RUNNING', mediaOffsetMs: t, receivedAt: t });
      expect(player.currentTime).toBe(t / 1000 - 0.3);
      expect(player.playbackRate).toBe(1.02);
    }
    player.currentTime = 30.3;
    sync({ status: 'RUNNING', mediaOffsetMs: 30000, receivedAt: 30000 });
    expect(player.playbackRate).toBe(0.98);
    player.currentTime = 30;
    sync({ status: 'RUNNING', mediaOffsetMs: 30000, receivedAt: 30000 });
    expect(player.playbackRate).toBe(1);
  });

  it('does not force a seek during loading or because playback temporarily stops', () => {
    const { player, sync, time } = setup();
    sync({ status: 'RUNNING', mediaOffsetMs: 0, receivedAt: 0 });
    time(5000);
    player.status = 'loading';
    player.playing = false;
    player.currentTime = 4.7;
    sync({ status: 'RUNNING', mediaOffsetMs: 5000, receivedAt: 5000 });
    expect(player.currentTime).toBe(4.7);
    player.status = 'readyToPlay';
    sync({ status: 'RUNNING', mediaOffsetMs: 5000, receivedAt: 5000 });
    expect(player.currentTime).toBe(4.7);
    expect(player.playbackRate).toBe(1.02);
  });

  it('seeks large drift once, guards asynchronous recovery, and resets rate on pause', () => {
    const { player, sync, time } = setup();
    sync({ status: 'RUNNING', mediaOffsetMs: 10000, receivedAt: 0 });
    expect(player.currentTime).toBe(10);
    player.currentTime = 0; // native seek completion has not arrived yet
    time(500);
    sync({ status: 'RUNNING', mediaOffsetMs: 10000, receivedAt: 0 });
    expect(player.currentTime).toBe(0);
    time(1500);
    sync({ status: 'RUNNING', mediaOffsetMs: 10000, receivedAt: 0 });
    expect(player.currentTime).toBe(11.5);
    player.playbackRate = 1.02;
    sync({ status: 'PAUSED', mediaOffsetMs: 11500, receivedAt: 1500 });
    expect(player.playbackRate).toBe(1);
    expect(player.playing).toBe(false);
  });

  it('aligns resume and leaves an ended video stopped', () => {
    const { player, sync, time } = setup();
    sync({ status: 'PAUSED', mediaOffsetMs: 10000, receivedAt: 0 });
    time(2000);
    sync({ status: 'RUNNING', mediaOffsetMs: 10400, receivedAt: 2000 });
    expect(player.currentTime).toBe(10.4);
    time(120000);
    player.currentTime = 120;
    player.playing = false;
    sync({ status: 'RUNNING', mediaOffsetMs: 120000, receivedAt: 120000 });
    expect(player.currentTime).toBe(120);
    expect(player.playing).toBe(false);
  });
});
