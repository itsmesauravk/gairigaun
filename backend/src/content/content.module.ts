import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import {
  AdminEventsController,
  AdminGalleryCategoriesController,
  AdminGalleryController,
  AdminJournalController,
  EventsController,
  GalleryController,
  JournalController,
} from './content.controller';
import { EventsService } from './events.service';
import { GalleryService } from './gallery.service';
import { JournalService } from './journal.service';

@Module({
  imports: [AuthModule],
  controllers: [
    EventsController,
    GalleryController,
    JournalController,
    AdminEventsController,
    AdminGalleryController,
    AdminGalleryCategoriesController,
    AdminJournalController,
  ],
  providers: [EventsService, GalleryService, JournalService],
  exports: [EventsService, GalleryService, JournalService],
})
export class ContentModule {}
