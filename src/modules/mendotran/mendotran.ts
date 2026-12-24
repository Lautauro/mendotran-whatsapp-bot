import { DatabaseVersion, Arrival, ArrivalsResponse, MetroStopInfo, MendotranBusesData, MendotranStopsData } from '../../ts/interfaces/mendotran.d.js';
import { fetchStopArrivals } from './fetchMendotran.js';
import { getTimeString } from '../../utils/timeUtils.js';
import { botLogError, botLogDebug } from '../../utils/botLog.js';
import { MetroData } from '../../ts/types/mendotran.js';
import { CommandError } from '../commands/commands.js';
import { timeToEmoji } from './emojis.js';
import { ACTUAL_BBDD_VERSION } from '../../index.js';

// Base de datos de Mendotran
const MENDOTRAN_BUSES_DATABASE: MendotranBusesData = require(`../../../json/mendotran-buses.json`);
const MENDOTRAN_STOPS_DATABASE: MendotranStopsData = require(`../../../json/mendotran-stops.json`);
const MENDOTRAN_METRO_DATABASE: MetroData = require(`../../../json/metrotranvia.json`);
const CURRENT_BBDD_VERSION: DatabaseVersion = require('../../../json/.bbdd-version.json');

// Verificar que la versión de la base de datos sea la esperada
if (CURRENT_BBDD_VERSION == undefined || CURRENT_BBDD_VERSION.VERSION == undefined) {
    botLogError(`No se encuentra el archivo "./json/.bbdd-version", es posible que tenga que regenerar la base de datos.\n`
    + `Ejecute "npm run refresh" para regenerar la base de datos.\n\n`
    + "Cerrando programa...");
    process.exit();
} else if (CURRENT_BBDD_VERSION.VERSION != ACTUAL_BBDD_VERSION) {
    botLogError(`Su versión de la base de datos no es compatible, `
    + `ejecute "npm run refresh" para regenerar la base de datos.\n`
    + `Versión esperada: ${ACTUAL_BBDD_VERSION}.\n`
    + `Versión actual: ${CURRENT_BBDD_VERSION.VERSION}.\n\n`
    + "Cerrando programa...");
    process.exit();
}

/**
 * Ordenar la lista de arribos de colectivos según su proximidad.
 * @param {Arrival[]} arrivals - Lista de arribos.
 * @returns {Arrival[]} Lista ordenada
 */
function sortByArrivalTime(arrivals: Arrival[]): Arrival[] {
    if (arrivals.length === 1) {
        arrivals[0].arrivalTime = arrivals[0].predicted ? arrivals[0].predicted : arrivals[0].scheduled;
    } else {
        arrivals.sort((a: Arrival, b: Arrival) => {
            // Esto agrega la variable "arrivalTime".
            if (!a.arrivalTime) {
                a.arrivalTime = a.predicted ? a.predicted : a.scheduled;
            }

            if (!b.arrivalTime) {
                b.arrivalTime = b.predicted ? b.predicted : b.scheduled;
            }

            return a.arrivalTime - b.arrivalTime;
        });
    }
    return arrivals;
}

/**
 * La función recibe el objeto con la información de los arribos y formatea las
 * mismas en una cadena de texto que luego será enviada al usuario.
 * @param {ArrivalsResponse} arrivalsResponse - Respuesta recibida por una solicitud al servidor de mendotran.
 * @param {number} limit - Límite de micros que se imprimirán. Por defecto 10.
 * @returns {string} Cadena de texto con los horarios ordenados por proximidad.
 */
