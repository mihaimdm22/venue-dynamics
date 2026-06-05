import { createInsertSchema, createSelectSchema } from "drizzle-zod";

import { bookings, classes } from "./schema";

/** Zod schemas derived from the Drizzle tables — validate DB I/O at the edge. */
export const insertClassSchema = createInsertSchema(classes);
export const selectClassSchema = createSelectSchema(classes);
export const insertBookingSchema = createInsertSchema(bookings);
export const selectBookingSchema = createSelectSchema(bookings);
