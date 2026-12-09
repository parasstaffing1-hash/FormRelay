export type IntegrationProvider =
  | "webhook"
  | "slack"
  | "discord"
  | "airtable"
  | "google_sheets"
  | "hubspot"
  | "salesforce"
  | "calcom";

export type IntegrationConfig = {
  provider: IntegrationProvider;
  url: string;
  token?: string;
  mapping?: Record<string, string>;
};

function valueAt(data: Record<string, string>, path: string): string {
  if (path.startsWith("literal:")) return path.slice(8);
  return data[path] ?? "";
}

function mappedFields(config: IntegrationConfig, data: Record<string, string>): Record<string, string> {
  if (config.mapping && Object.keys(config.mapping).length > 0) {
    return Object.fromEntries(
      Object.entries(config.mapping).map(([destination, source]) => [destination, valueAt(data, source)])
    );
  }
  return Object.fromEntries(Object.entries(data).filter(([k]) => !k.startsWith("_")));
}

export function mapIntegrationPayload(
  config: IntegrationConfig,
  data: Record<string, string>,
  form: { id: string; name: string }
): Record<string, unknown> {
  const fields = mappedFields(config, data);

  if (config.provider === "slack") {
    const scoreBadge = data._icp_score ? ` | ICP ${data._icp_score}/100 (${data._ai_intent || "lead"})` : "";
    const summaryLine = data._ai_summary ? `\n_${data._ai_summary}_\n` : "\n";
    const fieldLines = Object.entries(fields)
      .map(([key, value]) => `*${key}:* ${String(value)}`)
      .join("\n");
    return {
      text: `New submission to ${form.name}${scoreBadge}`,
      blocks: [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: `*New submission to ${form.name}*${scoreBadge}${summaryLine}${fieldLines}`,
          },
        },
      ],
    };
  }

  if (config.provider === "discord") {
    return {
      content: `New submission to ${form.name}\n${Object.entries(fields)
        .map(([key, value]) => `**${key}:** ${String(value)}`)
        .join("\n")}`,
    };
  }

  if (config.provider === "hubspot") {
    const email = fields.email || data.email || data._replyto || "";
    const fullName = fields.name || data.name || "";
    const [firstname = "", ...rest] = fullName.trim().split(/\s+/);
    const lastname = rest.join(" ");
    return {
      properties: {
        email,
        ...(firstname ? { firstname } : {}),
        ...(lastname ? { lastname } : {}),
        ...(fields.company || data._company_name ? { company: fields.company || data._company_name } : {}),
        ...(fields.phone ? { phone: fields.phone } : {}),
        hs_lead_status: Number(data._icp_score ?? 0) >= 70 ? "OPEN_DEAL" : "NEW",
        ...fields,
      },
    };
  }

  if (config.provider === "salesforce") {
    const fullName = fields.name || data.name || "Inbound Lead";
    const parts = fullName.trim().split(/\s+/);
    const lastName = parts.length > 1 ? parts[parts.length - 1] : fullName;
    const firstName = parts.length > 1 ? parts.slice(0, -1).join(" ") : "";
    return {
      FirstName: firstName,
      LastName: lastName,
      Email: fields.email || data.email || data._replyto || "",
      Company: fields.company || data._company_name || "Unknown",
      LeadSource: `FormRelay:${form.name}`,
      Description: data._ai_summary || fields.message || "",
      ...fields,
    };
  }

  if (config.provider === "calcom") {
    return {
      event: "lead.booking_handoff",
      form,
      attendee: {
        name: fields.name || data.name || "",
        email: fields.email || data.email || data._replyto || "",
      },
      metadata: {
        icp_score: data._icp_score ?? "",
        intent: data._ai_intent ?? "",
        ...fields,
      },
    };
  }

  return { event: "submission.created", form, data: fields };
}

export async function deliverIntegration(
  config: IntegrationConfig,
  data: Record<string, string>,
  form: { id: string; name: string }
): Promise<string> {
  if (!/^https?:\/\//i.test(config.url)) throw new Error("integration URL is invalid");
  const headers: Record<string, string> = {
    "content-type": "application/json",
    "X-FormRelay-Integration": config.provider,
  };
  if (config.token) {
    headers.Authorization = `Bearer ${config.token}`;
  }
  const response = await fetch(config.url, {
    method: "POST",
    headers,
    body: JSON.stringify(mapIntegrationPayload(config, data, form)),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`${config.provider} integration HTTP ${response.status}`);
  return `${config.provider} integration delivered`;
}
