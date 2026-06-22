import { getTimeString } from "./getTimeString.js";
import { logSettings } from "../index.js";

function messageBase(): string {
    if (logSettings.printTimestamp === false) return '';

    const timestamp = getTimeString(Date.now(), true, true, true);
    return `[${timestamp}]`;
}

enum LogLevel {
    DEBUG = 0,
    INFO  = 1,
    WARN  = 2,
    ERROR = 3,
    NONE  = 4
}

const currentLevel: LogLevel = (() => {
    switch (logSettings.logLevel) {
        case 'DEBUG': return LogLevel.DEBUG;
        case 'INFO':  return LogLevel.INFO;
        case 'WARN':  return LogLevel.WARN;
        case 'ERROR': return LogLevel.ERROR;
        case 'NONE':  return LogLevel.NONE;
        default:      return LogLevel.INFO;
    }
})();

function log(label: string, color: string | null, level: LogLevel, ...content: any[]) {
    if (level < currentLevel) return;

    if (label == '' && !logSettings.printTimestamp) {
        console.log(...content);
        return;
    }

    if (color == null) color = '0';
    
    if (label.length > 0) label = `${(logSettings.printTimestamp ? ' ' : '')}${label}:`;

    // Imprimir con o sin color
    console.log(`\x1b[${color}m${messageBase()}${label}\x1b[0m`, ...content);
}

export function botLog(...content: any[]): void {
    log('', '44', LogLevel.INFO, ...content);
}

export function botLogError(...content: any[]): void {
    log('ERROR', '41', LogLevel.ERROR, ...content);
}

export function botLogWarn(...content: any[]): void {
    log('WARN', '43', LogLevel.WARN, ...content);
}

export function botLogOk(...content: any[]): void {
    log('', '42', LogLevel.INFO, ...content);
}

export function botLogNeutral(...content: any[]): void {
    log('', null, LogLevel.INFO, ...content);
}

export function botLogDebug(...content: any[]): void {
    log('DEBUG', '46', LogLevel.DEBUG, ...content);
}
