import type { ConfigService } from '@nestjs/config';
import type { Repository } from 'typeorm';
import type { SettingsService } from '../settings/settings.service.js';
import type { StorageService } from '../storage/storage.service.js';
import { FocusArea } from '../workshops/entities/focus-area.entity.js';
import { Workshop } from '../workshops/entities/workshop.entity.js';
import { FocusAreasSeed } from './focus-areas.seed.js';

const TOTAL_AREAS = 4;
const TOTAL_WORKSHOPS = 13;

describe('FocusAreasSeed', () => {
  let areas: FocusArea[];
  let workshops: Workshop[];
  let areaCounter: number;
  let workshopCounter: number;
  let uploads: number;
  let marker: string | null;
  let nodeEnv: string;
  let focusAreas: {
    findOneBy: ReturnType<typeof vi.fn>;
    find: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
  };
  let workshopRepository: {
    findOne: ReturnType<typeof vi.fn>;
    find: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
  };
  let storage: {
    uploadImage: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  let settings: {
    get: ReturnType<typeof vi.fn>;
    set: ReturnType<typeof vi.fn>;
  };
  let config: { get: ReturnType<typeof vi.fn> };
  let seed: FocusAreasSeed;

  const byPosition = (
    left: { position: number },
    right: { position: number },
    direction: 'ASC' | 'DESC' = 'ASC',
  ) =>
    direction === 'DESC'
      ? right.position - left.position
      : left.position - right.position;

  beforeEach(() => {
    areas = [];
    workshops = [];
    areaCounter = 0;
    workshopCounter = 0;
    uploads = 0;
    marker = null;
    nodeEnv = 'development';

    focusAreas = {
      findOneBy: vi.fn(
        async ({ name }: { name: string }) =>
          areas.find((area) => area.name === name) ?? null,
      ),
      find: vi.fn(
        async (options?: {
          order?: { position?: 'ASC' | 'DESC' };
          take?: number;
        }) => {
          const sorted = [...areas].sort((left, right) =>
            byPosition(left, right, options?.order?.position),
          );
          return options?.take ? sorted.slice(0, options.take) : sorted;
        },
      ),
      create: vi.fn((input: Partial<FocusArea>) => input as FocusArea),
      save: vi.fn(async (input: FocusArea) => {
        if (!input.id) {
          input.id = `area-${++areaCounter}`;
          areas.push(input);
        }
        return input;
      }),
    };

    workshopRepository = {
      findOne: vi.fn(
        async ({
          where,
        }: {
          where: { title: string; focusArea: { id: string } };
        }) =>
          workshops.find(
            (workshop) =>
              workshop.title === where.title &&
              workshop.focusArea.id === where.focusArea.id,
          ) ?? null,
      ),
      find: vi.fn(
        async (options?: {
          where?: { focusArea?: { id: string } };
          order?: { position?: 'ASC' | 'DESC' };
          take?: number;
        }) => {
          const areaId = options?.where?.focusArea?.id;
          const sorted = workshops
            .filter((workshop) => !areaId || workshop.focusArea.id === areaId)
            .sort((left, right) =>
              byPosition(left, right, options?.order?.position),
            );
          return options?.take ? sorted.slice(0, options.take) : sorted;
        },
      ),
      create: vi.fn((input: Partial<Workshop>) => input as Workshop),
      save: vi.fn(async (input: Workshop) => {
        if (!input.id) {
          input.id = `workshop-${++workshopCounter}`;
          workshops.push(input);
        }
        return input;
      }),
    };

    storage = {
      uploadImage: vi.fn(async () => ({
        key: `seed/image-${++uploads}`,
        url: `https://cdn.test/seed/image-${uploads}`,
      })),
      delete: vi.fn(async () => undefined),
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

    seed = new FocusAreasSeed(
      focusAreas as unknown as Repository<FocusArea>,
      workshopRepository as unknown as Repository<Workshop>,
      storage as unknown as StorageService,
      settings as unknown as SettingsService,
      config as unknown as ConfigService,
    );
  });

  it('siembra los cuatro ejes y sus talleres cuando la base está vacía', async () => {
    await seed.onModuleInit();

    expect(areas.map((area) => area.name)).toEqual([
      'Proyectos Productivos',
      'Desarrollo Humano',
      'Educación',
      'Nutrición',
    ]);
    expect(areas.map((area) => area.position)).toEqual([1, 2, 3, 4]);
    expect(workshops).toHaveLength(TOTAL_WORKSHOPS);
    expect(storage.uploadImage).toHaveBeenCalledTimes(
      TOTAL_AREAS + TOTAL_WORKSHOPS,
    );
    expect(marker).toBe('true');
  });

  it('no duplica los registros existentes y completa los faltantes', async () => {
    const existingArea = {
      id: 'area-existente',
      position: 1,
      name: 'Proyectos Productivos',
      description: null,
      imageKey: 'focus-areas/existente.jpg',
      createdAt: new Date(),
      updatedAt: new Date(),
    } as FocusArea;
    const existingWorkshop = {
      id: 'workshop-existente',
      position: 1,
      title: 'Gastronomía con Propósito',
      description: 'Descripción previa',
      imageKey: 'workshops/existente.jpg',
      pdfKey: null,
      pdfName: null,
      focusArea: existingArea,
      createdAt: new Date(),
      updatedAt: new Date(),
    } as Workshop;
    areas.push(existingArea);
    workshops.push(existingWorkshop);

    await seed.onModuleInit();

    expect(areas).toHaveLength(TOTAL_AREAS);
    expect(workshops).toHaveLength(TOTAL_WORKSHOPS);
    expect(
      workshops.filter(
        (workshop) =>
          workshop.title === 'Gastronomía con Propósito' &&
          workshop.focusArea.id === existingArea.id,
      ),
    ).toHaveLength(1);
    expect(storage.uploadImage).toHaveBeenCalledTimes(
      TOTAL_AREAS + TOTAL_WORKSHOPS - 2,
    );
    expect(marker).toBe('true');
  });

  it('no vuelve a sembrar si el marcador ya existe, aunque se hayan eliminado registros', async () => {
    marker = 'true';

    await seed.onModuleInit();

    expect(areas).toHaveLength(0);
    expect(workshops).toHaveLength(0);
    expect(storage.uploadImage).not.toHaveBeenCalled();
    expect(settings.set).not.toHaveBeenCalled();
  });

  it('no siembra en el entorno de pruebas', async () => {
    nodeEnv = 'test';

    await seed.onModuleInit();

    expect(areas).toHaveLength(0);
    expect(workshops).toHaveLength(0);
    expect(storage.uploadImage).not.toHaveBeenCalled();
  });

  it('no marca la siembra como completa si falla una imagen', async () => {
    storage.uploadImage.mockRejectedValue(new Error('cloudinary caído'));

    await seed.onModuleInit();

    expect(areas).toHaveLength(0);
    expect(marker).toBeNull();
  });
});
