import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { QueryFailedError, type Repository } from 'typeorm';
import { SocialLink } from './entities/social-link.entity.js';
import { SocialLinksService } from './social-links.service.js';

const link = (overrides: Partial<SocialLink> = {}): SocialLink =>
  ({
    id: '11111111-1111-1111-1111-111111111111',
    position: 1,
    name: 'YouTube',
    url: 'https://www.youtube.com/user/MANOSENACCIONARG',
    icon: 'youtube',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }) as SocialLink;

describe('SocialLinksService', () => {
  let socialLinks: {
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    find: ReturnType<typeof vi.fn>;
    findOneBy: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    createQueryBuilder: ReturnType<typeof vi.fn>;
  };
  let updateBuilder: {
    update: ReturnType<typeof vi.fn>;
    set: ReturnType<typeof vi.fn>;
    where: ReturnType<typeof vi.fn>;
    execute: ReturnType<typeof vi.fn>;
  };
  let service: SocialLinksService;

  beforeEach(() => {
    updateBuilder = {
      update: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      execute: vi.fn().mockResolvedValue({ affected: 1, raw: [] }),
    };
    socialLinks = {
      create: vi.fn((input) => input),
      save: vi.fn(async (input) => ({
        id: '11111111-1111-1111-1111-111111111111',
        ...input,
      })),
      find: vi.fn().mockResolvedValue([]),
      findOneBy: vi.fn().mockResolvedValue(null),
      delete: vi.fn().mockResolvedValue({ affected: 1 }),
      createQueryBuilder: vi.fn(() => updateBuilder),
    };
    service = new SocialLinksService(
      socialLinks as unknown as Repository<SocialLink>,
    );
  });

  it('lista las redes ordenadas y sin exponer campos internos', async () => {
    socialLinks.find.mockResolvedValue([link()]);

    const resultado = await service.findAll();

    expect(socialLinks.find).toHaveBeenCalledWith({
      order: { position: 'ASC', createdAt: 'ASC' },
    });
    expect(resultado).toEqual([
      {
        id: '11111111-1111-1111-1111-111111111111',
        position: 1,
        name: 'YouTube',
        url: 'https://www.youtube.com/user/MANOSENACCIONARG',
        icon: 'youtube',
      },
    ]);
    expect(resultado[0]).not.toHaveProperty('createdAt');
    expect(resultado[0]).not.toHaveProperty('updatedAt');
  });

  it('asigna la última posición más uno al crear una red', async () => {
    socialLinks.find.mockResolvedValue([link({ position: 3 })]);

    const resultado = await service.create({
      name: 'Instagram',
      url: 'https://www.instagram.com/manosenaccion/',
      icon: 'instagram',
    });

    expect(socialLinks.find).toHaveBeenCalledWith({
      order: { position: 'DESC' },
      take: 1,
    });
    expect(socialLinks.create).toHaveBeenCalledWith({
      position: 4,
      name: 'Instagram',
      url: 'https://www.instagram.com/manosenaccion/',
      icon: 'instagram',
    });
    expect(resultado.position).toBe(4);
  });

  it('empieza en la posición 1 y usa el ícono other por defecto', async () => {
    await service.create({
      name: 'Otra red',
      url: 'https://example.org',
      icon: 'other',
    });

    expect(socialLinks.findOneBy).not.toHaveBeenCalled();
    expect(socialLinks.create).toHaveBeenCalledWith({
      position: 1,
      name: 'Otra red',
      url: 'https://example.org',
      icon: 'other',
    });
  });

  it('rechaza crear una red con un ícono ya utilizado', async () => {
    socialLinks.findOneBy.mockResolvedValue(
      link({
        id: '22222222-2222-2222-2222-222222222222',
        name: 'Instagram',
        icon: 'instagram',
      }),
    );

    await expect(
      service.create({
        name: 'Otra Instagram',
        url: 'https://www.instagram.com/otra/',
        icon: 'instagram',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(socialLinks.create).not.toHaveBeenCalled();
    expect(socialLinks.save).not.toHaveBeenCalled();
  });

  it('permite crear varias redes con el ícono other', async () => {
    await service.create({
      name: 'Blog',
      url: 'https://example.org/blog',
      icon: 'other',
    });
    await service.create({
      name: 'Newsletter',
      url: 'https://example.org/newsletter',
      icon: 'other',
    });

    expect(socialLinks.findOneBy).not.toHaveBeenCalled();
    expect(socialLinks.save).toHaveBeenCalledTimes(2);
  });

  it('convierte una violación de unicidad en conflicto', async () => {
    socialLinks.save.mockRejectedValue(
      new QueryFailedError(
        'INSERT',
        [],
        Object.assign(new Error('unique violation'), { code: 'ER_DUP_ENTRY' }),
      ),
    );

    await expect(
      service.create({
        name: 'YouTube',
        url: 'https://www.youtube.com/user/MANOSENACCIONARG',
        icon: 'youtube',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('actualiza solo los campos enviados y conserva el resto', async () => {
    socialLinks.findOneBy.mockResolvedValue(link());

    const resultado = await service.update(
      '11111111-1111-1111-1111-111111111111',
      { name: 'Canal oficial', icon: 'web' },
    );

    expect(socialLinks.save).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Canal oficial',
        url: 'https://www.youtube.com/user/MANOSENACCIONARG',
        icon: 'web',
        position: 1,
      }),
    );
    expect(resultado.name).toBe('Canal oficial');
    expect(resultado.url).toBe(
      'https://www.youtube.com/user/MANOSENACCIONARG',
    );
  });

  it('actualiza la posición para reordenar', async () => {
    socialLinks.findOneBy.mockResolvedValue(link());

    const resultado = await service.update(
      '11111111-1111-1111-1111-111111111111',
      { position: 5 },
    );

    expect(socialLinks.save).toHaveBeenCalledWith(
      expect.objectContaining({ position: 5 }),
    );
    expect(resultado.position).toBe(5);
  });

  it('rechaza cambiar el ícono a uno usado por otra red', async () => {
    socialLinks.findOneBy
      .mockResolvedValueOnce(link())
      .mockResolvedValueOnce(
        link({
          id: '22222222-2222-2222-2222-222222222222',
          name: 'Instagram',
          icon: 'instagram',
        }),
      );

    await expect(
      service.update('11111111-1111-1111-1111-111111111111', {
        icon: 'instagram',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(socialLinks.save).not.toHaveBeenCalled();
  });

  it('permite conservar el ícono y cambiar a other', async () => {
    socialLinks.findOneBy.mockResolvedValue(link());

    await service.update('11111111-1111-1111-1111-111111111111', {
      name: 'Canal oficial',
      icon: 'youtube',
    });
    await service.update('11111111-1111-1111-1111-111111111111', {
      icon: 'other',
    });

    expect(socialLinks.findOneBy).toHaveBeenCalledTimes(2);
    expect(socialLinks.save).toHaveBeenCalledTimes(2);
  });

  it('rechaza un PATCH vacío sin consultar la base', async () => {
    await expect(
      service.update('11111111-1111-1111-1111-111111111111', {}),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(socialLinks.findOneBy).not.toHaveBeenCalled();
  });

  it('devuelve la red pública por ID', async () => {
    socialLinks.findOneBy.mockResolvedValue(link());

    const resultado = await service.findOne(
      '11111111-1111-1111-1111-111111111111',
    );

    expect(resultado).toMatchObject({
      id: '11111111-1111-1111-1111-111111111111',
      name: 'YouTube',
      icon: 'youtube',
    });
  });

  it('avisa cuando la red no existe', async () => {
    await expect(
      service.findOne('11111111-1111-1111-1111-111111111111'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('elimina la red y decrementa las posiciones posteriores', async () => {
    socialLinks.findOneBy.mockResolvedValue(link({ position: 2 }));

    await service.remove('11111111-1111-1111-1111-111111111111');

    expect(socialLinks.delete).toHaveBeenCalledWith({
      id: '11111111-1111-1111-1111-111111111111',
    });
    expect(socialLinks.createQueryBuilder).toHaveBeenCalledTimes(1);
    expect(updateBuilder.update).toHaveBeenCalledWith(SocialLink);
    const values = updateBuilder.set.mock.calls[0][0] as {
      position: () => string;
    };
    expect(values.position()).toBe('position - 1');
    expect(updateBuilder.where).toHaveBeenCalledWith(
      'position > :deletedPosition',
      { deletedPosition: 2 },
    );
    expect(updateBuilder.execute.mock.invocationCallOrder[0]).toBeGreaterThan(
      socialLinks.delete.mock.invocationCallOrder[0],
    );
  });

  it('responde 404 al eliminar una red inexistente', async () => {
    await expect(
      service.remove('11111111-1111-1111-1111-111111111111'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(socialLinks.delete).not.toHaveBeenCalled();
  });
});
