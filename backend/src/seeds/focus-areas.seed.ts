import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SettingsService } from '../settings/settings.service.js';
import {
  FOCUS_AREA_IMAGE_RULE,
  WORKSHOP_IMAGE_RULE,
} from '../storage/image-rules.js';
import { StorageService } from '../storage/storage.service.js';
import type { ImageRule, UploadedImage } from '../storage/storage.types.js';
import { FocusArea } from '../workshops/entities/focus-area.entity.js';
import { Workshop } from '../workshops/entities/workshop.entity.js';

const SEED_MARKER_KEY = 'seeds.focusAreas';
const PLACEHOLDER_IMAGE = 'focus-area-placeholder.jpg';

interface WorkshopSeed {
  title: string;
  description: string;
}

interface FocusAreaSeed {
  name: string;
  workshops: WorkshopSeed[];
}

const FOCUS_AREA_SEEDS: FocusAreaSeed[] = [
  {
    name: 'Proyectos Productivos',
    workshops: [
      {
        title: 'Gastronomía con Propósito',
        description:
          'Taller de cocina que forma en oficios gastronómicos y genera oportunidades laborales.',
      },
      {
        title: 'Costura',
        description:
          'Espacio de aprendizaje de costura y confección para el desarrollo de emprendimientos.',
      },
      {
        title: 'Peluquería Social',
        description:
          'Formación en peluquería con servicios solidarios para la comunidad.',
      },
    ],
  },
  {
    name: 'Desarrollo Humano',
    workshops: [
      {
        title: 'Equipo de orientación familiar multidisciplinario',
        description:
          'Acompañamiento y orientación a familias desde un enfoque multidisciplinario.',
      },
      {
        title: 'Colonia',
        description:
          'Actividades recreativas y de contención para niños y niñas en época de vacaciones.',
      },
      {
        title: 'Salidas recreativas',
        description:
          'Propuestas de recreación y encuentro que promueven el bienestar y la integración.',
      },
      {
        title: 'Deportes y Valores',
        description:
          'Práctica deportiva que transmite valores como el respeto, la cooperación y la solidaridad.',
      },
    ],
  },
  {
    name: 'Educación',
    workshops: [
      {
        title: 'Huerta',
        description:
          'Taller de huerta que enseña cultivo sustentable y cuidado del ambiente.',
      },
      {
        title: 'Primaria para adultos',
        description:
          'Acompañamiento educativo para que personas adultas completen sus estudios primarios.',
      },
      {
        title: 'Arte',
        description:
          'Espacio de expresión artística que estimula la creatividad y la participación.',
      },
      {
        title: 'Informática',
        description:
          'Capacitación en herramientas digitales básicas para la vida cotidiana y el trabajo.',
      },
      {
        title: 'Apoyo escolar',
        description:
          'Acompañamiento pedagógico para fortalecer el aprendizaje de niños y adolescentes.',
      },
    ],
  },
  {
    name: 'Nutrición',
    workshops: [
      {
        title: 'Comedor Comunitario',
        description:
          'Servicio de alimentación comunitaria que garantiza comidas nutritivas y acompañamiento.',
      },
    ],
  },
];

@Injectable()
export class FocusAreasSeed implements OnModuleInit {
  private readonly logger = new Logger(FocusAreasSeed.name);
  private image?: Buffer;

  constructor(
    @InjectRepository(FocusArea)
    private readonly focusAreas: Repository<FocusArea>,
    @InjectRepository(Workshop)
    private readonly workshops: Repository<Workshop>,
    private readonly storage: StorageService,
    private readonly settings: SettingsService,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    if (this.config.get<string>('NODE_ENV') === 'test') {
      return;
    }

    if (await this.settings.get(SEED_MARKER_KEY)) {
      return;
    }

    let complete = true;

    for (const areaSeed of FOCUS_AREA_SEEDS) {
      const area = await this.ensureFocusArea(areaSeed);
      if (!area) {
        complete = false;
        continue;
      }

      for (const workshopSeed of areaSeed.workshops) {
        const created = await this.ensureWorkshop(area, workshopSeed);
        if (!created) {
          complete = false;
        }
      }
    }

    if (complete) {
      await this.settings.set(SEED_MARKER_KEY, 'true');
    }
  }

  private async ensureFocusArea(
    seed: FocusAreaSeed,
  ): Promise<FocusArea | null> {
    const existing = await this.focusAreas.findOneBy({ name: seed.name });
    if (existing) {
      return existing;
    }

    const image = await this.uploadPlaceholder(
      FOCUS_AREA_IMAGE_RULE,
      seed.name,
    );
    if (!image) {
      return null;
    }

    try {
      const position = await this.nextFocusAreaPosition();
      return await this.focusAreas.save(
        this.focusAreas.create({
          name: seed.name,
          description: null,
          position,
          imageKey: image.key,
        }),
      );
    } catch (error) {
      await this.storage.delete(image.key);
      this.logFailure(`el eje "${seed.name}"`, error);
      return null;
    }
  }

  private async ensureWorkshop(
    area: FocusArea,
    seed: WorkshopSeed,
  ): Promise<boolean> {
    const existing = await this.workshops.findOne({
      where: { title: seed.title, focusArea: { id: area.id } },
    });
    if (existing) {
      return true;
    }

    const image = await this.uploadPlaceholder(
      WORKSHOP_IMAGE_RULE,
      seed.title,
    );
    if (!image) {
      return false;
    }

    try {
      const position = await this.nextWorkshopPosition(area.id);
      await this.workshops.save(
        this.workshops.create({
          title: seed.title,
          description: seed.description,
          position,
          imageKey: image.key,
          pdfKey: null,
          pdfName: null,
          focusArea: area,
        }),
      );
      return true;
    } catch (error) {
      await this.storage.delete(image.key);
      this.logFailure(`el taller "${seed.title}"`, error);
      return false;
    }
  }

  private async uploadPlaceholder(
    rule: ImageRule,
    name: string,
  ): Promise<UploadedImage | null> {
    try {
      const buffer = this.readImage();
      const file = {
        buffer,
        originalname: PLACEHOLDER_IMAGE,
        mimetype: 'image/jpeg',
        size: buffer.length,
      } as Express.Multer.File;

      return await this.storage.uploadImage(file, rule);
    } catch (error) {
      this.logFailure(`la imagen de "${name}"`, error);
      return null;
    }
  }

  private readImage(): Buffer {
    this.image ??= readFileSync(
      join(import.meta.dirname, 'assets', PLACEHOLDER_IMAGE),
    );
    return this.image;
  }

  private async nextFocusAreaPosition(): Promise<number> {
    const last = await this.focusAreas.find({
      order: { position: 'DESC' },
      take: 1,
    });
    return (last[0]?.position ?? 0) + 1;
  }

  private async nextWorkshopPosition(focusAreaId: string): Promise<number> {
    const last = await this.workshops.find({
      where: { focusArea: { id: focusAreaId } },
      order: { position: 'DESC' },
      take: 1,
    });
    return (last[0]?.position ?? 0) + 1;
  }

  private logFailure(subject: string, error: unknown): void {
    this.logger.error(
      `No se pudo sembrar ${subject}`,
      error instanceof Error ? error.stack : String(error),
    );
  }
}
