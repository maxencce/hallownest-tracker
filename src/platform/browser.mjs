// Ouvre une adresse dans le navigateur par défaut, sans shell.
import { spawn } from 'node:child_process';

const COMMANDS = {
  win32: url => ['rundll32', ['url.dll,FileProtocolHandler', url]],
  darwin: url => ['open', [url]],
  linux: url => ['xdg-open', [url]],
};

export function openBrowser(url) {
  const [command, args] = (COMMANDS[process.platform] ?? COMMANDS.linux)(url);
  const child = spawn(command, args, { stdio: 'ignore', detached: true });
  child.on('error', () => console.log(`Ouvre cette adresse dans ton navigateur : ${url}`));
  child.unref();
}
