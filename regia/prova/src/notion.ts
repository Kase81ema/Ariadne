// Unico punto del codice che parla con Notion. Sola lettura.
import { Client, isFullPage } from "@notionhq/client";
import type { PageObjectResponse, QueryDataSourceParameters } from "@notionhq/client";

let client: Client | undefined;

export function notion(): Client {
  if (!client) {
    // In questo ambiente il token lo inserisce il proxy di rete: il valore locale è un segnaposto.
    const auth = process.env.NOTION_TOKEN ?? "proxy-injected";
    client = new Client({ auth, retry: { maxRetries: 4 } });
  }
  return client;
}

export type Valore = string | number | boolean | string[] | null;
export type Record_ = { id: string; url: string; ultimaModifica: string; campi: Record<string, Valore> };

/** Converte una proprietà Notion in un valore semplice, leggibile dal modello e dai controlli. */
export function valoreDi(prop: PageObjectResponse["properties"][string]): Valore {
  switch (prop.type) {
    case "title":
      return prop.title.map((t) => t.plain_text).join("") || null;
    case "rich_text":
      return prop.rich_text.map((t) => t.plain_text).join("") || null;
    case "number":
      return prop.number;
    case "checkbox":
      return prop.checkbox;
    case "select":
      return prop.select?.name ?? null;
    case "status":
      return prop.status?.name ?? null;
    case "multi_select":
      return prop.multi_select.map((o) => o.name);
    case "date":
      if (!prop.date) return null;
      return prop.date.end ? `${prop.date.start} → ${prop.date.end}` : prop.date.start;
    case "url":
      return prop.url;
    case "relation":
      return prop.relation.map((r) => r.id);
    case "last_edited_time":
      return prop.last_edited_time;
    case "created_time":
      return prop.created_time;
    case "formula": {
      const f = prop.formula;
      if (f.type === "string") return f.string;
      if (f.type === "number") return f.number;
      if (f.type === "boolean") return f.boolean;
      if (f.type === "date") return f.date?.start ?? null;
      return null;
    }
    default:
      // Campi non gestiti (persone, file, rollup…) restano fuori: meglio un dato in meno che uno sbagliato.
      return null;
  }
}

function inRecord(p: PageObjectResponse, campiAmmessi?: readonly string[]): Record_ {
  const campi: Record<string, Valore> = {};
  for (const [nome, prop] of Object.entries(p.properties)) {
    if (campiAmmessi && !campiAmmessi.includes(nome)) continue;
    campi[nome] = valoreDi(prop);
  }
  return { id: p.id, url: p.url, ultimaModifica: p.last_edited_time, campi };
}

/** Legge un record; `campiAmmessi` è l'elenco esplicito dei campi che possono uscire da qui. */
export async function leggiRecord(pageId: string, campiAmmessi: readonly string[]): Promise<Record_> {
  const p = await notion().pages.retrieve({ page_id: pageId });
  if (!isFullPage(p)) throw new Error(`Record ${pageId} non leggibile per intero`);
  return inRecord(p, campiAmmessi);
}

export async function interroga(
  dataSourceId: string,
  opzioni: Pick<QueryDataSourceParameters, "filter" | "sorts">,
  limite: number,
  campiAmmessi?: readonly string[],
): Promise<Record_[]> {
  const out: Record_[] = [];
  let cursore: string | undefined;
  do {
    const r = await notion().dataSources.query({
      data_source_id: dataSourceId,
      ...opzioni,
      start_cursor: cursore,
      page_size: Math.min(100, limite - out.length),
    });
    for (const p of r.results) if (isFullPage(p)) out.push(inRecord(p, campiAmmessi));
    cursore = r.has_more ? (r.next_cursor ?? undefined) : undefined;
  } while (cursore && out.length < limite);
  return out;
}

/** Corpo di una pagina in Markdown. */
export async function testoPagina(pageId: string): Promise<string> {
  const r = await notion().pages.retrieveMarkdown({ page_id: pageId });
  return r.markdown;
}
