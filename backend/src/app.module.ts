import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_PIPE } from '@nestjs/core';
import { AuthenticationModule, type Duration } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { ContentPolicy } from './authorization/content.policy.js';
import { AdminPolicy } from './authorization/admin.policy.js';
import { envSchema } from './schemas/env.schemas.js';
import { CreateUsersTable1763740800000 } from './migrations/1763740800000-CreateUsersTable.js';
import { CreateTeamMembersTable1764153600000 } from './migrations/1764153600000-CreateTeamMembersTable.js';
import { DropTeamMemberActiveColumn1764240000000 } from './migrations/1764240000000-DropTeamMemberActiveColumn.js';
import { UsersModule } from './users/users.module.js';
import { TeamMembersModule } from './team/team-members.module.js';
import { CreateAuthSessionsTable1763740800001 } from './migrations/1763740800001-CreateAuthSessionsTable.js';
import { CreateFocusAreasTable1795737600000 } from './migrations/1795737600000-CreateFocusAreasTable.js';
import { CreateWorkshopsTable1795737600001 } from './migrations/1795737600001-CreateWorkshopsTable.js';
import { WorkshopsModule } from './workshops/workshops.module.js';
import { CreateSponsorsTable1795651200000 } from './migrations/1795651200000-CreateSponsorsTable.js';
import { SponsorsModule } from './sponsors/sponsors.module.js';
import { CreateNewsTables1795824000000 } from './migrations/1795824000000-CreateNewsTables.js';
import { NewsModule } from './news/news.module.js';
import { CreateBannersTable1795737600000 } from './migrations/1795737600000-CreateBannersTable.js';
import { AddPositionToTeamFocusAreasWorkshops1795910400000 } from './migrations/1795910400000-AddPositionToTeamFocusAreasWorkshops.js';
import { BannersModule } from './banners/banners.module.js';
import { ContactModule } from './contact/contact.module.js';
import { MailModule } from './mail/mail.module.js';
import { CreateAppSettingsTable1796428800000 } from './migrations/1796428800000-CreateAppSettingsTable.js';
import { ReplaceNewsCategories1796515200000 } from './migrations/1796515200000-ReplaceNewsCategories.js';
import { CreateMissionVisionTable1797465600000 } from './migrations/1797465600000-CreateMissionVisionTable.js';
import { AddNewsPublishedAtIndex1796601600000 } from './migrations/1796601600000-AddNewsPublishedAtIndex.js';
import { CreateSiteLogoTable1797552000000 } from './migrations/1797552000000-CreateSiteLogoTable.js';
import { CreateSocialLinksTable1797640000000 } from './migrations/1797640000000-CreateSocialLinksTable.js';
import { AddUniqueSocialLinkIcon1797720000000 } from './migrations/1797720000000-AddUniqueSocialLinkIcon.js';
import { DropSponsorCategory1797800000000 } from './migrations/1797800000000-DropSponsorCategory.js';
import { DropTeamMemberBioColumn1797900000000 } from './migrations/1797900000000-DropTeamMemberBioColumn.js';
import { AddNewsTtl1798000000000 } from './migrations/1798000000000-AddNewsTtl.js';
import { SettingsModule } from './settings/settings.module.js';
import { MissionVisionModule } from './mission-vision/mission-vision.module.js';
import { SiteLogoModule } from './site-logo/site-logo.module.js';
import { SocialLinksModule } from './social-links/social-links.module.js';
import { DonationsModule } from './donations/donations.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: envSchema,
    }),
    MailModule,
    ScheduleModule.forRoot(),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const isTest = config.get<string>('NODE_ENV') === 'test';

        return {
          type: 'mariadb',
          charset: 'utf8mb4',
          timezone: 'Z',
          url: config.getOrThrow<string>(
            isTest ? 'TEST_DATABASE_URL' : 'DATABASE_URL',
          ),
          autoLoadEntities: true,
          synchronize: false,
          migrations: [
            CreateUsersTable1763740800000,
            CreateTeamMembersTable1764153600000,
            DropTeamMemberActiveColumn1764240000000,
            CreateAuthSessionsTable1763740800001,
            CreateFocusAreasTable1795737600000,
            CreateWorkshopsTable1795737600001,
            CreateSponsorsTable1795651200000,
            CreateNewsTables1795824000000,
            CreateBannersTable1795737600000,
            AddPositionToTeamFocusAreasWorkshops1795910400000,
            CreateAppSettingsTable1796428800000,
            ReplaceNewsCategories1796515200000,
            CreateMissionVisionTable1797465600000,
            AddNewsPublishedAtIndex1796601600000,
            CreateSiteLogoTable1797552000000,
            CreateSocialLinksTable1797640000000,
            AddUniqueSocialLinkIcon1797720000000,
            DropSponsorCategory1797800000000,
            DropTeamMemberBioColumn1797900000000,
            AddNewsTtl1798000000000,
          ],
          migrationsRun: true,
          dropSchema: isTest,
        };
      },
    }),
    ThrottlerModule.forRoot([
      {
        name: 'ip',
        ttl: 60_000,
        limit: 10,
      },
      {
        name: 'account',
        ttl: 15 * 60_000,
        limit: 5,
        getTracker: (req: Record<string, any>) => {
          const email = (req.body as { email?: unknown } | undefined)?.email;
          return typeof email === 'string'
            ? email.trim().toLowerCase()
            : (req.ip as string | undefined) ?? 'anonymous';
        },
      },
    ]),
    UsersModule,
    TeamMembersModule,
    WorkshopsModule,
    SponsorsModule,
    NewsModule,
    BannersModule,
    ContactModule,
    SettingsModule,
    MissionVisionModule,
    SiteLogoModule,
    SocialLinksModule,
    DonationsModule,
    AuthenticationModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        session: {
          absoluteTtl: (config.get<string>('SESSION_ABSOLUTE_TTL') ??
            '7d') as Duration,
          idleTtl: (config.get<string>('SESSION_IDLE_TTL') ?? '1d') as Duration,
          cookie: {
            secure: config.get<string>('NODE_ENV') !== 'test',
          },
          trustedOrigins: config
            .getOrThrow<string>('CORS_ORIGIN')
            .split(',')
            .map((origin) => origin.trim()),
        },
      }),
    }),
    AuthorizationModule.forRoot({
      policies: [ContentPolicy, AdminPolicy],
    }),
    AuthModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
  ],
})
export class AppModule { }
