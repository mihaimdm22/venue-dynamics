import { createInsertSchema, createSelectSchema } from "drizzle-zod";

import { bookingLines, bookings, classes, items } from "./schema";

/** Zod schemas derived from the Drizzle tables — validate DB I/O at the edge. */
export const insertClassSchema = createInsertSchema(classes);
export const selectClassSchema = createSelectSchema(classes);
export const insertBookingSchema = createInsertSchema(bookings);
export const selectBookingSchema = createSelectSchema(bookings);
export const insertBookingLineSchema = createInsertSchema(bookingLines);
export const insertItemSchema = createInsertSchema(items);
export const selectItemSchema = createSelectSchema(items);
