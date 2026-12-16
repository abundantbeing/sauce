import { paintHero } from './heroprint.js';

self.onmessage = async ({ data }) => {
  try {
    const c = paintHero(data.w, data.h);
    const blob = await c.convertToBlob({ type: 'image/jpeg', quality: 0.92 });
    self.postMessage({ blob });
  } catch (e) {
    self.postMessage({ error: String(e) });
  }
};
