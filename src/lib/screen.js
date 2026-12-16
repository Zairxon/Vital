import { Capacitor, registerPlugin } from '@capacitor/core';

const Screen = registerPlugin('Screen');

/** Применяет запрет скриншотов к открытому окну (только в Android). */
export async function applyScreenshotBlock(secure) {
  if (!Capacitor.isNativePlatform()) return;
  await Screen.setSecure({ secure });
}
