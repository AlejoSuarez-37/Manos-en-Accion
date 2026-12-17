import type { ConfigService } from '@nestjs/config';
import type { Repository } from 'typeorm';
import {
    MissionVision,
    MISSION_VISION_ID,
} from '../mission-vision/entities/mission-vision.entity.js';
import type { SettingsService } from '../settings/settings.service.js';
import {
    DEFAULT_MISSION,
    DEFAULT_VISION,
    DEFAULT_WHO_WE_ARE,
    MissionVisionSeed,
} from './mission-vision.seed.js';

describe('MissionVisionSeed', () => {
    let row: MissionVision | null;
    let marker: string | null;
    let nodeEnv: string;
    let missionVision: {
        findOneBy: ReturnType<typeof vi.fn>;
        create: ReturnType<typeof vi.fn>;
        save: ReturnType<typeof vi.fn>;
    };
    let settings: {
        get: ReturnType<typeof vi.fn>;
        set: ReturnType<typeof vi.fn>;
    };
    let config: { get: ReturnType<typeof vi.fn> };
    let seed: MissionVisionSeed;

    beforeEach(() => {
        row = null;
        marker = null;
        nodeEnv = 'production';

        missionVision = {
            findOneBy: vi.fn(async () => row),
            create: vi.fn((input: Partial<MissionVision>) => input),
            save: vi.fn(async (input: MissionVision) => {
                row = Object.assign(input, { updatedAt: new Date() });
                return row;
            }),
        };
        settings = {
            get: vi.fn(async () => marker),
            set: vi.fn(async (_key: string, value: string) => {
                marker = value;
            }),
        };
        config = {
            get: vi.fn((name: string) =>
                name === 'NODE_ENV' ? nodeEnv : undefined,
            ),
        };

        seed = new MissionVisionSeed(
            missionVision as unknown as Repository<MissionVision>,
            settings as unknown as SettingsService,
            config as unknown as ConfigService,
        );
    });

    it('siembra quiénes somos, misión y visión cuando la tabla está vacía', async () => {
        await seed.onModuleInit();

        expect(missionVision.save).toHaveBeenCalledWith(
            expect.objectContaining({
                id: MISSION_VISION_ID,
                whoWeAre: DEFAULT_WHO_WE_ARE,
                mission: DEFAULT_MISSION,
                vision: DEFAULT_VISION,
                updatedBy: null,
            }),
        );
        expect(marker).toBe('true');
    });

    it('no duplica si el registro ya existe y marca la siembra', async () => {
        row = {
            id: MISSION_VISION_ID,
            whoWeAre: 'Existente',
            mission: 'Misión existente',
            vision: 'Visión existente',
            updatedBy: null,
            createdAt: new Date(),
            updatedAt: new Date(),
        } as MissionVision;

        await seed.onModuleInit();

        expect(missionVision.save).not.toHaveBeenCalled();
        expect(marker).toBe('true');
    });

    it('no vuelve a sembrar si el marcador ya existe aunque se haya eliminado el registro', async () => {
        marker = 'true';

        await seed.onModuleInit();

        expect(missionVision.findOneBy).not.toHaveBeenCalled();
        expect(missionVision.save).not.toHaveBeenCalled();
        expect(settings.set).not.toHaveBeenCalled();
    });

    it('no siembra en el entorno de pruebas', async () => {
        nodeEnv = 'test';

        await seed.onModuleInit();

        expect(missionVision.findOneBy).not.toHaveBeenCalled();
        expect(missionVision.save).not.toHaveBeenCalled();
        expect(settings.set).not.toHaveBeenCalled();
    });

    it('no marca la siembra como completa si falla el guardado', async () => {
        missionVision.save.mockRejectedValueOnce(new Error('DB caída'));

        await seed.onModuleInit();

        expect(missionVision.save).toHaveBeenCalledTimes(1);
        expect(marker).toBeNull();
    });
});
