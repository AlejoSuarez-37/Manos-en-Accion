import { randomUUID } from 'node:crypto';
import type { ImageRule, PdfRule } from './storage.types.js';

export const TEAM_IMAGE_RULE: ImageRule = {
  allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 5 * 1024 * 1024,
  width: 1000,
  height: 1000,
  folder: 'team-members',
  crop: 'fill',
  gravity: 'face',
};

export const SPONSOR_IMAGE_RULE: ImageRule = {
  allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 5 * 1024 * 1024,
  width: 1000,
  height: 1000,
  folder: 'sponsors',
  crop: 'limit',
};

export const BANNER_IMAGE_RULE: ImageRule = {
  allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 5 * 1024 * 1024,
  folder: 'banners',
};

export const SITE_LOGO_IMAGE_RULE: ImageRule = {
  allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 5 * 1024 * 1024,
  width: 1000,
  height: 1000,
  folder: 'site-logo',
  crop: 'limit',
};

export const WORKSHOP_IMAGE_RULE: ImageRule = {
  allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 5 * 1024 * 1024,
  width: 1000,
  height: 1000,
  folder: 'workshops',
};

export const FOCUS_AREA_IMAGE_RULE: ImageRule = {
  allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 5 * 1024 * 1024,
  width: 1000,
  height: 1000,
  folder: 'focus-areas',
};

export const NEWS_IMAGE_RULE: ImageRule = {
  allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 5 * 1024 * 1024,
  width: 1200,
  height: 630,
  folder: 'news',
  crop: 'limit',
};

export const PDF_RULE: PdfRule = {
  allowedMimes: ['application/pdf'],
  maxBytes: 10 * 1024 * 1024,
  folder: 'workshops/pdfs',
};

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

export const detectImageMime = (bytes: Buffer): string | undefined => {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
    bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }
  return undefined;
};

const PDF_SIGNATURE = Buffer.from('%PDF-', 'ascii');

export const detectPdfMime = (bytes: Buffer): string | undefined =>
  bytes.length >= PDF_SIGNATURE.length &&
  bytes.subarray(0, PDF_SIGNATURE.length).equals(PDF_SIGNATURE)
    ? 'application/pdf'
    : undefined;

export const hasPdfExtension = (originalName: string): boolean =>
  /\.pdf$/i.test(originalName);

export const sanitizeFileName = (originalName: string): string =>
  originalName
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .toLowerCase()
    .slice(0, 40);

export const sanitizePdfBaseName = (originalName: string): string =>
  sanitizeFileName(originalName.replace(/\.pdf$/i, ''));

export const buildPublicId = (
  rule: { folder: string },
  originalName: string,
): string => {
  const base = sanitizeFileName(originalName);
  return base
    ? `${rule.folder}/${base}-${randomUUID()}`
    : `${rule.folder}/${randomUUID()}`;
};

export const buildPdfPublicId = (
  rule: { folder: string },
  originalName: string,
): string => {
  const base = sanitizePdfBaseName(originalName);
  return base
    ? `${rule.folder}/${base}-${randomUUID()}.pdf`
    : `${rule.folder}/${randomUUID()}.pdf`;
};
