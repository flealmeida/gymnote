export function createLongPress(onPress: () => void, delay = 500) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let origin = { x: 0, y: 0 };
  let consumed = false;
  function cancel() { if (timer !== undefined) clearTimeout(timer); timer = undefined; }
  return {
    start(x: number, y: number) {
      cancel(); consumed = false; origin = { x, y };
      timer = setTimeout(() => { timer = undefined; consumed = true; onPress(); }, delay);
    },
    move(x: number, y: number) { if (Math.hypot(x - origin.x, y - origin.y) > 10) cancel(); },
    end: cancel, cancel,
    consumeClick() { const result = consumed; consumed = false; return result; },
  };
}
