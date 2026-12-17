import type { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { Repository } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import {
    MissionVision,
    MISSION_VISION_ID,
} from '../src/mission-vision/entities/mission-vision.entity.js';

describe('Mission vision (e2e)', () => {
    let app: INestApplication<App>;
    let server: App;
    let repository: Repository<MissionVision>;

    const endpoint = '/mission-vision';
    const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@manosenaccion.org';
    const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'AdminPassword123';
    const editorEmail =
        process.env.SEED_EDITOR_EMAIL ?? 'editor@manosenaccion.org';
    const editorPassword =
        process.env.SEED_EDITOR_PASSWORD ?? 'EditorPassword123';

    const payload = {
        whoWeAre:
            'Somos una Asoc. Civil Manos en Acción para el Desarrollo Social.',
        mission: 'Es mejorar la calidad de vida de las familias.',
        vision: 'Es lograr que todas las familias puedan desplegar su potencial.',
    };

    beforeEach(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        })
            .overrideProvider(PasswordHasher)
            .useValue(new PasswordHasher({ logN: 10 }))
            .compile();

        app = moduleFixture.createNestApplication();
        await app.init();
        server = app.getHttpServer();
        repository = app.get<Repository<MissionVision>>(
            getRepositoryToken(MissionVision),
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

    it('devuelve los campos en null públicamente cuando no hay información', async () => {
        const response = await request(server).get(endpoint).expect(200);

        expect(response.body).toEqual({
            whoWeAre: null,
            mission: null,
            vision: null,
            updatedAt: null,
        });
    });

    it('rechaza mutaciones de usuarios anónimos', async () => {
        await request(server).post(endpoint).send(payload).expect(401);
        await request(server)
            .patch(endpoint)
            .send({ mission: 'Misión' })
            .expect(401);
        await request(server).delete(endpoint).expect(401);
    });

    it('permite al admin crear, expone públicamente y rechaza un segundo alta', async () => {
        const admin = await signIn(adminEmail, adminPassword);

        const created = await admin.post(endpoint).send(payload).expect(201);
        expect(created.body).toMatchObject(payload);
        expect(created.body.updatedAt).toEqual(expect.any(String));

        const row = await repository.findOneBy({ id: MISSION_VISION_ID });
        expect(row).not.toBeNull();
        expect(row?.whoWeAre).toBe(payload.whoWeAre);
        expect(row?.mission).toBe(payload.mission);
        expect(row?.vision).toBe(payload.vision);
        expect(row?.updatedBy).toEqual(expect.any(String));

        const publicResponse = await request(server).get(endpoint).expect(200);
        expect(publicResponse.body).toMatchObject(payload);

        const updated = await admin
            .patch(endpoint)
            .send({ mission: 'Misión actualizada' })
            .expect(200);
        expect(updated.body).toMatchObject({
            whoWeAre: payload.whoWeAre,
            mission: 'Misión actualizada',
            vision: payload.vision,
        });

        await admin.post(endpoint).send(payload).expect(409);
    });

    it('permite al editor crear y editar la información', async () => {
        const editor = await signIn(editorEmail, editorPassword);

        await editor.post(endpoint).send(payload).expect(201);

        const updated = await editor
            .patch(endpoint)
            .send({ vision: 'Visión actualizada' })
            .expect(200);
        expect(updated.body).toMatchObject({
            whoWeAre: payload.whoWeAre,
            mission: payload.mission,
            vision: 'Visión actualizada',
        });
    });

    it('valida los datos de alta y edición', async () => {
        const admin = await signIn(adminEmail, adminPassword);

        await admin
            .post(endpoint)
            .send({ whoWeAre: payload.whoWeAre, mission: payload.mission })
            .expect(400);
        await admin
            .post(endpoint)
            .send({ ...payload, mission: '   ' })
            .expect(400);
        await admin
            .post(endpoint)
            .send({ ...payload, vision: 'x'.repeat(4001) })
            .expect(400);
        await admin.patch(endpoint).send({}).expect(400);
        await admin.patch(endpoint).send({ mission: '' }).expect(400);
    });

    it('elimina el registro y responde 404 en operaciones posteriores', async () => {
        const admin = await signIn(adminEmail, adminPassword);
        await admin.post(endpoint).send(payload).expect(201);

        await admin.delete(endpoint).expect(204);

        const publicResponse = await request(server).get(endpoint).expect(200);
        expect(publicResponse.body).toEqual({
            whoWeAre: null,
            mission: null,
            vision: null,
            updatedAt: null,
        });

        await admin.delete(endpoint).expect(404);
        await admin
            .patch(endpoint)
            .send({ mission: 'Misión' })
            .expect(404);

        const createdAgain = await admin
            .post(endpoint)
            .send(payload)
            .expect(201);
        expect(createdAgain.body).toMatchObject(payload);
    });
});
