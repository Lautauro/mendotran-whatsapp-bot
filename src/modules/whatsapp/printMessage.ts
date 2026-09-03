import { MessageTypes, Message } from 'whatsapp-web.js';
import { botLogNeutral } from '../../utils/botLog';

export async function printMessage(message: Message): Promise<void> {
    let terminalText: string = '';

    // Media: Audio, voice message, video, image, etc
    let messageMedia: string = '';

    // @ts-ignore
    if (message.isGif) { message.type = 'gif'; }
    if (message.hasMedia === true || message.type !== MessageTypes.TEXT) {
        switch (message.type) {
            case MessageTypes.AUDIO:
                messageMedia = '🔊 Audio 🔊';
                break;
            case MessageTypes.VOICE:
                messageMedia = '🔊 Mensaje de Voz 🔊';
                break;
            case MessageTypes.STICKER:
                messageMedia = '💟 Sticker 💟 ';
                break;
            case MessageTypes.VIDEO:
                messageMedia = '📹 Video 📹';
                break;
            case MessageTypes.IMAGE:
                messageMedia = '📷 Imagen 📷';
                break;
            case MessageTypes.DOCUMENT:
                messageMedia = '📄 Documento 📄';
                break;
            case MessageTypes.LOCATION:
                // Prevent raw location data from being printed out
                message.body = '';
                // @ts-ignore
                if (message.location.description.length) {
                    // @ts-ignore
                    messageMedia = `📍 Ubicación: ${(message.location.description).split('\n').join('. ')} 📍\n`;
                } else {
                    messageMedia = '📍 Ubicación 📍';
                }
                break;
            // @ts-ignore
            case 'gif':
                messageMedia = '🎞️ GIF 🎞️';
                break;
            case MessageTypes.CONTACT_CARD:
                message.body = '';
                messageMedia = '📒 Contacto 📒';
                break;
            case MessageTypes.POLL_CREATION:
                messageMedia = '📊 Encuesta 📊';
                message.body = `\n"${message.body}":`;
                for (let i = 0; i < message.pollOptions.length; i++) {
                    // @ts-ignore
                    message.body += `\n  ${i + 1}) - ${message.pollOptions[i].name}`;
                }
                break;
            default:
                messageMedia = `${message.type}`;
                break;
        }
        if (message.body.length > 0) { messageMedia += ': '; }
    }

    // User name
    terminalText += `${message.phoneNumber} <${message.userName}>: `;
    // Media
    if (messageMedia) { terminalText += messageMedia; }

    botLogNeutral(`${terminalText}${message.body.replaceAll('\n', '\\n')}`);
}
