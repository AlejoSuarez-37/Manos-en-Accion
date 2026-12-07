import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { FileTransport, MailerModule } from '@nestjs-modules/mailer';
import { MAIL_SENDER } from './mail-sender.port.js';
import { NestjsMailerAdapter } from './nestjs-mailer.adapter.js';

@Module({
    imports: [
        ConfigModule,
        MailerModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
                transport:
                    config.getOrThrow<string>('MAIL_TRANSPORT') === 'smtp'
                        ? config.getOrThrow<string>('SMTP_URL')
                        : new FileTransport({ directory: 'var/mail' }),
                defaults: {
                    from: config.getOrThrow<string>('MAIL_FROM'),
                },
                sendTimeout: 15_000,
                retry: {
                    attempts: 3,
                    backoff: { delay: 1_000, factor: 2, maxDelay: 10_000 },
                },
            }),
        }),
    ],
    providers: [
        {
            provide: MAIL_SENDER,
            useClass: NestjsMailerAdapter,
        },
    ],
    exports: [MAIL_SENDER],
})
export class MailModule { }