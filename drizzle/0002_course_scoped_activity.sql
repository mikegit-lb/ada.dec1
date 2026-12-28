DROP INDEX "attempt_events_student_client_event_idx";--> statement-breakpoint
ALTER TABLE "topic_progress" DROP CONSTRAINT "topic_progress_student_id_topic_type_topic_id_pk";--> statement-breakpoint
ALTER TABLE "vocab_srs" DROP CONSTRAINT "vocab_srs_student_id_word_id_pk";--> statement-breakpoint
ALTER TABLE "assignments" ADD COLUMN "course_id" text DEFAULT 'luna-a1-a2' NOT NULL;--> statement-breakpoint
ALTER TABLE "attempt_events" ADD COLUMN "course_id" text DEFAULT 'luna-a1-a2' NOT NULL;--> statement-breakpoint
ALTER TABLE "reading_reflections" ADD COLUMN "course_id" text DEFAULT 'luna-a1-a2' NOT NULL;--> statement-breakpoint
ALTER TABLE "speaking_recordings" ADD COLUMN "course_id" text DEFAULT 'luna-a1-a2' NOT NULL;--> statement-breakpoint
ALTER TABLE "topic_progress" ADD COLUMN "course_id" text DEFAULT 'luna-a1-a2' NOT NULL;--> statement-breakpoint
ALTER TABLE "vocab_srs" ADD COLUMN "course_id" text DEFAULT 'luna-a1-a2' NOT NULL;--> statement-breakpoint
ALTER TABLE "topic_progress" ADD CONSTRAINT "topic_progress_student_id_course_id_topic_type_topic_id_pk" PRIMARY KEY("student_id","course_id","topic_type","topic_id");--> statement-breakpoint
ALTER TABLE "vocab_srs" ADD CONSTRAINT "vocab_srs_student_id_course_id_word_id_pk" PRIMARY KEY("student_id","course_id","word_id");--> statement-breakpoint
CREATE UNIQUE INDEX "attempt_events_student_client_event_idx" ON "attempt_events" USING btree ("student_id","course_id","client_event_id");