export function arrivalsToString(arrivalsResponse: ArrivalsResponse, limit: number = 10): string {
    let text = "";
    if (arrivalsResponse.arrivals !== undefined && arrivalsResponse.arrivals.length > 0 && arrivalsResponse.references !== undefined) {
        // Ordenar lista por orden de llegada
        arrivalsResponse.arrivals = sortByArrivalTime(arrivalsResponse.arrivals);

        // Esto guarda cual fue el último arribo en ser formateado.
        let lastServiceID: number = 0;

        for (let i = 0; i < limit && i < arrivalsResponse.arrivals.length; i++) {
            const arrival = arrivalsResponse.arrivals[i];

            // De acá sacamos información como el letrero del micro.
            const referencia = arrivalsResponse.references.services[arrival.service_id];
            const busData = MENDOTRAN_BUSES_DATABASE[`${referencia.code}`];

            if (referencia == undefined || !busData) {
                botLogError("No se pudo encontrar información sobre el colectivo.")
                continue;
            }
            // Si el micro actual es el mismo que el anterior, se evitará imprimir el letrero nuevamente.
            if (arrival.service_id != lastServiceID) {
                // Letrero
                let color = busData.color;
                let letrero = referencia.name;
                letrero = letrero.trim()
                                .replaceAll(/\s\s+/g, ' ')                // Borrar doble espacios.
                                .replaceAll(/(\s|\b)(-|–)(\s|\b)/g, ', ') // Remplazar guiones por comas.
                                .toUpperCase();

                if (text.length > 0) text += '\n\n';

                text += `${color} *${referencia.code} - ${letrero}* ${color}\n\n`;
            } else {
                text += '\n\n';
            }
            lastServiceID = arrival.service_id;

            // Horarios
            text += `> ${timeToEmoji(arrival.arrivalTime)} ${getTimeString(arrival.arrivalTime, true, true)} hs`;

            // Aire acondicionado, silla de ruedas
            if (arrivalsResponse.references.vehicles !== undefined && arrival.vehicle_id !== undefined) {
                const vehicle = arrivalsResponse.references.vehicles[arrival.vehicle_id];
                if (vehicle.wheelchair_access == true) {
                    text += ' ♿';
                }
                if (vehicle.air_conditioning == true) {
                    text += ' ❄️';
                }
            }

            const minutesLeft = Math.floor((arrival.arrivalTime - Date.now()) / 60000);
            if (minutesLeft > 0) {
                // Indicar cuantos minutos y/o horas faltan.
                if (minutesLeft >= 60) {
                    const hours = Math.trunc(minutesLeft / 60);
                    text += `\n> ⏳ En ${hours} hora${hours > 1 ? 's' : ''} `;

                    const minutes = minutesLeft % 60;
                    if (minutes) {
                        text += `y ${minutes} minuto${minutes > 1 ? 's' : ''} `;
                    }

                    // Emojis expresivos
                    if (minutesLeft < 90) {
                        text += `😩`;
                    } else if (minutesLeft < 120) {
                        text += `😭`;
                    } else {
                        text += `💀`;
                    }

                } else {
                    text += `\n> ⏳ En ${minutesLeft} minuto${minutesLeft > 1 ? 's' : ''}`;
                }

                if (arrival.predicted) {
                    const delay = Math.floor((arrival.scheduled - arrival.predicted) / 60000);

                    // Retraso
                    if (delay === 0) {
                        text += `\n> 🟢 A tiempo`;
                    } else if (delay > 0) {
                        text += `\n> 🔴 ${delay} minuto${delay > 1 ? 's' : ''} antes`;
                    } else if (delay < 0) {
                        text += `\n> 🔵 ${Math.abs(delay)} minuto${delay < -1 ? 's' : ''} tarde`;
                        if (delay <= -10 && delay > -15) { text += ' 😬'; }
                        if (delay <= -15 && delay > -20) { text += '... Aún hay esperanzas 🫠'; }
                        if (delay <= -20) { text += '... Quizá deba buscar una alternativa 🫥'; }
                    }
                } else {
                    // Horario planificado
                    text += `\n> ⚫ Planificada`;
                }
            } else {
                text += `\n> 🚍 *Arribando*`;
            }
        }
    }
    return text;
}

