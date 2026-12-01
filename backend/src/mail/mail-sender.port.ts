export interface MailMessage {
    to: string;
    replyTo: string;
    subject: string;
    text: string;
    html: string;
    headers?: Record<string, string>;
}

export interface MailSender {
    send(message: MailMessage): Promise<void>;
}

export const MAIL_SENDER: unique symbol = Symbol('MAIL_SENDER');