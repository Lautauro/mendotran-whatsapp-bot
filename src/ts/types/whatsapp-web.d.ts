import { Message } from 'whatsapp-web.js';

declare module 'whatsapp-web.js' {
    interface Message {
        userName?:    string;
        phoneNumber?: string;
    }
}
