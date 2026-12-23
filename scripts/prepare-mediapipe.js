import { copyFile, mkdir, readdir } from 'node:fs/promises';

const source = new URL('../node_modules/@mediapipe/tasks-vision/', import.meta.url);
const target = new URL('../public/mediapipe/wasm/', import.meta.url);
await mkdir(target, { recursive: true });
for (const name of await readdir(new URL('wasm/', source))) {
  if (name.startsWith('vision_') && (name.endsWith('.js') || name.endsWith('.wasm'))) {
    await copyFile(new URL('wasm/' + name, source), new URL(name, target));
  }
}
for (const name of ['LICENSE', 'NOTICE']) {
  await copyFile(new URL(name, source), new URL('../public/mediapipe/' + name, import.meta.url));
}
