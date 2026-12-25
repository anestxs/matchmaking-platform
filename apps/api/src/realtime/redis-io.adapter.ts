import { INestApplicationContext, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';
import type { Server, ServerOptions } from 'socket.io';

export class RedisIoAdapter extends IoAdapter {
  private adapterConstructor?: ReturnType<typeof createAdapter>;
  private readonly clients: Redis[] = [];

  constructor(private readonly app: INestApplicationContext) {
    super(app);
  }

  connectToRedis() {
    const url = this.app.get(ConfigService).getOrThrow<string>('REDIS_URL');
    const pubClient = new Redis(url);
    const subClient = pubClient.duplicate();

    for (const client of [pubClient, subClient]) {
      client.on('error', (e: Error & { code?: string }) =>
        Logger.error(
          `${e.code ?? e.name}: ${e.message || 'connection failed'}`,
          'RedisIoAdapter',
        ),
      );
      this.clients.push(client);
    }

    this.adapterConstructor = createAdapter(pubClient, subClient);
  }

  createIOServer(port: number, options?: ServerOptions): Server {
    const frontendUrl = this.app
      .get(ConfigService)
      .getOrThrow<string>('FRONTEND_URL');
    const server = super.createIOServer(port, {
      ...options,
      cors: { origin: frontendUrl, credentials: true },
    }) as Server;

    if (this.adapterConstructor) {
      server.adapter(this.adapterConstructor);
    }
    return server;
  }

  async close(server: Server) {
    await super.close(server);
    await Promise.all(this.clients.map((client) => client.quit()));
  }
}
