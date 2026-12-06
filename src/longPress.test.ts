import { afterEach, describe, expect, it, vi } from 'vitest';
import { createLongPress } from './longPress';
afterEach(() => vi.useRealTimers());
describe('entry long press', () => {
  it('opens actions once on a stationary hold and suppresses the following click', () => {
    vi.useFakeTimers(); const open = vi.fn(); const gesture = createLongPress(open);
    gesture.start(20, 20); vi.advanceTimersByTime(550);
    expect(open).toHaveBeenCalledTimes(1); gesture.end();
    expect(gesture.consumeClick()).toBe(true); expect(gesture.consumeClick()).toBe(false);
  });
  it('keeps a quick tap as normal navigation', () => {
    vi.useFakeTimers(); const open = vi.fn(); const gesture = createLongPress(open);
    gesture.start(20, 20); vi.advanceTimersByTime(100); gesture.end(); vi.advanceTimersByTime(600);
    expect(open).not.toHaveBeenCalled(); expect(gesture.consumeClick()).toBe(false);
  });
  it('does not open actions while scrolling or after a cancelled pointer', () => {
    vi.useFakeTimers(); const open = vi.fn(); const gesture = createLongPress(open);
    gesture.start(20, 20); gesture.move(20, 40); vi.advanceTimersByTime(600);
    gesture.start(20, 20); gesture.cancel(); vi.advanceTimersByTime(600);
    expect(open).not.toHaveBeenCalled();
  });
});
