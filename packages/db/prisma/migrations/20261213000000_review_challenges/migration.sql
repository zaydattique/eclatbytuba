CREATE TABLE "review_challenges" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "codeHash" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "review_challenges_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "review_challenges_status_createdAt_idx" ON "review_challenges"("status", "createdAt");
CREATE INDEX "review_challenges_orderId_productId_createdAt_idx" ON "review_challenges"("orderId", "productId", "createdAt");
ALTER TABLE "review_challenges" ADD CONSTRAINT "review_challenges_productId_fkey" FOREIGN KEY ("productId") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "review_challenges" ADD CONSTRAINT "review_challenges_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
