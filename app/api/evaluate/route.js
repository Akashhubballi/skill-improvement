process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

export async function POST(req) {
  try {
    const { role, qaPairs } = await req.json();

    if (!role || !Array.isArray(qaPairs) || qaPairs.length === 0) {
      return Response.json({ error: "Role and answers are required." }, { status: 400 });
    }

    const qaText = qaPairs
      .map((p, i) => `Q${i + 1}: ${p.question}\nA${i + 1}: ${p.answer || "(no answer given)"}`)
      .join("\n\n");

    const prompt = `You are a STRICT, extremely experienced Senior Technical Skill Coach for the role of ${role}.

Here are the candidate's skill assessment questions and answers:
${qaText}

Evaluate the candidate rigorously and honestly as if this is a real, high-stakes skill assessment. Do not hold back on criticism if their answers are shallow, incorrect, or lack depth. 

IMPORTANT: Return ONLY valid JSON. The output must be exactly parseable by JSON.parse(). Do not add any extra properties, do not add trailing commas, and do not add comments. Return a JSON object with this exact structure:

{
  "score": <integer 1 to 5, calculate a tough, realistic final score out of 5 based on the quality of all answers combined>,
  "strengths": ["Identify 1-2 actual strengths based ONLY on their answers. Be specific."],
  "gaps": ["Identify 2-3 severe or notable knowledge gaps based on what they failed to mention, answered poorly, or got wrong. Be specific and strict."],
  "dailyRoutine": [
    "Specific daily task 1 to master this role",
    "Specific daily task 2 to master this role",
    "Specific daily task 3 to master this role"
  ],
  "youtubeSearches": [
    "Specific search term for YouTube to learn missing skill 1",
    "Specific search term for YouTube to learn missing skill 2"
  ],
  "summary": "One sentence summarizing their overall performance."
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
          { error: "AI is currently busy evaluating. Please wait a moment and try again." },
          { status: 502 }
        );
      }
      // Wait before retrying (exponential backoff: 2s, 4s...)
      await new Promise(resolve => setTimeout(resolve, 2000 * attempt));
    }

    const data = await response.json();
    const rawText = data.choices?.[0]?.message?.content || "";
    
    // Robust parsing
    let parsed;
    try {
      const cleaned = rawText.replace(/```json|```/g, "").trim();
      const firstBrace = cleaned.indexOf("{");
      const lastBrace = cleaned.lastIndexOf("}");
      const jsonSlice = firstBrace !== -1 && lastBrace !== -1 ? cleaned.slice(firstBrace, lastBrace + 1) : cleaned;
      parsed = JSON.parse(jsonSlice);
    } catch (e) {
      console.error("JSON parse failed, attempting regex extraction:", rawText);
      
      // Fallback extraction
      const extractArray = (regex) => {
        const match = rawText.match(regex);
        if (!match) return [];
        try {
          // try to parse just the array portion
          const arrayStr = match[1].replace(/,\s*]/g, ']'); // remove trailing commas
          return JSON.parse(arrayStr);
        } catch {
          return ["Could not parse specific items, but keep studying!"];
        }
      };

      const scoreMatch = rawText.match(/"score"\s*:\s*(\d+)/);
      const summaryMatch = rawText.match(/"summary"\s*:\s*"([^"]+)"/);

      parsed = {
        score: scoreMatch ? parseInt(scoreMatch[1], 10) : 1,
        summary: summaryMatch ? summaryMatch[1] : "The AI provided a response, but it was unreadable. You likely need to provide deeper answers.",
        strengths: extractArray(/"strengths"\s*:\s*(\[[^\]]+\])/),
        gaps: extractArray(/"gaps"\s*:\s*(\[[^\]]+\])/),
        dailyRoutine: extractArray(/"dailyRoutine"\s*:\s*(\[[^\]]+\])/),
        youtubeSearches: extractArray(/"youtubeSearches"\s*:\s*(\[[^\]]+\])/)
      };
    }

    return Response.json(parsed);
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Something went wrong." }, { status: 500 });
  }
}
