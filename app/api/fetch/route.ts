import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

import {
  getSpotifyUrlError,
  parseSpotifyTrackHtml,
  mapSpotifyFetchError,
  isSpotifyShortUrl,
  resolveSpotifyShortLink,
} from "@/lib/spotify-fetch-contract.mjs";

const REQUEST_HEADERS = {
  "User-Agent": "Mozilla/5.0 (compatible; SpotifyCopyBot/1.0)",
};
const MAX_PAGE_BYTES = 2 * 1024 * 1024; // 2MB

// 리다이렉트는 목적지를 확인한 뒤에만 따라가야 하므로 axios에 맡기지 않는다
async function getWithoutRedirect(url: string) {
  const { status, headers, data } = await axios.get(url, {
    timeout: 4000,
    maxContentLength: MAX_PAGE_BYTES,
    maxRedirects: 0,
    responseType: "text",
    validateStatus: (code) => code < 500,
    headers: REQUEST_HEADERS,
  });

  return { status, location: headers.location as string | undefined, body: String(data) };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const url = searchParams.get("url");

  if (!url) {
    return NextResponse.json({ error: "URL is required" }, { status: 400 });
  }

  const urlError = getSpotifyUrlError(url);

  if (urlError) {
    return NextResponse.json({ error: urlError }, { status: 400 });
  }

  try {
    const trackUrl = isSpotifyShortUrl(url)
      ? await resolveSpotifyShortLink(url, getWithoutRedirect)
      : url;

    if (!trackUrl) {
      return NextResponse.json({ error: "Short link unresolved" }, { status: 422 });
    }

    const { data, headers } = await axios.get(trackUrl, {
      timeout: 8000,
      maxContentLength: MAX_PAGE_BYTES,
      maxBodyLength: MAX_PAGE_BYTES,
      maxRedirects: 3,
      responseType: "text",
      headers: REQUEST_HEADERS,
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

    return NextResponse.json({ ...songData, url: trackUrl });
  } catch (error) {
    const failure = axios.isAxiosError(error)
      ? mapSpotifyFetchError(error)
      : mapSpotifyFetchError(null);

    return NextResponse.json(failure.body, { status: failure.status });
  }
}
