import { ConflictException, NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import { MissionVisionService } from './mission-vision.service.js';
import {
    MissionVision,
    MISSION_VISION_ID,
} from './entities/mission-vision.entity.js';

const USER_ID = '11111111-1111-1111-1111-111111111111';

const baseEntity = (
    overrides: Partial<MissionVision> = {},
): MissionVision =>
    ({
        id: MISSION_VISION_ID,
        whoWeAre: 'Quiénes somos',
        mission: 'Misión',
        vision: 'Visión',
        updatedBy: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        ...overrides,
    }) as MissionVision;

describe('MissionVisionService', () => {
    let row: MissionVision | null;
    let repository: {
        findOneBy: ReturnType<typeof vi.fn>;
        create: ReturnType<typeof vi.fn>;
        save: ReturnType<typeof vi.fn>;
        delete: ReturnType<typeof vi.fn>;
    };
    let service: MissionVisionService;

    beforeEach(() => {
        row = null;
        repository = {
            findOneBy: vi.fn(async () => row),
            create: vi.fn((input: Partial<MissionVision>) =>
                baseEntity(input),
            ),
            save: vi.fn(async (input: MissionVision) => {
                input.updatedAt = new Date();
                row = input;
                return row;
            }),
            delete: vi.fn(async () => ({
                affected: row ? 1 : 0,
            })),
        };
        service = new MissionVisionService(
            repository as unknown as Repository<MissionVision>,
        );
    });

    it('devuelve campos en null cuando todavía no hay información', async () => {
        await expect(service.get()).resolves.toEqual({
            whoWeAre: null,
            mission: null,
            vision: null,
            updatedAt: null,
        });
        expect(repository.findOneBy).toHaveBeenCalledWith({
            id: MISSION_VISION_ID,
        });
    });

    it('devuelve la información institucional mapeada', async () => {
        row = baseEntity();

        const result = await service.get();

        expect(result).toMatchObject({
            whoWeAre: 'Quiénes somos',
            mission: 'Misión',
            vision: 'Visión',
        });
        expect(result.updatedAt).toEqual(expect.any(String));
        expect(result).not.toHaveProperty('id');
        expect(result).not.toHaveProperty('updatedBy');
    });

    it('crea el registro único con id 1 y registra quién lo cargó', async () => {
        const result = await service.create(
            {
                whoWeAre: 'Quiénes somos',
                mission: 'Misión',
                vision: 'Visión',
            },
            USER_ID,
        );

        expect(repository.save).toHaveBeenCalledWith(
            expect.objectContaining({
                id: MISSION_VISION_ID,
                whoWeAre: 'Quiénes somos',
                mission: 'Misión',
                vision: 'Visión',
                updatedBy: USER_ID,
            }),
        );
        expect(result).toMatchObject({
            whoWeAre: 'Quiénes somos',
            mission: 'Misión',
            vision: 'Visión',
        });
    });

    it('rechaza con 409 si la información ya fue cargada', async () => {
        row = baseEntity();

        await expect(
            service.create(
                { whoWeAre: 'a', mission: 'b', vision: 'c' },
                USER_ID,
            ),
        ).rejects.toBeInstanceOf(ConflictException);
        expect(repository.save).not.toHaveBeenCalled();
    });

    it('actualiza solo los campos enviados y conserva el resto', async () => {
        row = baseEntity();

        const result = await service.update(
            { mission: 'Nueva misión' },
            USER_ID,
        );

        expect(repository.save).toHaveBeenCalledWith(
            expect.objectContaining({
                whoWeAre: 'Quiénes somos',
                mission: 'Nueva misión',
                vision: 'Visión',
                updatedBy: USER_ID,
            }),
        );
        expect(result.mission).toBe('Nueva misión');
        expect(result.whoWeAre).toBe('Quiénes somos');
        expect(result.vision).toBe('Visión');
    });

    it('rechaza con 404 actualizar si no existe el registro', async () => {
        await expect(
            service.update({ mission: 'Misión' }, USER_ID),
        ).rejects.toBeInstanceOf(NotFoundException);
        expect(repository.save).not.toHaveBeenCalled();
    });

    it('elimina el registro único', async () => {
        row = baseEntity();

        await service.remove();

        expect(repository.delete).toHaveBeenCalledWith({
            id: MISSION_VISION_ID,
        });
    });

    it('rechaza con 404 eliminar si no existe el registro', async () => {
        await expect(service.remove()).rejects.toBeInstanceOf(
            NotFoundException,
        );
    });
});
