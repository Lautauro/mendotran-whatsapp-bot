import { BusColor } from "../../ts/types/mendotran";

export const BUS_COLOR_LIST: Array<{ emoji: BusColor; r: number; g: number; b: number }> = [
    { emoji: '⬜', r: 255, g: 255, b: 255 },
    { emoji: '🟩', r: 61,  g: 149, b: 37  },
    { emoji: '🟫', r: 139, g: 69,  b: 19  },
    { emoji: '🟨', r: 255, g: 255, b: 0   },
    { emoji: '🟧', r: 255, g: 165, b: 0   },
    { emoji: '🟥', r: 255, g: 0,   b: 0   },
    { emoji: '🟪', r: 128, g: 0,   b: 128 },
    { emoji: '🟦', r: 0,   g: 0,   b: 255 }
];

export const EMOJI_TIME: readonly string[][] = [
    ['🕛', '🕧'], // 00 - 12
    ['🕐', '🕜'], // 01 - 13
    ['🕑', '🕝'], // 02 - 14
    ['🕒', '🕞'], // 03 - 15
    ['🕓', '🕟'], // 04 - 16
    ['🕔', '🕠'], // 05 - 17
    ['🕕', '🕡'], // 06 - 18
    ['🕖', '🕢'], // 07 - 19
    ['🕗', '🕣'], // 08 - 20
    ['🕘', '🕤'], // 09 - 21
    ['🕙', '🕥'], // 10 - 22
    ['🕚', '🕦'], // 11 - 23
];

/**
 * Devuelve el color en emoji de un color en HEX.
 * @param {string} hex - Código del color en HEX.
 * @returns {BusColor}
 */
export function hexToEmoji(hex: string): BusColor {
    if (hex.length < 6) {
        return '🔲';
    }

    const r = parseInt(hex.slice(0,2), 16);
    const g = parseInt(hex.slice(2,4), 16);
    const b = parseInt(hex.slice(4,6), 16);

    let minDistance = Infinity;
    let closest = BUS_COLOR_LIST[0];
    for (const e of BUS_COLOR_LIST) {
        const distance = sumarCuadrados(r - e.r, g - e.g, b - e.b);
        if (distance < minDistance) {
            minDistance = distance;
            closest = e;
        }
    }
    return closest.emoji;
}

/**
 * Sumar el cuadrado de cada número de un arreglo de números.
 */
function sumarCuadrados(...nums: number[]): number {
    return nums.reduce((accumulator, value) =>  (value*value) + accumulator, 0 )
}

/**
 * Transforma la hora epoch en un emoji de reloj que indica aproximadamente el mismo horario.
 * @param {number} unixTime - Hora epoch.
 * @returns {string} Emoji: 🕛 🕐 🕑 🕒 🕓 🕔 🕕 🕖 🕗 🕘 🕙 🕚.
 */
export function timeToEmoji(unixTime: number): string {
    const time: Date = new Date(unixTime);
    const minutes: number = time.getMinutes();
    const hours: number = time.getHours() % 12;
    
    return (EMOJI_TIME[hours][Math.round(minutes / 60)]);
}
