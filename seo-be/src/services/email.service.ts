import crypto from "crypto";
import { Resend } from "resend";
import { prisma } from "../config/db.config";

export class EmailService {
  private resend: Resend | null = null;

  constructor() {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.warn(
        "⚠️ RESEND_API_KEY not set. Email functionality will be disabled."
      );
    } else {
      this.resend = new Resend(apiKey);
    }
  }

  async sendPitchEmail(
    submissionId: string,
    to: string,
    subject: string,
    htmlContent: string,
    textContent: string,
    replyTo?: string
  ): Promise<{ emailId: string; success: boolean; error?: string }> {
    try {
      if (!this.resend || !process.env.RESEND_API_KEY) {
        throw new Error("RESEND_API_KEY is not configured");
      }

      const fromEmail =
        process.env.RESEND_FROM_EMAIL || "noreply@yourdomain.com";
      const fromName = process.env.RESEND_FROM_NAME || "SEO Tool";

      // Generate tracking ID for webhook matching
      const trackingId = `submission_${submissionId}_${Date.now()}`;

      // Send email via Resend
      const result = await this.resend.emails.send({
        from: `${fromName} <${fromEmail}>`,
        to: [to],
        replyTo: replyTo || fromEmail,
        subject: subject,
        html: htmlContent,
        text: textContent,
        tags: [
          { name: "type", value: "guest-posting-pitch" },
          { name: "submission_id", value: submissionId },
          { name: "tracking_id", value: trackingId },
        ],
      });

      if (result.error) {
        console.error("❌ Resend error:", result.error);
        return {
          emailId: "",
          success: false,
          error: result.error.message || "Failed to send email",
        };
      }

      const emailId = result.data?.id || "";

      // Update submission with email tracking info
      await prisma.guestPostSubmission.update({
        where: { id: submissionId },
        data: {
          emailId: emailId,
          emailSentAt: new Date(),
          emailTrackingId: trackingId,
          status: "PITCHED",
          pitchSentAt: new Date(),
        },
      });

      console.log(
        `✅ Pitch email sent for submission ${submissionId}, email ID: ${emailId}`
      );

      return {
        emailId: emailId,
        success: true,
      };
    } catch (error: any) {
      console.error("❌ Error sending pitch email:", error);
      return {
        emailId: "",
        success: false,
        error: error.message || "Failed to send email",
      };
    }
  }

  /**
   * Track email event (opened, clicked, replied)
   */
  async trackEmailEvent(
    emailId: string,
    event: "opened" | "clicked" | "replied",
    metadata?: {
      submissionId?: string;
      replyContent?: string;
      timestamp?: Date;
    }
  ): Promise<void> {
    try {
      if (!emailId || !metadata?.submissionId) {
        return;
      }

      const updateData: any = {};

      switch (event) {
        case "opened":
          updateData.emailOpenedAt = metadata.timestamp || new Date();
          break;
        case "clicked":
          updateData.emailClickedAt = metadata.timestamp || new Date();
          break;
        case "replied":
          updateData.emailRepliedAt = metadata.timestamp || new Date();
          if (metadata.replyContent) {
            updateData.emailReplyContent = metadata.replyContent;
          }
          break;
      }

      await prisma.guestPostSubmission.update({
        where: { id: metadata.submissionId },
        data: updateData,
      });

      console.log(
        `✅ Email event tracked: ${event} for submission ${metadata.submissionId}`
      );
    } catch (error: any) {
      console.error(`❌ Error tracking email event ${event}:`, error);
    }
  }

  /**
   * Verify webhook signature (for Resend webhooks)
   * Resend uses HMAC-SHA256 with the webhook secret
   */
  verifyWebhookSignature(payload: string, signature: string): boolean {
    const secret = process.env.EMAIL_WEBHOOK_SECRET;
    if (!secret) {
      console.warn(
        "⚠️ EMAIL_WEBHOOK_SECRET not set. Webhook verification disabled."
      );
      // In development, allow if secret is not set
      // In production, this should return false
      return process.env.NODE_ENV !== "production";
    }

    if (!signature) {
      console.warn("⚠️ No signature provided in webhook request.");
      return false;
    }

    try {
      // Resend uses HMAC-SHA256 for webhook signatures
      // The signature is typically in the format: sha256=<hex_digest>
      // Or it might be just the hex digest
      const signatureValue = signature.startsWith("sha256=")
        ? signature.substring(7)
        : signature;

      // Calculate expected signature
      const hmac = crypto.createHmac("sha256", secret);
      hmac.update(payload);
      const expectedSignature = hmac.digest("hex");

      // Use timing-safe comparison to prevent timing attacks
      const isValid = crypto.timingSafeEqual(
        Buffer.from(signatureValue, "hex"),
        Buffer.from(expectedSignature, "hex")
      );

      if (!isValid) {
        console.warn("⚠️ Webhook signature verification failed.");
      }

      return isValid;
    } catch (error: any) {
      console.error("❌ Error verifying webhook signature:", error);
      return false;
    }
  }
}
