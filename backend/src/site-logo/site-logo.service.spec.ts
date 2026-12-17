import {
    BadRequestException,
    ConflictException,
    NotFoundException,
} from '@nestjs/common';
import { Repository } from 'typeorm';
import { SITE_LOGO_IMAGE_RULE } from '../storage/image-rules.js';
import { StorageService } from '../storage/storage.service.js';
import { SITE_LOGO_ID, SiteLogo } from './entities/site-logo.entity.js';
import { SiteLogoService } from './site-logo.service.js';

const PNG = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);

const archivo = () =>
    ({
        buffer: PNG,
        size: PNG.length,
        originalname: 'logo.png',
    }) as unknown as Express.Multer.File;

const siteLogo = (overrides: Partial<SiteLogo> = {}): SiteLogo =>
    ({
        id: SITE_LOGO_ID,
        imageKey: 'site-logo/logo.png',
        createdAt: new Date('2026-01-01T10:00:00.000Z'),
        updatedAt: new Date('2026-01-02T10:00:00.000Z'),
        updatedBy: 'user-1',
        ...overrides,
    }) as SiteLogo;

describe('SiteLogoService', () => {
    let siteLogos: {
        create: ReturnType<typeof vi.fn>;
        save: ReturnType<typeof vi.fn>;
        findOneBy: ReturnType<typeof vi.fn>;
        delete: ReturnType<typeof vi.fn>;
    };
    let storage: {
        uploadImage: ReturnType<typeof vi.fn>;
        delete: ReturnType<typeof vi.fn>;
        deleteRequired: ReturnType<typeof vi.fn>;
        getUrl: ReturnType<typeof vi.fn>;
    };
    let service: SiteLogoService;

    beforeEach(() => {
        siteLogos = {
            create: vi.fn((input: Partial<SiteLogo>) => ({
                id: input.id ?? SITE_LOGO_ID,
                imageKey: input.imageKey ?? 'site-logo/logo.png',
                createdAt: new Date('2026-01-01T10:00:00.000Z'),
                updatedAt: new Date('2026-01-02T10:00:00.000Z'),
                updatedBy: input.updatedBy ?? null,
            })),
            save: vi.fn(async (input) => input),
            findOneBy: vi.fn().mockResolvedValue(null),
            delete: vi.fn().mockResolvedValue({ affected: 1 }),
        };
        storage = {
            uploadImage: vi.fn().mockResolvedValue({
                key: 'site-logo/nuevo.png',
                url: 'https://cdn.test/site-logo/nuevo.png',
            }),
            delete: vi.fn().mockResolvedValue(undefined),
            deleteRequired: vi.fn().mockResolvedValue(undefined),
            getUrl: vi.fn((key: string) => `https://cdn.test/${key}`),
        };
        service = new SiteLogoService(
            siteLogos as unknown as Repository<SiteLogo>,
            storage as unknown as StorageService,
        );
    });

    it('devuelve el logo vacío cuando todavía no fue cargado', async () => {
        await expect(service.get()).resolves.toEqual({
            imageUrl: null,
            updatedAt: null,
        });
        expect(siteLogos.findOneBy).toHaveBeenCalledWith({
            id: SITE_LOGO_ID,
        });
    });

    it('expone la URL y la fecha del logo sin revelar la clave interna', async () => {
        siteLogos.findOneBy.mockResolvedValue(siteLogo());

        const resultado = await service.get();

        expect(resultado).toEqual({
            imageUrl: 'https://cdn.test/site-logo/logo.png',
            updatedAt: '2026-01-02T10:00:00.000Z',
        });
        expect(resultado).not.toHaveProperty('imageKey');
        expect(storage.getUrl).toHaveBeenCalledWith(
            'site-logo/logo.png',
            SITE_LOGO_IMAGE_RULE,
        );
    });

    it('sube la imagen al crear y guarda la fila única con el usuario', async () => {
        const resultado = await service.create(archivo(), 'user-1');

        expect(storage.uploadImage).toHaveBeenCalledWith(
            expect.any(Object),
            SITE_LOGO_IMAGE_RULE,
        );
        expect(siteLogos.create).toHaveBeenCalledWith({
            id: SITE_LOGO_ID,
            imageKey: 'site-logo/nuevo.png',
            updatedBy: 'user-1',
        });
        expect(resultado.imageUrl).toBe(
            'https://cdn.test/site-logo/nuevo.png',
        );
    });

    it('rechaza un segundo alta sin volver a subir la imagen', async () => {
        siteLogos.findOneBy.mockResolvedValue(siteLogo());

        await expect(service.create(archivo(), 'user-1')).rejects.toBeInstanceOf(
            ConflictException,
        );
        expect(storage.uploadImage).not.toHaveBeenCalled();
        expect(siteLogos.save).not.toHaveBeenCalled();
    });

    it('limpia la imagen nueva si falla el guardado al crear', async () => {
        siteLogos.save.mockRejectedValue(new Error('falló la base'));

        await expect(
            service.create(archivo(), 'user-1'),
        ).rejects.toThrow('falló la base');
        expect(storage.delete).toHaveBeenCalledWith('site-logo/nuevo.png');
    });

    it('rechaza un PATCH sin imagen antes de buscar el logo', async () => {
        await expect(service.update(undefined, 'user-1')).rejects.toBeInstanceOf(
            BadRequestException,
        );
        expect(siteLogos.findOneBy).not.toHaveBeenCalled();
        expect(storage.uploadImage).not.toHaveBeenCalled();
    });

    it('falla con 404 al actualizar si el logo no existe', async () => {
        await expect(
            service.update(archivo(), 'user-1'),
        ).rejects.toBeInstanceOf(NotFoundException);
        expect(storage.uploadImage).not.toHaveBeenCalled();
        expect(siteLogos.save).not.toHaveBeenCalled();
    });

    it('reemplaza la imagen borrando la anterior antes de guardar', async () => {
        siteLogos.findOneBy.mockResolvedValue(siteLogo());

        const resultado = await service.update(archivo(), 'user-2');

        expect(storage.uploadImage).toHaveBeenCalledWith(
            expect.any(Object),
            SITE_LOGO_IMAGE_RULE,
        );
        expect(storage.deleteRequired).toHaveBeenCalledWith(
            'site-logo/logo.png',
        );
        expect(storage.deleteRequired.mock.invocationCallOrder[0]).toBeLessThan(
            siteLogos.save.mock.invocationCallOrder[0],
        );
        expect(siteLogos.save).toHaveBeenCalledWith(
            expect.objectContaining({
                imageKey: 'site-logo/nuevo.png',
                updatedBy: 'user-2',
            }),
        );
        expect(resultado.imageUrl).toBe(
            'https://cdn.test/site-logo/nuevo.png',
        );
    });

    it('no guarda ni deja la imagen nueva si falla el borrado de la anterior', async () => {
        siteLogos.findOneBy.mockResolvedValue(siteLogo());
        storage.deleteRequired.mockRejectedValue(new Error('Cloudinary caído'));

        await expect(
            service.update(archivo(), 'user-1'),
        ).rejects.toThrow('Cloudinary caído');

        expect(siteLogos.save).not.toHaveBeenCalled();
        expect(storage.delete).toHaveBeenCalledWith('site-logo/nuevo.png');
    });

    it('limpia la imagen nueva si falla el guardado al actualizar', async () => {
        siteLogos.findOneBy.mockResolvedValue(siteLogo());
        siteLogos.save.mockRejectedValue(new Error('falló la base'));

        await expect(
            service.update(archivo(), 'user-1'),
        ).rejects.toThrow('falló la base');
        expect(storage.delete).toHaveBeenCalledWith('site-logo/nuevo.png');
    });

    it('falla con 404 al eliminar si el logo no existe', async () => {
        await expect(service.remove()).rejects.toBeInstanceOf(
            NotFoundException,
        );
        expect(storage.deleteRequired).not.toHaveBeenCalled();
        expect(siteLogos.delete).not.toHaveBeenCalled();
    });

    it('elimina primero la imagen y después la fila', async () => {
        siteLogos.findOneBy.mockResolvedValue(siteLogo());

        await service.remove();

        expect(storage.deleteRequired).toHaveBeenCalledWith(
            'site-logo/logo.png',
        );
        expect(storage.deleteRequired.mock.invocationCallOrder[0]).toBeLessThan(
            siteLogos.delete.mock.invocationCallOrder[0],
        );
        expect(siteLogos.delete).toHaveBeenCalledWith({ id: SITE_LOGO_ID });
    });

    it('no borra la fila si falla el almacenamiento al eliminar', async () => {
        siteLogos.findOneBy.mockResolvedValue(siteLogo());
        storage.deleteRequired.mockRejectedValue(new Error('Cloudinary caído'));

        await expect(service.remove()).rejects.toThrow('Cloudinary caído');
        expect(siteLogos.delete).not.toHaveBeenCalled();
    });
});
