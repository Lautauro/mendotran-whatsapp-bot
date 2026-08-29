import { LocalAuth, Client, MessageTypes, Message } from 'whatsapp-web.js';
import * as qrcode from 'qrcode-terminal';
import { botLog, botLogError, botLogOk, botLogDebug } from '../../utils/botLog.js';
import { whatsappSettings, commandsSettings, packageInfo } from "../../index.js";
import { printMessage } from './printMessage.js';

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
    console.log("Escanee el QR para iniciar sesión en WhatsApp Web\n");
});

wwebClient.on('authenticated', () => {
    botLogDebug('Autenticado.');
});

wwebClient.on('auth_failure', (msg) => {
    botLogError('Fallo de autenticación.', msg);
});

wwebClient.on('disconnected', (reason) => {
    botLogError('Se ha cerrado la sesión del cliente. Motivo:', reason);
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
    if (clientStarted === false) {
        clientStarted = true;
    } else { return; }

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

    // Show edited messages in the terminal
    if (whatsappSettings.showMessagesInTheTerminal) {
        wwebClient.on('message_edit', async (message: Message) => {
            // Ignore previous messages
            if (message.timestamp * 1000 < startTime) { return; }
            const from: string = message.fromMe ? message.to : message.from;
            printMessage(message, from, true);
        });
    }

    wwebClient.on('message_create', async (message: Message) => {
        // Ignore status messages and previous messages
        if (message.isStatus || (message.timestamp * 1000 < startTime)) { return; }

        // Setting: Ignore "media" messages
        if (whatsappSettings.ignoreNonTextMessages === true && message.type !== MessageTypes.TEXT) { return; }

        if (message.type === MessageTypes.E2E_NOTIFICATION || message.type === MessageTypes.NOTIFICATION_TEMPLATE ||
            message.type === MessageTypes.NOTIFICATION || message.type === MessageTypes.GROUP_NOTIFICATION ||
            message.type === MessageTypes.UNKNOWN) { return; }

        const from: string = message.fromMe ? message.to : message.from;

        // Setting: Show messages in the terminal
        if (whatsappSettings.showMessagesInTheTerminal) { printMessage(message, from); }

        /* Commands */
        
        if (commandExecution === undefined) { return; }
        
        // Setting: Ignore commands not coming from admin
        if (commandsSettings.adminOnly && !message.fromMe) { return; }

        if (message.body.indexOf(commandsSettings.commandPrefix) === 0 && typeof message.body === 'string' && message.type === MessageTypes.TEXT) {
            commandExecution(message);
        }
    });
});

export function startWhatsAppWebClient(): void { wwebClient.initialize(); }
