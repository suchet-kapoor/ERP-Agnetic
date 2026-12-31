// Which audio directory the tests build against: the real src/site/audio once it has a playlist,
// otherwise the checked-in fixture (tiny silent files).
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const REAL_AUDIO_DIR = fileURLToPath(new URL('../../src/site/audio', import.meta.url));
export const FIXTURE_AUDIO_DIR = fileURLToPath(new URL('../fixtures/audio-playlist', import.meta.url));
export const hasRealAudio = () => existsSync(`${REAL_AUDIO_DIR}/playlist.json`);
export const audioDir = () => (hasRealAudio() ? REAL_AUDIO_DIR : FIXTURE_AUDIO_DIR);
