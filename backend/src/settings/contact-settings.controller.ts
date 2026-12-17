import { Body, Controller, Get, Put } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ConfigService } from '@nestjs/config';
import { AdminPolicy } from '../authorization/admin.policy.js';
import {
    updateContactSettingsSchema,
    type UpdateContactSettingsDto,
} from '../schemas/settings.schemas.js';
import type { User } from '../users/entities/user.entity.js';
import {
    ApiGetContactSettings,
    ApiUpdateContactSettings,
} from './decorators/settings-swagger.decorator.js';
import { SETTING_KEYS } from './settings.keys.js';
import { toNullable } from './settings.mapper.js';
import { SettingsService } from './settings.service.js';

interface ContactSettings {
    corporateEmail: string | null;
    volunteerEmail: string | null;
    donationEmail: string | null;
}

@Controller('api/settings/contact')
export class ContactSettingsController {
    constructor(
        private readonly settings: SettingsService,
        private readonly config: ConfigService,
    ) { }

    @Get()
    @ApiGetContactSettings()
    @Can(AdminPolicy, 'manageContactEmails')
    async getContactSettings(): Promise<ContactSettings> {
        const values = await this.settings.getMany([
            SETTING_KEYS.corporateContactEmail,
            SETTING_KEYS.volunteerContactEmail,
            SETTING_KEYS.donationContactEmail,
        ]);

        return {
            corporateEmail:
                toNullable(values[SETTING_KEYS.corporateContactEmail]) ??
                toNullable(this.config.get<string>('CONTACT_CORPORATE_EMAIL')),
            volunteerEmail:
                toNullable(values[SETTING_KEYS.volunteerContactEmail]) ??
                toNullable(this.config.get<string>('CONTACT_VOLUNTEER_EMAIL')),
            donationEmail:
                toNullable(values[SETTING_KEYS.donationContactEmail]) ??
                toNullable(this.config.get<string>('CONTACT_DONATION_EMAIL')),
        };
    }

    @Put()
    @ApiUpdateContactSettings()
    @Can(AdminPolicy, 'manageContactEmails')
    async updateContactSettings(
        @CurrentUser() user: User,
        @Body({ schema: updateContactSettingsSchema })
        input: UpdateContactSettingsDto,
    ): Promise<ContactSettings> {
        await this.settings.setMany(
            [
                {
                    key: SETTING_KEYS.corporateContactEmail,
                    value: input.corporateEmail,
                },
                {
                    key: SETTING_KEYS.volunteerContactEmail,
                    value: input.volunteerEmail,
                },
                {
                    key: SETTING_KEYS.donationContactEmail,
                    value: input.donationEmail,
                },
            ],
            { updatedBy: user.id },
        );

        return {
            corporateEmail: input.corporateEmail,
            volunteerEmail: input.volunteerEmail,
            donationEmail: input.donationEmail,
        };
    }
}
