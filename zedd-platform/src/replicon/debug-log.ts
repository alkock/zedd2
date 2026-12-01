import { appendFileSync, mkdirSync } from 'fs'
import { homedir } from 'os'
import path from 'path'

/** TEMPORARY debug logging of the Replicon export, written to ~/zedd/replicon-debug.log */
export const DEBUG_LOG_FILE = path.join(homedir(), 'zedd', 'replicon-debug.log')

export function debugLog(...parts: unknown[]): void {
  const text = parts
    .map((p) => (typeof p === 'string' ? p : p instanceof Error ? String(p) : JSON.stringify(p)))
    .join(' ')
  const line = `${new Date().toISOString()} ${text}`
  console.log('[Replicon debug]', line)
  try {
    mkdirSync(path.dirname(DEBUG_LOG_FILE), { recursive: true })
    appendFileSync(DEBUG_LOG_FILE, line + '\n')
  } catch (e) {
    console.warn('Could not write ' + DEBUG_LOG_FILE, e)
  }
}
