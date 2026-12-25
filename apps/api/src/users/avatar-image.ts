import { BadRequestException } from '@nestjs/common';
import sharp from 'sharp';

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

const AVATAR_SIZE = 256;
const ACCEPTED_FORMATS = new Set(['jpeg', 'png', 'webp', 'gif']);

export async function toAvatarImage(input: Buffer): Promise<Buffer> {
  const image = sharp(input, { limitInputPixels: 50_000_000 });

  try {
    const { format } = await image.metadata();

    if (!format || !ACCEPTED_FORMATS.has(format)) {
      throw new BadRequestException('Use a PNG, JPEG, WebP or GIF image.');
    }

    return await image
      .rotate()
      .resize(AVATAR_SIZE, AVATAR_SIZE, { fit: 'cover' })
      .webp({ quality: 85 })
      .toBuffer();
  } catch (error) {
    if (error instanceof BadRequestException) {
      throw error;
    }
    throw new BadRequestException('This file is not a valid image.');
  }
}