/**
 * Busca los horarios de una parada de colectivos, opcionalmente los filtra.
 * @param {string} stopNumber - Número de la parada.
 * @param {string} bus - Opcional: Indica una linea de colectivo para ser filtrada.
 * @returns {Promise<string>} Cadena de texto con los horarios ordenados por proximidad.
 */
export async function getStopArrivals(stopNumber: string, bus?: string): Promise<string> {
    if (!MENDOTRAN_BUSES_DATABASE || !MENDOTRAN_STOPS_DATABASE) {
        throw new CommandError('No se ha podido cargar la base de datos de Mendotran.');
    }

    if (!stopNumber.match(/^(M|m|L|l)+\d+$/i) && isNaN(+stopNumber)) {
        throw new CommandError(
            `"*${stopNumber}*" no es una parada. El formato ha de ser similar al siguiente:\n\n` +
            `\`M1234\` *ó* \`1234\` 🤓`
        );
    }
    
    stopNumber = stopNumber.toUpperCase();
    botLogDebug(`Buscando parada "${stopNumber}".`);
    if (!MENDOTRAN_STOPS_DATABASE[stopNumber]) {
        if (MENDOTRAN_STOPS_DATABASE["M" + stopNumber]) {
            stopNumber = "M" + stopNumber;
        } else if (MENDOTRAN_STOPS_DATABASE["L" + stopNumber]) {
            stopNumber = "L" + stopNumber;
        } else {
            throw new CommandError(`No existe la parada *${stopNumber}*.`);
        }
    }
    
    if (bus) {
        botLogDebug(`Buscando línea ${bus} en la parada "${stopNumber}".`);
        if (!MENDOTRAN_STOPS_DATABASE[stopNumber].bus_list.includes(bus)) {
            throw new CommandError(`El micro *${bus}* no pasa por la parada *${stopNumber}*.`);
        }
    }

    return await fetchStopArrivals(MENDOTRAN_STOPS_DATABASE[stopNumber].stop_id).then((arrivalsResponse) => {
        // Verificar que hayan arribos para la parada.
        if (!arrivalsResponse || arrivalsResponse.arrivals.length === 0) {
            return `🚎 Sin arribos para la parada *${stopNumber}* 🏃‍♀️`;
        }

        // Filtrar por colectivo.
        if (bus) {
            let filtroExitoso = false;
            // Debemos buscar el ID del servicio.
            for (const key in arrivalsResponse.references.services) {
                if (arrivalsResponse.references.services[key].code != bus) {
                    continue;
                }
                const serviceID = key;
                filtroExitoso = true;

                arrivalsResponse.arrivals = arrivalsResponse.arrivals.filter((busInfo) => {
                    return busInfo.service_id === Number(serviceID);
                });
            }

            // Si por algún motivo el filtro falla, tirar error.
            if (filtroExitoso === false) {
                return `🚎 Sin arribos para el micro *${bus}* en la parada *${stopNumber}* 🏃‍♀️`;
            }
        }

        // String
        const arrivalsStr = arrivalsToString(arrivalsResponse, bus ? 5 : 10);
        if (arrivalsStr.length <= 0) {
            throw new CommandError('No se pudo procesar la lista de arribos.');
        }

        let text = `🚦 *Parada ${stopNumber}${bus ? ' - Línea ' + bus : ''}* 🚦\n\n`
                    + arrivalsStr
                    + `\n\n📍 *${MENDOTRAN_STOPS_DATABASE[stopNumber].location}* 📍`;

        return text;
    }).catch((error) => {
        throw handleErrors(error);
    });
}

/**
 * Limitar por línea de transporte la cantidad de arribos de la lista.
 * @param {Arrival[]} arrivals - Lista de arribos.
 * @param {number} limit - Número máximo de colectivos por línea.
 */
function limitArrivalsPerBus(arrivals: Arrival[], limit = 2): Arrival[] {
    const count = new Map<number, number>();

    return arrivals.filter((arrival) => {
        const current = count.get(arrival.service_id) ?? 0;

        if (current >= limit) {
            return false;
        }

        count.set(arrival.service_id, current + 1);
        return true;
    });
}

