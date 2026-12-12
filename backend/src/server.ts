import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { buildApplication } from './composition-root';
import { loadConfig } from './config';

/** Entry point: read the configuration, build the app and start listening. */
const config = loadConfig();
const prisma = new PrismaClient();
const app = buildApplication(config, prisma);

const server = app.listen(config.port, () => {
  console.log(`Event Ticket Booking API listening on http://localhost:${config.port}`);
});

// Close the HTTP server and the database connections cleanly when the process is stopped.
function shutDown(): void {
  server.close(() => {
    void prisma.$disconnect().then(() => process.exit(0));
  });
}
process.on('SIGINT', shutDown);
process.on('SIGTERM', shutDown);
