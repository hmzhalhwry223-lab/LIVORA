export default async function handler(req: any, res: any) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }

  try {
    const accessToken = req.body?.accessToken;
    if (typeof accessToken !== "string" || accessToken.length < 10 || accessToken.length > 4096) {
      return res.status(400).json({ error: "A valid Pi access token is required." });
    }

    const piResponse = await fetch("https://api.minepi.com/v2/me", {
      method: "GET",
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!piResponse.ok) {
      return res.status(401).json({ error: "Pi could not verify this account. Please sign in again." });
    }

    const piUser = await piResponse.json();
    if (!piUser || typeof piUser.uid !== "string" || typeof piUser.username !== "string") {
      return res.status(502).json({ error: "Pi returned an unexpected account response." });
    }

    return res.status(200).json({
      user: { uid: piUser.uid, username: piUser.username },
    });
  } catch {
    return res.status(502).json({ error: "Unable to contact Pi verification service." });
  }
}
