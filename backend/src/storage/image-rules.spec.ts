import {
  BANNER_IMAGE_RULE,
  buildPdfPublicId,
  buildPublicId,
  detectImageMime,
  detectPdfMime,
  hasPdfExtension,
  sanitizePdfBaseName,
  sanitizeFileName,
  TEAM_IMAGE_RULE,
  PDF_RULE,
  WORKSHOP_IMAGE_RULE,
  FOCUS_AREA_IMAGE_RULE,
  NEWS_IMAGE_RULE,
  SITE_LOGO_IMAGE_RULE,
} from './image-rules.js';

describe('reglas de imágenes', () => {
  it('reconoce JPEG, PNG y WebP por sus bytes iniciales', () => {
    expect(detectImageMime(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe(
      'image/jpeg',
    );
    expect(
      detectImageMime(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      ),
    ).toBe('image/png');
    expect(
      detectImageMime(Buffer.from('RIFF0000WEBPVP8 ', 'ascii')),
    ).toBe('image/webp');
    expect(detectImageMime(Buffer.from('no es imagen'))).toBeUndefined();
  });

  it('sanitiza el nombre original y genera una clave única dentro de la carpeta', () => {
    const nombre = sanitizeFileName('  Foto @equipo 2026!.PNG  ');
    expect(nombre).toBe('fotoequipo2026png');

    const clave = buildPublicId(TEAM_IMAGE_RULE, 'Foto!.png');
    expect(clave).toMatch(/^team-members\/fotopng-[0-9a-f-]{36}$/);
    expect(buildPublicId(TEAM_IMAGE_RULE, '!!!')).toMatch(
      /^team-members\/[0-9a-f-]{36}$/,
    );
  });

  it('reconoce los PDF por su contenido y su extensión', () => {
    expect(detectPdfMime(Buffer.from('%PDF-1.7'))).toBe('application/pdf');
    expect(detectPdfMime(Buffer.from('<html></html>'))).toBeUndefined();
    expect(hasPdfExtension('Programa.PDF')).toBe(true);
    expect(hasPdfExtension('programa.docx')).toBe(false);
  });

  it('genera claves de PDF con extensión dentro de la carpeta correspondiente', () => {
    expect(buildPdfPublicId(PDF_RULE, 'Programa del taller.PDF')).toMatch(
      /^workshops\/pdfs\/programadeltaller-[0-9a-f-]{36}\.pdf$/,
    );
    expect(buildPdfPublicId(PDF_RULE, '!!!.pdf')).toMatch(
      /^workshops\/pdfs\/[0-9a-f-]{36}\.pdf$/,
    );
    expect(sanitizePdfBaseName('Guía del taller.pdf')).toBe('guiadeltaller');
  });

  it('define la regla de equipo en 1:1 y hasta 5 MiB', () => {
    expect(TEAM_IMAGE_RULE.width).toBe(1000);
    expect(TEAM_IMAGE_RULE.height).toBe(1000);
    expect(TEAM_IMAGE_RULE.maxBytes).toBe(5 * 1024 * 1024);
    expect(TEAM_IMAGE_RULE.allowedMimes).toEqual([
      'image/jpeg',
      'image/png',
      'image/webp',
    ]);
  });

  it('define la regla de banner sin recorte y hasta 5 MiB', () => {
    expect(BANNER_IMAGE_RULE.width).toBeUndefined();
    expect(BANNER_IMAGE_RULE.height).toBeUndefined();
    expect(BANNER_IMAGE_RULE.folder).toBe('banners');
    expect(BANNER_IMAGE_RULE.crop).toBeUndefined();
    expect(BANNER_IMAGE_RULE.gravity).toBeUndefined();
    expect(BANNER_IMAGE_RULE.maxBytes).toBe(5 * 1024 * 1024);
    expect(BANNER_IMAGE_RULE.allowedMimes).toEqual([
      'image/jpeg',
      'image/png',
      'image/webp',
    ]);
  });

  it('define reglas separadas para talleres, ejes y PDF', () => {
    expect(WORKSHOP_IMAGE_RULE.folder).toBe('workshops');
    expect(FOCUS_AREA_IMAGE_RULE.folder).toBe('focus-areas');
    expect(PDF_RULE.folder).toBe('workshops/pdfs');
    expect(PDF_RULE.maxBytes).toBe(10 * 1024 * 1024);
    expect(PDF_RULE.allowedMimes).toEqual(['application/pdf']);
  });

  it('define la regla del logo dentro de 1000x1000 sin recorte ni agrandado', () => {
    expect(SITE_LOGO_IMAGE_RULE.folder).toBe('site-logo');
    expect(SITE_LOGO_IMAGE_RULE.width).toBe(1000);
    expect(SITE_LOGO_IMAGE_RULE.height).toBe(1000);
    expect(SITE_LOGO_IMAGE_RULE.crop).toBe('limit');
    expect(SITE_LOGO_IMAGE_RULE.gravity).toBeUndefined();
    expect(SITE_LOGO_IMAGE_RULE.maxBytes).toBe(5 * 1024 * 1024);
    expect(SITE_LOGO_IMAGE_RULE.allowedMimes).toEqual([
      'image/jpeg',
      'image/png',
      'image/webp',
    ]);
  });

  it('define la regla de noticias en 1200x630 dentro de la carpeta news', () => {
    expect(NEWS_IMAGE_RULE.folder).toBe('news');
    expect(NEWS_IMAGE_RULE.width).toBe(1200);
    expect(NEWS_IMAGE_RULE.height).toBe(630);
    expect(NEWS_IMAGE_RULE.maxBytes).toBe(5 * 1024 * 1024);
    expect(NEWS_IMAGE_RULE.allowedMimes).toEqual([
      'image/jpeg',
      'image/png',
      'image/webp',
    ]);
  });
});
