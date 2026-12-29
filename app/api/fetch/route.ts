import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

import {
  isAllowedSpotifyUrl,
  parseSpotifyTrackHtml,
  mapSpotifyFetchError,
} from "@/lib/spotify-fetch-contract.mjs";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const url = searchParams.get("url");

  if (!url) {
    return NextResponse.json({ error: "URL is required" }, { status: 400 });
  }

  if (!isAllowedSpotifyUrl(url)) {
    return NextResponse.json(
      { error: "Invalid or disallowed URL" },
      { status: 400 }
    );
  }

  try {
    const { data, headers } = await axios.get(url, {
      timeout: 8000,
      maxContentLength: 2 * 1024 * 1024, // 2MB
      maxBodyLength: 2 * 1024 * 1024,
      maxRedirects: 3,
      responseType: "text",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; SpotifyCopyBot/1.0)",
      },
    });

    const contentType = String(headers["content-type"] ?? "");

    if (!contentType.includes("text/html")) {
      return NextResponse.json(
        { error: "Unexpected content type" },
        { status: 400 }
      );
    }

    const songData = parseSpotifyTrackHtml(data);

    if (!songData) {
      return NextResponse.json(
        { error: "Unable to fetch song details" },
        { status: 400 }
      );
    }

    return NextResponse.json(songData);
  } catch (error) {
    const failure = axios.isAxiosError(error)
      ? mapSpotifyFetchError(error)
      : mapSpotifyFetchError(null);

    return NextResponse.json(failure.body, { status: failure.status });
  }
}
