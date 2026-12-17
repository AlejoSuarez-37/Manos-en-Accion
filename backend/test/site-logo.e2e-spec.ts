import type { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { Repository } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import {
    SITE_LOGO_ID,
    SiteLogo,
} from '../src/site-logo/entities/site-logo.entity.js';
import {
    STORAGE_ADAPTER,
    type StorageAdapter,
} from '../src/storage/storage.types.js';

describe('Site logo (e2e)', () => {
    let app: INestApplication<App>;
    let server: App;
    let repository: Repository<SiteLogo>;
    let uploadMock: ReturnType<typeof vi.fn>;
    let deleteMock: ReturnType<typeof vi.fn>;
    let counter: number;

    const endpoint = '/site-logo';
    const PNG = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const png = (extraBytes = 0) => Buffer.concat([PNG, Buffer.alloc(extraBytes)]);

    const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@manosenaccion.org';
    const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'AdminPassword123';
    const editorEmail =
        process.env.SEED_EDITOR_EMAIL ?? 'editor@manosenaccion.org';
    const editorPassword =
        process.env.SEED_EDITOR_PASSWORD ?? 'EditorPassword123';

    beforeEach(async () => {
        counter = 0;
        uploadMock = vi.fn(
            async (_file: unknown, _mime: string, rule: { folder: string }) => {
                const key = `${rule.folder}/logo-${++counter}`;
                return { key, url: `https://cdn.test/${key}` };
            },
        );
        deleteMock = vi.fn(async () => undefined);

        const adapter = {
            upload: uploadMock,
            delete: deleteMock,
            getUrl: (key: string) => `https://cdn.test/${key}`,
        } as unknown as StorageAdapter;

        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        })
            .overrideProvider(PasswordHasher)
            .useValue(new PasswordHasher({ logN: 10 }))
            .overrideProvider(STORAGE_ADAPTER)
            .useValue(adapter)
            .compile();

        app = moduleFixture.createNestApplication();
        await app.init();
        server = app.getHttpServer();
        repository = app.get<Repository<SiteLogo>>(
            getRepositoryToken(SiteLogo),
        );
    });

    afterEach(async () => {
        await app.close();
    });

    const signIn = async (email: string, password: string) => {
        const agent = request.agent(server);
        await agent.post('/auth/login').send({ email, password }).expect(200);
        return agent;
    };

    it('devuelve el logo vacío públicamente cuando todavía no fue cargado', async () => {
        const response = await request(server).get(endpoint).expect(200);

        expect(response.body).toEqual({
            imageUrl: null,
            updatedAt: null,
        });
    });

    it('rechaza las mutaciones de usuarios anónimos', async () => {
        const anonymous = request.agent(server);

        await anonymous
            .post(endpoint)
            .attach('image', png(), 'logo.png')
            .expect(401);
        await anonymous
            .patch(endpoint)
            .attach('image', png(), 'logo.png')
            .expect(401);
        await anonymous.delete(endpoint).expect(401);

        expect(uploadMock).not.toHaveBeenCalled();
        expect(deleteMock).not.toHaveBeenCalled();
    });

    it('permite al admin crear, expone el logo públicamente y rechaza un segundo alta', async () => {
        const admin = await signIn(adminEmail, adminPassword);

        const created = await admin
            .post(endpoint)
            .attach('image', png(), 'logo.png')
            .expect(201);

        expect(created.body.imageUrl).toContain('site-logo/logo-1');
        expect(created.body.updatedAt).toEqual(expect.any(String));
        expect(created.body).not.toHaveProperty('imageKey');

        const row = await repository.findOneBy({ id: SITE_LOGO_ID });
        expect(row).not.toBeNull();
        expect(row?.imageKey).toBe('site-logo/logo-1');
        expect(row?.updatedBy).toEqual(expect.any(String));

        const publicResponse = await request(server).get(endpoint).expect(200);
        expect(publicResponse.body).toEqual(created.body);

        await admin
            .post(endpoint)
            .attach('image', png(), 'otro.png')
            .expect(409);
        expect(uploadMock).toHaveBeenCalledTimes(1);
        expect(await repository.count()).toBe(1);
    });

    it('permite al editor reemplazar y eliminar el logo', async () => {
        const editor = await signIn(editorEmail, editorPassword);

        const created = await editor
            .post(endpoint)
            .attach('image', png(), 'logo.png')
            .expect(201);
        expect(created.body.imageUrl).toContain('site-logo/logo-1');

        const updated = await editor
            .patch(endpoint)
            .attach('image', png(), 'nuevo.png')
            .expect(200);

        expect(updated.body.imageUrl).toContain('site-logo/logo-2');
        expect(updated.body.imageUrl).not.toBe(created.body.imageUrl);
        expect(deleteMock).toHaveBeenCalledWith('site-logo/logo-1', 'image');

        const row = await repository.findOneBy({ id: SITE_LOGO_ID });
        expect(row?.imageKey).toBe('site-logo/logo-2');

        await editor.delete(endpoint).expect(204);
        expect(deleteMock).toHaveBeenCalledWith('site-logo/logo-2', 'image');

        const publicResponse = await request(server).get(endpoint).expect(200);
        expect(publicResponse.body).toEqual({
            imageUrl: null,
            updatedAt: null,
        });

        await editor.delete(endpoint).expect(404);
    });

    it('rechaza imágenes faltantes, formatos inválidos, tamaños excesivos y fallos del proveedor', async () => {
        const admin = await signIn(adminEmail, adminPassword);
        const html = Buffer.from('<script>alert(1)</script>');

        await admin.post(endpoint).expect(400);
        await admin
            .post(endpoint)
            .attach('image', html, 'logo.png')
            .expect(415);
        await admin
            .post(endpoint)
            .attach('image', png(5 * 1024 * 1024), 'logo.png')
            .expect(400);
        expect(uploadMock).not.toHaveBeenCalled();

        uploadMock.mockRejectedValueOnce(new Error('Cloudinary caído'));
        await admin
            .post(endpoint)
            .attach('image', png(), 'logo.png')
            .expect(502);

        const publicResponse = await request(server).get(endpoint).expect(200);
        expect(publicResponse.body.imageUrl).toBeNull();
        expect(await repository.findOneBy({ id: SITE_LOGO_ID })).toBeNull();
    });

    it('rechaza PATCH sin archivo o sin logo creado y conserva el logo ante fallos', async () => {
        const admin = await signIn(adminEmail, adminPassword);

        await admin.patch(endpoint).expect(400);
        await admin
            .patch(endpoint)
            .attach('image', png(), 'logo.png')
            .expect(404);
        expect(uploadMock).not.toHaveBeenCalled();

        const created = await admin
            .post(endpoint)
            .attach('image', png(), 'logo.png')
            .expect(201);

        await admin.patch(endpoint).expect(400);

        deleteMock.mockRejectedValue(new Error('Cloudinary caído'));
        await admin
            .patch(endpoint)
            .attach('image', png(), 'nuevo.png')
            .expect(502);

        const afterUpdateFailure = await request(server)
            .get(endpoint)
            .expect(200);
        expect(afterUpdateFailure.body).toEqual(created.body);
        expect(
            (await repository.findOneBy({ id: SITE_LOGO_ID }))?.imageKey,
        ).toBe('site-logo/logo-1');

        await admin.delete(endpoint).expect(502);

        const afterDeleteFailure = await request(server)
            .get(endpoint)
            .expect(200);
        expect(afterDeleteFailure.body).toEqual(created.body);
        expect(await repository.count()).toBe(1);
    });
});
