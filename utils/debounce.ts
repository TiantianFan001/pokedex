export function createDebounce(delay: number) {
  let timer: number | undefined;

  function cancel() {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
  }

  function schedule(callback: () => void) {
    cancel();
    timer = setTimeout(() => {
      timer = undefined;
      callback();
    }, delay);
  }

  return { schedule, cancel };
}
