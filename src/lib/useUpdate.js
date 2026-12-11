import { useEffect, useState } from 'react';
import { checkForUpdate } from './update.js';

// Запрос общий на все экраны; повторяется, если приложение долго было свёрнуто.
const RECHECK_MS = 60 * 60 * 1000;
let cached = null;
let checkedAt = 0;
const listeners = new Set();

function run() {
  checkedAt = Date.now();
  cached = checkForUpdate().then((u) => { listeners.forEach((l) => l(u)); return u; });
  return cached;
}

export function useUpdate() {
  const [result, setResult] = useState(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    listeners.add(setResult);
    (cached || run()).then(setResult);
    const onVisible = () => {
      if (!document.hidden && Date.now() - checkedAt > RECHECK_MS) run();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      listeners.delete(setResult);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  async function recheck() {
    setChecking(true);
    setResult(await run());
    setChecking(false);
  }

  const failed = Boolean(result?.failed);
  return { update: failed ? null : result, failed, checking, recheck };
}
