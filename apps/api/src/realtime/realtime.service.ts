import { Injectable } from '@nestjs/common';
import { Subject } from 'rxjs';
import type { Server } from 'socket.io';
import {
  type PresenceChange,
  type SocketData,
  userRoom,
} from './realtime-events';

@Injectable()
export class RealtimeService {
  private server?: Server;
  private readonly presence = new Subject<PresenceChange>();

  private readonly activity = new Subject<string[]>();

  readonly presence$ = this.presence.asObservable();
  readonly activity$ = this.activity.asObservable();

  attach(server: Server) {
    this.server = server;
  }

  emitToUsers(userIds: string[], event: string, payload?: unknown) {
    if (!this.server || userIds.length === 0) return;

    this.server.to(userIds.map(userRoom)).emit(event, payload);
  }

  async socketCount(userId: string) {
    if (!this.server) return 0;

    const sockets = await this.server.in(userRoom(userId)).fetchSockets();
    return sockets.length;
  }

  async onlineUserIds(userIds: string[]): Promise<Set<string>> {
    if (!this.server || userIds.length === 0) return new Set();

    const sockets = await this.server.in(userIds.map(userRoom)).fetchSockets();
    return new Set(sockets.map((socket) => (socket.data as SocketData).userId));
  }

  publishPresence(change: PresenceChange) {
    this.presence.next(change);
  }

  publishActivity(userIds: string[]) {
    if (userIds.length > 0) this.activity.next(userIds);
  }
}
