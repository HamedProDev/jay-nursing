import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface NotificationRequest {
  type: "new_message" | "course_update";
  recipientEmail: string;
  recipientName?: string;
  senderName?: string;
  courseTitle?: string;
  messagePreview?: string;
}

const handler = async (req: Request): Promise<Response> => {
  console.log("Received notification request");
  
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { type, recipientEmail, recipientName, senderName, courseTitle, messagePreview }: NotificationRequest = await req.json();

    console.log(`Processing ${type} notification for ${recipientEmail}`);

    let subject = "";
    let html = "";

    if (type === "new_message") {
      subject = `New message from ${senderName || "Someone"}`;
      html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #E63946;">New Message Received</h2>
          <p>Hi ${recipientName || "there"},</p>
          <p><strong>${senderName || "Someone"}</strong> sent you a new message:</p>
          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 0; color: #333;">${messagePreview || "You have a new message"}</p>
          </div>
          <p>Log in to view the full conversation.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
          <p style="color: #888; font-size: 12px;">Nursing E-Learning Platform</p>
        </div>
      `;
    } else if (type === "course_update") {
      subject = `Course Update: ${courseTitle || "New content available"}`;
      html = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #E63946;">Course Update</h2>
          <p>Hi ${recipientName || "there"},</p>
          <p>There's an update to a course you're enrolled in:</p>
          <div style="background-color: #f5f5f5; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin: 0 0 10px; color: #333;">${courseTitle || "Course"}</h3>
            <p style="margin: 0; color: #666;">New content or materials have been added. Log in to continue learning!</p>
          </div>
          <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
          <p style="color: #888; font-size: 12px;">Nursing E-Learning Platform</p>
        </div>
      `;
    }

    const emailResponse = await resend.emails.send({
      from: "Nursing E-Learning <onboarding@resend.dev>",
      to: [recipientEmail],
      subject,
      html,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(JSON.stringify(emailResponse), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error in send-notification function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
