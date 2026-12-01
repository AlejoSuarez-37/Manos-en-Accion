import { Injectable } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';
import type { MailMessage, MailSender } from './mail-sender.port.js';

@Injectable()
export class NestjsMailerAdapter implements MailSender {
    constructor(private readonly mailerService: MailerService) { }

    async send(message: MailMessage): Promise<void> {
        await this.mailerService.sendMail(message);
    }
}