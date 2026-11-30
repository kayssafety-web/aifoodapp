module.exports = async (req, res) => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (req.method === 'GET') {
    return res.status(200).json({ ok: true, configured: Boolean(apiKey) });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method Not Allowed' });
  }

  if (!apiKey) {
    return res.status(500).json({ ok: false, error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY ใน Vercel' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { imageDataUrl, model = 'gemini-3.5-flash-lite' } = body;
    if (!imageDataUrl) {
      return res.status(400).json({ ok: false, error: 'ไม่พบข้อมูลรูปภาพ' });
    }

    const base64Data = imageDataUrl.includes(',') ? imageDataUrl.split(',')[1] : imageDataUrl;
    const mimeMatch = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

    const promptText = `คุณคือนักโภชนาการผู้เชี่ยวชาญด้านอาหารไทยและนานาชาติ กรุณาวิเคราะห์รูปภาพอาหารนี้และตอบกลับเป็น JSON เท่านั้น:
{"dishName":"ชื่อเมนูภาษาไทย","englishName":"English name","totalCalories":500,"servingSize":"1 จาน","confidence":90,"macros":{"protein":25,"carbs":55,"fat":18},"items":[{"name":"ส่วนประกอบ","calories":200}],"healthTip":"คำแนะนำสั้นๆ 1 ประโยคภาษาไทย"}`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }, { inline_data: { mime_type: mimeType, data: base64Data } }] }],
        generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ ok: false, error: `Gemini API Error (${response.status}): ${errText.slice(0, 140)}` });
    }

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    return res.status(200).json({ ok: true, result: JSON.parse(cleaned) });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  }
};
