import { ConflictException } from '@nestjs/common';

export type OAuthLinkErrorReason =
  | 'already_linked'
  | 'account_taken'
  | 'link_expired';

export class OAuthLinkException extends ConflictException {
  constructor(
    readonly reason: OAuthLinkErrorReason,
    message: string,
  ) {
    super(message);
  }
}
