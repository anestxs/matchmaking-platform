import { Injectable } from '@nestjs/common';
import { randomInt } from 'node:crypto';
import {
  MatchResultProvider,
  type MatchToResolve,
} from './match-result-provider';

@Injectable()
export class RandomResultProvider extends MatchResultProvider {
  winnerOf({ teamIds }: MatchToResolve): Promise<string> {
    return Promise.resolve(teamIds[randomInt(teamIds.length)]);
  }
}
