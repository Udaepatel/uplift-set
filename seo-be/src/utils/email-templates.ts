import Handlebars from "handlebars";

/**
 * Email templates for guest posting
 */

export interface PitchEmailData {
  publisherName: string;
  publisherContactName?: string;
  publisherWebsite: string;
  userName: string;
  userBusinessName: string;
  userBusinessWebsite?: string;
  blogTitle: string;
  proposedTopic?: string;
  blogExcerpt?: string;
  blogUrl?: string;
  submissionGuidelines?: string;
  personalization?: string; // AI-generated personalization
}

/**
 * Generate HTML pitch email template
 */
export function generatePitchEmailHTML(data: PitchEmailData): string {
  const template = Handlebars.compile(`
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Guest Post Pitch</title>
</head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
    <h1 style="color: #2c3e50; margin-top: 0;">Guest Post Pitch</h1>
  </div>

  <div style="margin-bottom: 20px;">
    <p>Hello {{#if publisherContactName}}{{publisherContactName}}{{else}}{{publisherName}} Team{{/if}},</p>
    
    {{#if personalization}}
    <p style="background-color: #e8f4f8; padding: 15px; border-left: 4px solid #3498db; margin: 20px 0;">
      {{personalization}}
    </p>
    {{/if}}

    <p>I hope this email finds you well. I'm reaching out because I believe my content would be a great fit for {{publisherName}}.</p>

    <h2 style="color: #2c3e50; margin-top: 30px;">Proposed Article</h2>
    <p><strong>Title:</strong> {{blogTitle}}</p>
    
    {{#if proposedTopic}}
    <p><strong>Topic:</strong> {{proposedTopic}}</p>
    {{/if}}

    {{#if blogExcerpt}}
    <div style="background-color: #f8f9fa; padding: 15px; border-radius: 4px; margin: 15px 0;">
      <p style="margin: 0; font-style: italic;">{{blogExcerpt}}</p>
    </div>
    {{/if}}

    {{#if blogUrl}}
    <p><a href="{{blogUrl}}" style="color: #3498db; text-decoration: none;">View full article →</a></p>
    {{/if}}

    <h2 style="color: #2c3e50; margin-top: 30px;">About Me</h2>
    <p>I'm {{userName}}, and I work with {{userBusinessName}}.</p>
    
    {{#if userBusinessWebsite}}
    <p>You can learn more about us at: <a href="{{userBusinessWebsite}}" style="color: #3498db;">{{userBusinessWebsite}}</a></p>
    {{/if}}

    {{#if submissionGuidelines}}
    <h2 style="color: #2c3e50; margin-top: 30px;">Compliance</h2>
    <p>I've reviewed your submission guidelines and ensured this content meets all requirements:</p>
    <div style="background-color: #f8f9fa; padding: 15px; border-radius: 4px; margin: 15px 0;">
      <p style="margin: 0; white-space: pre-wrap;">{{submissionGuidelines}}</p>
    </div>
    {{/if}}

    <p style="margin-top: 30px;">I'd love to contribute this article to {{publisherName}} and would be happy to make any adjustments you might suggest.</p>

    <p>Thank you for your time and consideration.</p>

    <p>Best regards,<br>
    {{userName}}<br>
    {{#if userBusinessWebsite}}{{userBusinessName}}<br>{{/if}}
    {{#if userBusinessWebsite}}{{userBusinessWebsite}}{{/if}}</p>
  </div>

  <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666;">
    <p>This email was sent via SEO Tool guest posting automation.</p>
  </div>
</body>
</html>
  `);

  return template(data);
}

/**
 * Generate plain text pitch email
 */
export function generatePitchEmailText(data: PitchEmailData): string {
  const template = Handlebars.compile(`
Guest Post Pitch

Hello {{#if publisherContactName}}{{publisherContactName}}{{else}}{{publisherName}} Team{{/if}},

{{#if personalization}}
{{personalization}}

{{/if}}
I hope this email finds you well. I'm reaching out because I believe my content would be a great fit for {{publisherName}}.

PROPOSED ARTICLE

Title: {{blogTitle}}

{{#if proposedTopic}}
Topic: {{proposedTopic}}

{{/if}}
{{#if blogExcerpt}}
{{blogExcerpt}}

{{/if}}
{{#if blogUrl}}
View full article: {{blogUrl}}

{{/if}}
ABOUT ME

I'm {{userName}}, and I work with {{userBusinessName}}.

{{#if userBusinessWebsite}}
Learn more: {{userBusinessWebsite}}

{{/if}}
{{#if submissionGuidelines}}
SUBMISSION GUIDELINES COMPLIANCE

I've reviewed your submission guidelines and ensured this content meets all requirements:

{{submissionGuidelines}}

{{/if}}
I'd love to contribute this article to {{publisherName}} and would be happy to make any adjustments you might suggest.

Thank you for your time and consideration.

Best regards,
{{userName}}
{{#if userBusinessWebsite}}{{userBusinessName}}
{{userBusinessWebsite}}{{/if}}
  `);

  return template(data).trim();
}

/**
 * Generate email subject line
 */
export function generatePitchEmailSubject(data: PitchEmailData): string {
  // Default subject, can be customized
  return `Guest Post Pitch: ${data.blogTitle}`;
}

