import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';
import { join } from 'path';
import { LOGO_CID, MailTemplate } from './templates';

const LOGO_PATH = join(__dirname, 'assets', 'logo.png');

@Injectable()
export class MailService {
  private readonly transporter: Transporter;

  constructor(private readonly config: ConfigService) {
    this.transporter = createTransport({
      host: this.config.getOrThrow<string>('SMTP_HOST'),
      port: Number(this.config.getOrThrow<string>('SMTP_PORT')),
      secure: false,
    });
  }

  async send(to: string, template: MailTemplate): Promise<void> {
    await this.transporter.sendMail({
      from: this.config.getOrThrow<string>('MAIL_FROM'),
      to,
      ...template,
      attachments: [{ filename: 'logo.png', path: LOGO_PATH, cid: LOGO_CID }],
    });
  }
}
