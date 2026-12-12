import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { EventCategory } from '../domain/event';

/**
 * Optional: adds a few sample events so the app has something to show.
 * Dates are relative to today, so the events are always upcoming. Safe to run more than once.
 *
 *   npm run seed:events
 */
interface SampleEvent {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  daysFromToday: number;
  hour: number;
  priceRupees: number;
  seats: number;
}

const SAMPLE_EVENTS: SampleEvent[] = [
  { code: 'INDIE-01', name: 'Indie Music Night', venue: 'Town Hall, Ahmedabad', category: 'concert', daysFromToday: 5, hour: 19, priceRupees: 499, seats: 120 },
  { code: 'DEVCON-27', name: 'Developer Conference 2027', venue: 'Expo Centre, Gandhinagar', category: 'conference', daysFromToday: 21, hour: 9, priceRupees: 2500, seats: 300 },
  { code: 'T20-FINAL', name: 'City League T20 Final', venue: 'Riverfront Stadium', category: 'sports', daysFromToday: 12, hour: 18, priceRupees: 1200, seats: 8 },
  { code: 'PLAY-HAM', name: 'Hamlet - A Modern Retelling', venue: 'Natarani Amphitheatre', category: 'theatre', daysFromToday: 9, hour: 20, priceRupees: 350, seats: 60 },
  { code: 'JAZZ-SUN', name: 'Sunday Jazz Brunch', venue: 'The Blue Room', category: 'concert', daysFromToday: 2, hour: 11, priceRupees: 799, seats: 0 },
  { code: 'AI-SUMMIT', name: 'Applied AI Summit', venue: 'Convention Hall, Pune', category: 'conference', daysFromToday: 40, hour: 10, priceRupees: 3999, seats: 150 },
  { code: 'MARATHON', name: 'Sabarmati Half Marathon', venue: 'Riverfront Promenade', category: 'sports', daysFromToday: 30, hour: 6, priceRupees: 600, seats: 500 },
  { code: 'COMEDY-01', name: 'Stand-up Comedy Evening', venue: 'Town Hall, Ahmedabad', category: 'theatre', daysFromToday: 16, hour: 21, priceRupees: 450, seats: 90 },
];

function startDate(daysFromToday: number, hour: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  date.setHours(hour, 0, 0, 0);
  return date;
}

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    for (const sample of SAMPLE_EVENTS) {
      const data = {
        name: sample.name,
        venue: sample.venue,
        category: sample.category,
        startsAt: startDate(sample.daysFromToday, sample.hour),
        ticketPricePaise: sample.priceRupees * 100,
      };
      await prisma.event.upsert({
        where: { code: sample.code },
        update: data,
        create: { code: sample.code, seatsAvailable: sample.seats, ...data },
      });
    }
    console.log(`${SAMPLE_EVENTS.length} sample events are ready.`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
