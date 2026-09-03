import { Message } from "whatsapp-web.js";
import { botLogDebug, botLogWarn } from "../../utils/botLog";
import { commandsSettings } from "../../index.js";

export const COOLDOWN_MULTIPLIER = [ 1, 1.3, 1.5, 2.5, 3];
export const MESSAGES_HISTORY: Map<string, number[]> = new Map();
export const USERS_EXECUTING_COMMANDS: Set<string> = new Set();

const MAX_MULTIPLIER_INDEX = COOLDOWN_MULTIPLIER.length - 1;
const MAX_COOLDOWN = commandsSettings.initialCoolDown * COOLDOWN_MULTIPLIER[MAX_MULTIPLIER_INDEX];

// Auto-clear history
setInterval(() => {
    if (MESSAGES_HISTORY.size === 0) { return; }

    const now = Date.now();
    let clearedCount = 0;

    for (let [user, timestamps] of MESSAGES_HISTORY) {
        const lastTimestamp = timestamps[timestamps.length - 1];
        if (now - lastTimestamp > MAX_COOLDOWN) {
            MESSAGES_HISTORY.delete(user);
            clearedCount++;
            botLogDebug(`COOLDOWN_SYSTEM: Historial limpiado para ${user}:`, timestamps);
        }
    }

    if (clearedCount > 0) {
        botLogDebug(`COOLDOWN_SYSTEM: Limpieza de ${clearedCount} historial/es.`);
    } else {
        botLogDebug('COOLDOWN_SYSTEM: Nada que limpiar.');
    }
}, commandsSettings.clearCommandsHistoryEvery);

function getCurrentCooldown(historyLength: number): number {
    const index = Math.min(historyLength - 1, MAX_MULTIPLIER_INDEX);
    return commandsSettings.initialCoolDown * COOLDOWN_MULTIPLIER[index];
}

export function checkUserCoolDown(message: Message): boolean {
    if (message.fromMe === true) return true;

    const from = message.from;

    if (USERS_EXECUTING_COMMANDS.has(from)) {
        botLogDebug("El usuario tiene un comando en ejecución.")
        return false;
    }
    
    const now = Date.now();
    const userHistory = MESSAGES_HISTORY.get(from);
    if (!userHistory) {
        MESSAGES_HISTORY.set(from, [ Date.now() ]);
        return true;
    }

    const baseCooldown = commandsSettings.initialCoolDown;
    const cooldown = getCurrentCooldown(userHistory.length);
    const lastTimestamp = userHistory[userHistory.length - 1];
    const elapsed = now - lastTimestamp;

    botLogDebug(`COOLDOWN_SYSTEM: from: ${message.phoneNumber} <${message.userName}>, elapsed: ${elapsed}ms, cooldown: ${cooldown}ms`)

    if (elapsed < cooldown) {
        const remaining = cooldown - elapsed;
        botLogDebug("userHistory:", userHistory);
        botLogWarn(`Comando denegado, esperar ${remaining}ms (cooldown: ${cooldown}ms)`);
        return false
    }

    // Limpia los timestamps antiguos del historial según el tiempo
    // transcurrido.  Elimina desde el principio mientras se cumpla:
    // elapsed >= cooldown + (baseCooldown * COOLDOWN_MULTIPLIER[i])
    for (let i = 0; i < COOLDOWN_MULTIPLIER.length; i++) {
        const threshold = cooldown + (baseCooldown * COOLDOWN_MULTIPLIER[i]);
        if (elapsed >= threshold) {
            userHistory.shift();
        } else {
            break;
        }
    }

    userHistory.push(now);

    if (userHistory.length > COOLDOWN_MULTIPLIER.length) {
        userHistory.shift();
    }
    botLogDebug("userHistory:", userHistory);
    return true;
}
