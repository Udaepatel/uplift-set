-- CreateIndex
CREATE INDEX "GuestPostSubmission_emailSentAt_idx" ON "GuestPostSubmission"("emailSentAt");

-- CreateIndex
CREATE INDEX "GuestPostSubmission_emailRepliedAt_idx" ON "GuestPostSubmission"("emailRepliedAt");

-- CreateIndex
CREATE INDEX "GuestPostSubmission_status_emailSentAt_idx" ON "GuestPostSubmission"("status", "emailSentAt");

-- CreateIndex
CREATE INDEX "GuestPostSubmission_status_emailRepliedAt_idx" ON "GuestPostSubmission"("status", "emailRepliedAt");
