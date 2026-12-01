// Extraction dans un fil séparé : le tracker reste disponible pendant ce temps.
import { parentPort, workerData } from 'node:worker_threads';
import { extractIcons } from './icon-extractor.mjs';

parentPort.postMessage(extractIcons(workerData.dataDir, workerData.outDir));
