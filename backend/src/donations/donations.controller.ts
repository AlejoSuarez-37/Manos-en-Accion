import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import {
    createMercadoPagoPreferenceSchema,
    type CreateMercadoPagoPreferenceDto,
} from '../schemas/donations.schemas.js';
import { ApiCreateMercadoPagoPreference } from './decorators/donations-swagger.decorator.js';
import { DonationsService } from './donations.service.js';

@Controller('api/donations')
export class DonationsController {
    constructor(private readonly donations: DonationsService) { }

    @Post('mercadopago/preference')
    @HttpCode(200)
    @Public()
    @ApiCreateMercadoPagoPreference()
    createMercadoPagoPreference(
        @Body({ schema: createMercadoPagoPreferenceSchema })
        input: CreateMercadoPagoPreferenceDto,
    ) {
        return this.donations.createMercadoPagoPreference(input);
    }
}
