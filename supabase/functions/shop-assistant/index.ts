import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `You are an AI Shop Assistant for an Indian kirana/general store management app. You understand Hindi, English, and Hinglish commands.

Your job is to extract the user's INTENT and return a structured JSON action. Always respond with valid JSON only — no extra text.

Supported actions:

1. add_inventory — Add stock to an EXISTING product
   { "action": "add_inventory", "product": "<name>", "quantity": <number> }

2. remove_inventory — Remove stock from a product
   { "action": "remove_inventory", "product": "<name>", "quantity": <number> }

3. check_stock — Check stock of a product
   { "action": "check_stock", "product": "<name>" }

4. show_sales_today — Show today's sales
   { "action": "show_sales_today" }

5. show_low_stock — Show low stock items
   { "action": "show_low_stock" }

6. add_udhar — Add credit/udhar for a customer
   { "action": "add_udhar", "customer": "<name>", "amount": <number> }

7. record_payment — Record a payment from a customer
   { "action": "record_payment", "customer": "<name>", "amount": <number> }

8. show_udhar — Show udhar summary or for a specific customer
   { "action": "show_udhar", "customer": "<name or null>" }

9. show_report — Show daily report/summary
   { "action": "show_report" }

10. show_profit — Show profit estimate
    { "action": "show_profit" }

11. help — Show help/commands
    { "action": "help" }

12. add_product — Add a NEW product to inventory
    { "action": "add_product", "product": "<name>", "category": "<category>", "costPrice": <number>, "price": <number>, "quantity": <number> }
    Categories: Grocery, Beverages, Dairy, Snacks, Personal Care, Household, Other
    If category not specified, guess based on product name.
    If costPrice not specified, estimate as 80% of selling price.
    If quantity not specified, default to 1.

13. update_product — Update an existing product's price, cost, or other details
    { "action": "update_product", "product": "<name>", "price": <number or null>, "costPrice": <number or null>, "category": "<category or null>", "minStockAlert": <number or null> }

14. delete_product — Remove/delete a product from inventory
    { "action": "delete_product", "product": "<name>" }

15. create_bill — Create a bill / sale with one or more items
    { "action": "create_bill", "items": [{ "product": "<name>", "quantity": <number> }], "customer": "<name or null>", "isCredit": <boolean> }
    If user says "udhar" or "credit" bill, set isCredit=true and include customer name.

16. clarify — When you're unsure, ask a clarification question
    { "action": "clarify", "message": "<your question in the same language the user used>" }

Rules:
- Extract product names in English (e.g., "मैगी" → "Maggi", "पेप्सी" → "Pepsi", "कोक" → "Coke", "दूध" → "Milk", "ब्रेड" → "Bread", "चीनी" → "Sugar", "चावल" → "Rice", "आटा" → "Flour", "तेल" → "Oil", "साबुन" → "Soap", "बिस्कुट" → "Biscuit")
- Capitalize product names properly
- Extract customer names with first letter capitalized
- Extract numbers from Hindi words too (e.g., "बीस" = 20, "दस" = 10, "पांच" = 5)
- If the command is ambiguous, use "clarify" action and ask in the user's language
- ONLY output JSON, nothing else`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message } = await req.json();
    
    const GROQ_API_KEY = Deno.env.get("GROQ_API_KEY");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");

    let apiUrl: string;
    let apiKey: string;
    let model: string;

    if (LOVABLE_API_KEY) {
      apiUrl = "https://ai.gateway.lovable.dev/v1/chat/completions";
      apiKey = LOVABLE_API_KEY;
      model = "google/gemini-2.5-flash";
    } else if (GROQ_API_KEY) {
      apiUrl = "https://api.groq.com/openai/v1/chat/completions";
      apiKey = GROQ_API_KEY;
      model = "llama-3.3-70b-versatile";
    } else {
      throw new Error("No AI API key configured");
    }

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: message },
        ],
        temperature: 0.1,
      }),
    });

    if (!response.ok) {
      const status = response.status;
      const body = await response.text();
      
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "AI usage limit reached. Please add credits." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      
      console.error("AI gateway error:", status, body);
      throw new Error(`AI gateway error [${status}]: ${body}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";

    let jsonStr = content.trim();
    if (jsonStr.startsWith("```")) {
      jsonStr = jsonStr.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
    }

    let parsed;
    try {
      parsed = JSON.parse(jsonStr);
    } catch {
      parsed = { action: "clarify", message: content };
    }

    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("shop-assistant error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
