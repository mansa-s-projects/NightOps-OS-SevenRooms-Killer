import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ============================================================
// GET /api/notifications/templates?organization_id=xxx&venue_id=xxx
//
// Lists notification templates for an organization/venue.
// Query params:
//   organization_id (required)
//   venue_id (optional — omit for org-wide templates)
//   channel (optional — email|sms|whatsapp)
//   message_type (optional)
//   active_only (default true)
// ============================================================
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const organizationId = searchParams.get("organization_id");
    const venueId = searchParams.get("venue_id");
    const channel = searchParams.get("channel");
    const messageType = searchParams.get("message_type");
    const activeOnly = searchParams.get("active_only") !== "false";

    if (!organizationId) {
      return NextResponse.json(
        { error: "organization_id query parameter is required" },
        { status: 400 }
      );
    }

    const supabase = createServiceRoleClient();

    let query = (supabase
      .from("notification_templates")
      .select("*")
      .eq("organization_id", organizationId) as any);

    if (venueId) {
      query = query.eq("venue_id", venueId);
    } else {
      query = query.is("venue_id", null);
    }

    if (channel) {
      query = query.eq("channel", channel);
    }

    if (messageType) {
      query = query.eq("message_type", messageType);
    }

    if (activeOnly) {
      query = query.eq("active", true);
    }

    query = query.order("message_type", { ascending: true }).order("channel", { ascending: true });

    const { data, error } = (await query) as any;

    if (error) {
      console.error("[GET /api/notifications/templates] Query error:", error);
      return NextResponse.json(
        { error: error.message ?? "Failed to fetch templates" },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true, templates: data ?? [] });
  } catch (err) {
    console.error("[GET /api/notifications/templates] Error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// ============================================================
// POST /api/notifications/templates
//
// Creates or updates a notification template.
// Body:
//   {
//     organization_id: string (required)
//     venue_id?: string
//     message_type: string (required — one of the enum values)
//     channel: "email" | "sms" | "whatsapp" (required)
//     subject_template?: string (email only)
//     body_template: string (required)
//     language: "en" | "ar" (default "en")
//     provider_template_id?: string (for provider-managed templates)
//     active: boolean (default true)
//   }
//
// If a template with the same (organization_id, venue_id, message_type, channel, language)
// already exists, it will be updated instead.
// ============================================================
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      organization_id: orgId,
      venue_id: venueId,
      message_type: messageType,
      channel,
      subject_template: subjectTemplate,
      body_template: bodyTemplate,
      language,
      provider_template_id: providerTemplateId,
      active,
    } = body;

    // Validate required fields
    if (!orgId) {
      return NextResponse.json({ error: "organization_id is required" }, { status: 400 });
    }
    if (!messageType) {
      return NextResponse.json({ error: "message_type is required" }, { status: 400 });
    }
    if (!channel) {
      return NextResponse.json({ error: "channel is required" }, { status: 400 });
    }
    if (!["email", "sms", "whatsapp"].includes(channel)) {
      return NextResponse.json(
        { error: "channel must be email, sms, or whatsapp" },
        { status: 400 }
      );
    }
    if (!bodyTemplate) {
      return NextResponse.json({ error: "body_template is required" }, { status: 400 });
    }
    if (language && !["en", "ar"].includes(language)) {
      return NextResponse.json({ error: "language must be en or ar" }, { status: 400 });
    }

    const supabase = createServiceRoleClient();

    // Upsert: check for existing template with same unique constraint
    const { data: existing } = (await supabase
      .from("notification_templates")
      .select("id")
      .eq("organization_id", orgId)
      .eq("venue_id", venueId ?? "__none__")
      .eq("message_type", messageType)
      .eq("channel", channel)
      .eq("language", language ?? "en")
      .maybeSingle()) as any;

    const templateData = {
      organization_id: orgId,
      venue_id: venueId ?? null,
      message_type: messageType,
      channel,
      subject_template: subjectTemplate ?? null,
      body_template: bodyTemplate,
      language: language ?? "en",
      provider_template_id: providerTemplateId ?? null,
      active: active !== false,
      updated_at: new Date().toISOString(),
    };

    let result;

    if (existing) {
      // Update existing
      const { data, error } = (await supabase
        .from("notification_templates")
        .update(templateData as any)
        .eq("id", existing.id)
        .select("*")
        .single()) as any;

      if (error) {
        console.error("[POST /api/notifications/templates] Update error:", error);
        return NextResponse.json(
          { error: error.message ?? "Failed to update template" },
          { status: 502 }
        );
      }
      result = data;
    } else {
      // Create new
      const { data, error } = (await supabase
        .from("notification_templates")
        .insert({ ...templateData, created_at: new Date().toISOString() } as any)
        .select("*")
        .single()) as any;

      if (error) {
        console.error("[POST /api/notifications/templates] Insert error:", error);
        return NextResponse.json(
          { error: error.message ?? "Failed to create template" },
          { status: 502 }
        );
      }
      result = data;
    }

    return NextResponse.json({ ok: true, template: result });
  } catch (err) {
    console.error("[POST /api/notifications/templates] Error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// ============================================================
// DELETE /api/notifications/templates?id=xxx&organization_id=xxx
//
// Deletes a notification template by id.
// ============================================================
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const organizationId = searchParams.get("organization_id");

    if (!id) {
      return NextResponse.json({ error: "id query parameter is required" }, { status: 400 });
    }

    const supabase = createServiceRoleClient();

    let query = (supabase.from("notification_templates").delete() as any).eq("id", id) as any;

    // If organization_id provided, scope the delete for safety
    if (organizationId) {
      query = query.eq("organization_id", organizationId);
    }

    const { error } = await query;

    if (error) {
      console.error("[DELETE /api/notifications/templates] Error:", error);
      return NextResponse.json(
        { error: error.message ?? "Failed to delete template" },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true, deleted: true });
  } catch (err) {
    console.error("[DELETE /api/notifications/templates] Error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}