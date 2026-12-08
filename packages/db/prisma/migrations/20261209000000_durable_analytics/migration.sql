CREATE TABLE "analytics_events" ("id" TEXT NOT NULL,"type" TEXT NOT NULL,"sessionId" TEXT NOT NULL,"path" TEXT NOT NULL,"source" TEXT,"medium" TEXT,"campaign" TEXT,"device" TEXT,"durationMs" INTEGER,"engaged" BOOLEAN NOT NULL DEFAULT false,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,CONSTRAINT "analytics_events_pkey" PRIMARY KEY ("id"));
CREATE INDEX "analytics_events_createdAt_idx" ON "analytics_events"("createdAt");
CREATE INDEX "analytics_events_type_createdAt_idx" ON "analytics_events"("type","createdAt");
