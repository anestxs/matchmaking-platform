import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketGateway,
} from '@nestjs/websockets';
import type { DefaultEventsMap, Server, Socket } from 'socket.io';
import { type SocketData, UNAUTHORIZED, userRoom } from './realtime-events';
import { RealtimeService } from './realtime.service';

type AuthedSocket = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  SocketData
>;

@WebSocketGateway()
export class RealtimeGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly realtime: RealtimeService,
  ) {}

  afterInit(server: Server) {
    this.realtime.attach(server);

    server.use((socket: AuthedSocket, next) => {
      this.authenticate(socket)
        .then((userId) => {
          socket.data.userId = userId;
          next();
        })
        .catch(() => next(new Error(UNAUTHORIZED)));
    });
  }

  async handleConnection(socket: AuthedSocket) {
    const { userId } = socket.data;
    await socket.join(userRoom(userId));

    if ((await this.realtime.socketCount(userId)) === 1) {
      this.realtime.publishPresence({ userId, online: true });
    }
  }

  async handleDisconnect(socket: AuthedSocket) {
    const { userId } = socket.data;

    if ((await this.realtime.socketCount(userId)) === 0) {
      this.realtime.publishPresence({ userId, online: false });
    }
  }

  private async authenticate(socket: AuthedSocket): Promise<string> {
    const token: unknown = socket.handshake.auth?.token;

    if (typeof token !== 'string') {
      throw new Error(UNAUTHORIZED);
    }

    const payload = await this.jwt.verifyAsync<{ sub: string }>(token, {
      secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
    return payload.sub;
  }
}