/*
 *
 * Buscar los horarios de una estación de metro.
 * @param {string} stopName - Nombre de la estación.
 * @returns {Promise<string>} Cadena de texto con los horarios del metro-tranvía.
 */
export async function getMetroArrivals(stopName: string): Promise<string> {
    return await searchMetroStop(stopName)
        .then(async (stop: MetroStopInfo) => {
            const platforms = stop.platforms;
            const fetchedStops: string[] = [];
            let found: boolean = false;
            let text = `🚦 *Estación ${Array.isArray(stop.name) ? stop.name.join(' / ') : stop.name}* 🚦\n\n`;
            let i = -1; 
            for (let p of platforms) {
                i++;
                if (fetchedStops.includes(p.stop_id)) { continue; }
                const arrivalsQuery = await fetchStopArrivals(MENDOTRAN_STOPS_DATABASE[p.stop_id].stop_id);
                arrivalsQuery.arrivals = sortByArrivalTime(arrivalsQuery.arrivals);
                arrivalsQuery.arrivals = limitArrivalsPerBus(arrivalsQuery.arrivals, 2);
                
                if (arrivalsQuery.arrivals.length > 0) {
                    text += arrivalsToString(arrivalsQuery) + '\n\n';
                    found = true;
                } else {
                    text += `🚋 *Sin arribos para el andén ${p.direction}* 🏃‍♀️`;
                }

                fetchedStops.push(p.stop_id);
            }

            if (found) {
                text += `📍 *${MENDOTRAN_STOPS_DATABASE[platforms[0].stop_id].location}* 📍`
                return text;
            } else {
                return `🚋 *Sin arribos para la estación* 🏃‍♀️`;
            }
        })
        .catch((error) => {
            throw handleErrors(error);
        });
}

/**
 * Elimina tildes, espacios innecesarios y mayúsculas.
 * @param {string} text
 * @returns {string}
 */
function normalizeText(text: string): string {
    return text.normalize('NFD')
               .replace(/\p{Diacritic}/gu, '')
               .trim()
               .toLocaleLowerCase('es');
}

/**
 * Busca por nombre una estación del metro-tranvía y devuelve información de la
 * misma. Esta función itera sobre cada posible nombre o alias de la estación.
 * Por ejemplo: "Pedro Molina / UTN".
 * @param {string} stopName - Nombre de la estación.
 * @returns {Promise<MetroStopInfo>}
 */
async function searchMetroStop(stopName: string): Promise<MetroStopInfo> {
    if (!MENDOTRAN_METRO_DATABASE || !MENDOTRAN_STOPS_DATABASE) {
        throw new CommandError('No se ha podido cargar la base de datos de Mendotran.');
    }

    stopName = normalizeText(stopName)

    const station = MENDOTRAN_METRO_DATABASE.find((station) => {
        const names : string[] = Array.isArray(station.name)
            ? station.name
            : [station.name];

        return names.some((n) => {
            return normalizeText(n).includes(stopName);
        });
    });

    if (!station) {
        throw new CommandError(`No se ha encontrado la estación *"${stopName}"*.`);
    }

    return station;
}

function handleErrors(error: Error | CommandError): string | CommandError {
    if (error instanceof CommandError) {
        throw error;
    }

    console.error('\n', error, '\n');
    if (error instanceof Error) {
        if (error.name === 'TimeoutError') {
            throw new CommandError(
                'La petición tardó demasiado en responder. Esto puede deberse a una baja en la velocidad del servidor.\n\n*Por favor, vuelva a intentarlo.*\n\n🐌 🦥'
            );
        } else {
            throw new CommandError(
                `Ha ocurrido un error al procesar la petición, "*${error.name}*".\n\n*Por favor, vuelva a intentarlo.*\n\n🤖`
            );
        }
    }
    throw new CommandError('Ha ocurrido un error desconocido.\n\n*Por favor, vuelva a intentarlo.*\n\n😅');
}
