import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { db } from './config/firebase.js';
import { createChildController } from './controllers/childController.js';
import { createContactController } from './controllers/contactController.js';
import { createJourneyController } from './controllers/journeyController.js';
import { createPlaceController } from './controllers/placeController.js';
import { PostcodesIoLookup } from './integrations/geocoding/PostcodeLookup.js';
import { MockTransportProvider } from './integrations/transport/MockTransportProvider.js';
import { OtpTransportProvider } from './integrations/transport/OtpTransportProvider.js';
import { errorHandler, requireAuth } from './middleware/auth.js';
import { FirestoreChildRepository } from './repositories/FirestoreChildRepository.js';
import { childrenRouter } from './routes/children.js';
import { healthRouter } from './routes/health.js';
import { journeySearchRouter, journeysRouter } from './routes/journeys.js';
import { meRouter } from './routes/me.js';
import { pairingRouter } from './routes/pairing.js';
import { ChildService } from './services/ChildService.js';
import { ContactService } from './services/ContactService.js';
import { JourneyService } from './services/JourneyService.js';
import { PlaceService } from './services/PlaceService.js';

export function createApp() {
  const repo = new FirestoreChildRepository(db);
  const children = new ChildService(repo);
  const places = new PlaceService(repo, children, new PostcodesIoLookup());
  const contacts = new ContactService(repo, children);
  // Real timetables from OpenTripPlanner, falling back to a sample journey (ADR-0002).
  const journeys = new JourneyService(new OtpTransportProvider(env.otpUrl), new MockTransportProvider(), children);
  const childController = createChildController(children);
  const journeyController = createJourneyController(journeys);

  const app = express();
  app.use(cors());
  app.use(express.json());

  app.use('/health', healthRouter);
  app.use('/journeys', journeySearchRouter(journeyController));

  // Everything below needs a valid Firebase ID token (ADR-0003).
  app.use(requireAuth);
  app.use('/me', meRouter(childController));
  app.use('/children', childrenRouter(childController, createPlaceController(places), createContactController(contacts)));
  app.use('/pairing', pairingRouter(childController));
  app.use('/journeys', journeysRouter(journeyController));

  app.use(errorHandler);
  return app;
}
