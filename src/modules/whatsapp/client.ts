import * as qrcode from 'qrcode-terminal';
import { LocalAuth, Client, MessageTypes, Message } from 'whatsapp-web.js';
import { botLog, botLogError, botLogOk, botLogDebug } from '../../utils/botLog.js';
import { printMessage } from './printMessage.js';
import { whatsappSettings, commandsSettings, packageInfo } from "../../index.js";

const CHROMIUM_PATH =  process.env.CHROMIUM_PATH ?? (() => {
// Las plataformas darwin (macOS) y win32 (Windows) no han sido probadas. Es
// posible que no funcionen o su funcionamiento sea inestable.
        switch (process.platform) {
            case 'openbsd':
            return '/usr/local/chrome/chrome';
            case 'darwin':
            return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
            case 'win32':
            return 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
            default:
            return '/usr/bin/chromium';
        }
    })();

export const wwebClient = new Client({
    authStrategy: new LocalAuth({
        dataPath: `${whatsappSettings.wwebjsCache}/.wwebjs_auth`,
    }),
    puppeteer: {
        executablePath: CHROMIUM_PATH,
        headless: true,
        timeout: 120000,
        args: [
            '--disable-accelerated-2d-canvas',
            '--disable-background-networking',
            '--disable-background-timer-throttling',
            '--disable-component-extensions-with-background-pages',
            '--disable-crash-reporter',
            '--disable-default-apps',
            '--disable-dev-shm-usage',
            '--disable-dinosaur-easter-egg',
            '--disable-extensions',
            '--disable-gpu',
            '--disable-infobars',
            '--disable-login-animations',
            '--disable-notifications',
            '--disable-pepper-3d',
            '--disable-plugins',
            '--disable-renderer-backgrounding',
            '--disable-rtc-smoothness-algorithm',
            '--disable-setuid-sandbox',
            '--disable-smooth-scrolling',
            '--disable-software-rasterizer',
            '--disable-sync',
            '--disable-translate',
            '--hide-scrollbars',
            '--js-flags=--max-old-space-size=256',
            '--mute-audio',
            '--no-experiments',
            '--no-first-run',
            '--no-sandbox',
            '--no-zygote',
        ],
    },
    webVersionCache: {
        type: 'local',
        path: `${whatsappSettings.wwebjsCache}/.wwebjs_cache`,
    },
});

const wwebPackage = require('whatsapp-web.js/package.json');
const wwebVersion = wwebPackage.version;

let clientStarted: boolean = false;
let firstBoot: boolean = true;

wwebClient.on('qr', (qr: string) => {
    console.log("███████████████████████████████████████████████████████████\n");
    qrcode.generate(qr, { small: true });
    console.log("Escanee el QR para iniciar sesi�n en WhatsApp Web\n");
});

wwebClient.on('authenticated', () => {
    botLogDebug('Autenticado.');
});

wwebClient.on('auth_failure', (msg) => {
    botLogError('Fallo de autenticaci�n.', msg);
});

wwebClient.on('disconnected', (reason) => {
    botLogError('Se ha cerrado la sesi�n del cliente. Motivo:', reason);
});

wwebClient.on('loading_screen', (percent: number) => {
    if (firstBoot) {
        console.log(
            `                 █  ${packageInfo.name.toUpperCase()}  █\n\n` +
            '                          ##########\n' +
            '                      #################\n' +
            '                    #####            #####\n' +
            '                  ####                  ####\n' +
            '                 ###                      ###\n' +
            '                ###     ####               ###\n' +
            '               ###     #####                ###\n' +
            '               ###     #####                ###\n' +
            '               ###      ###                 ###\n' +
            '               ###       ####               ###\n' +
            '               ###         ####   ####      ###\n' +
            '                ###         ##########     ###\n' +
            '                 ###            #####     ###\n' +
            '                 ###                    ####\n' +
            '                ###                  #####\n' +
            '                #######################\n' +
            '               ########   ##########\n\n' +
            `                        Version: ${packageInfo.version}\n`+
            `                  whatsapp-web.js: ${wwebVersion}\n`+
            '                          CARGANDO'
        );
        firstBoot = false;
    }
    botLogDebug(`Cargando ${percent}%`);
});

wwebClient.on('ready', () => {
    if (clientStarted === true) return;
    clientStarted = true;

    botLog('El cliente ha iniciado.');

    const startTime = Date.now();
    const commandPath: string = '../commands';
    let commandExecution = require(`${commandPath}/commands.js`).commandExecution;
    require(`${commandPath}/commandsList.js`);
    botLogOk("Comandos cargados.")

    if (!whatsappSettings.showMessagesInTheTerminal) { botLog('Mensajes ocultos.'); }

    // Hot-Swap
    if (commandsSettings.hotSwappingEnabled) {
        setInterval(() => {
            try {
                delete require.cache[require.resolve(`${commandPath}/commands.js`)];
                delete require.cache[require.resolve(`${commandPath}/commandsList.js`)];
                delete require.cache[require.resolve(`${commandPath}/sendResponses.js`)];
                delete require.cache[require.resolve(`./messageSending.js`)];
                delete require.cache[require.resolve(`../mendotran/mendotran.js`)];

                commandExecution = require(`${commandPath}/commands.js`).commandExecution;
                require(`${commandPath}/commandsList.js`);
            } catch (error) {
                console.error('Error al limpier la memoria caché:', error);
            }
        }, commandsSettings.hotSwappingTimer);
    }

    wwebClient.on('message_create', async (message: Message) => {
        // Ignore status messages and previous messages
        if (message.isStatus || (message.timestamp * 1000 < startTime)) return;

        // Ignorar mensajes que no sean texto puro
        if (message.type !== MessageTypes.TEXT) return;

        const from: string = message.fromMe ? message.to : message.from;
        // Definir el nombre que se mostrar� en pantalla
        const userName: string = (() => {
            if (message.fromMe === true) {
                return whatsappSettings.botName;
            } else {
                // @ts-ignore
                return message.rawData.notifyName ?? 'INDEFINIDO';
            }
            return 'DESCONOCIDO';
        })();
        message.userName = userName;
        message.phoneNumber = from;

        // Setting: Show messages in the terminal
        if (whatsappSettings.showMessagesInTheTerminal) printMessage(message);

        /* Commands */
        
        if (commandExecution === undefined) return;
        
        // Setting: Ignore commands not coming from admin
        if (commandsSettings.adminOnly && !message.fromMe) return;

        if (message.body.indexOf(commandsSettings.commandPrefix) === 0
            && typeof message.body === 'string'
            && message.type === MessageTypes.TEXT) {
            commandExecution(message);
        }
    });
});

export function startWhatsAppWebClient(): void { wwebClient.initialize(); }
