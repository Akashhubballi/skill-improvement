process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

export async function POST(req) {
  try {
    const { role } = await req.json();

    if (!role) {
      return Response.json({ error: "Role is required." }, { status: 400 });
    }

    const prompt = `You are a senior technical skill coach for the role of ${role}.

Generate exactly 4 distinct skill assessment questions for a candidate preparing for this specific role. You must provide exactly one question of each type below to ensure a well-rounded evaluation:
1. Theoretical/Conceptual
2. Practical/Coding/Scenario
3. Architecture/System Design
4. Behavioral/Soft Skills

IMPORTANT: Return ONLY valid JSON. The output must be exactly parseable by JSON.parse(). Do not add any extra properties, do not add duplicate questions, and do not add comments. Return a JSON object with this exact structure:

{
  "role": "${role}",
  "questions": [
    "Theoretical: [Insert question here]",
    "Practical: [Insert question here]",
    "Architecture: [Insert question here]",
    "Behavioral: [Insert question here]"
  ]
}`;

    const MAX_RETRIES = 3;
    let response;
    let attempt = 0;
    
    while (attempt < MAX_RETRIES) {
      response = await fetch(
        `https://api.groq.com/openai/v1/chat/completions`,
        {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "Authorization": `Bearer ${process.env.GROQ_API_KEY}`
          },
          body: JSON.stringify({
            model: "llama-3.3-70b-versatile",
            messages: [{ role: "user", content: prompt }],
            response_format: { type: "json_object" },
            temperature: 0.7
          }),
        }
      );

      if (response.ok) break; // Success!
      
      const errText = await response.text();
      console.error(`Groq API error on attempt ${attempt + 1}:`, errText);
      
      attempt++;
      if (attempt >= MAX_RETRIES) {
        return Response.json(
          { error: "AI is currently busy. Please wait a moment and try again." },
          { status: 502 }
        );
      }
      // Wait before retrying (exponential backoff: 2s, 4s...)
      await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
    }

    const data = await response.json();
    const rawText = data.choices?.[0]?.message?.content || "";
    
    let parsed;
    try {
      const cleaned = rawText.replace(/```json|```/g, "").trim();
      const firstBrace = cleaned.indexOf("{");
      const lastBrace = cleaned.lastIndexOf("}");
      const jsonSlice = firstBrace !== -1 && lastBrace !== -1 ? cleaned.slice(firstBrace, lastBrace + 1) : cleaned;
      parsed = JSON.parse(jsonSlice);
    } catch (e) {
      console.error("JSON parse failed, attempting fallback:", rawText);
      // Fallback regex for questions array
      const extractArray = (regex) => {
        const match = rawText.match(regex);
        if (!match) return [];
        try {
          const arrayStr = match[1].replace(/,\s*]/g, ']');
          return JSON.parse(arrayStr);
        } catch {
          return ["Could not parse generated questions due to AI error. Please try again."];
        }
      };

      parsed = {
        role: role,
        questions: extractArray(/"questions"\s*:\s*(\[[^\]]+\])/)
      };
      
      if (!parsed.questions.length) {
         return Response.json({ error: "Model failed completely. Please try again." }, { status: 502 });
      }
    }

    return Response.json(parsed);
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Something went wrong." }, { status: 500 });
  }
}
