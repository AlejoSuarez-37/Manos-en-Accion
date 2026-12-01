import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import {
    corporateContactSchema,
    volunteerApplicationSchema,
    type CorporateContactDto,
    type VolunteerApplicationDto,
} from '../schemas/contact.schemas.js';
import {
    ApiSendCorporateContact,
    ApiSendVolunteerApplication,
} from './decorators/contact-swagger.decorator.js';
import { ContactService } from './contact.service.js';

@Controller('api/contact')
export class ContactController {
    constructor(private readonly contactService: ContactService) { }

    @Post('corporate')
    @HttpCode(200)
    @Public()
    @ApiSendCorporateContact()
    sendCorporate(
        @Body({ schema: corporateContactSchema }) input: CorporateContactDto,
    ) {
        return this.contactService.sendCorporate(input);
    }

    @Post('volunteer')
    @HttpCode(200)
    @Public()
    @ApiSendVolunteerApplication()
    sendVolunteer(
        @Body({ schema: volunteerApplicationSchema }) input: VolunteerApplicationDto,
    ) {
        return this.contactService.sendVolunteer(input);
    }
}