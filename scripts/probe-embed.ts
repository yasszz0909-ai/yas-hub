import { resolveFreshPlaybackMedia } from "../src/lib/animehub/playback-source";

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return "<invalid>";
  }
}

async function inspectRaw(embedUrl: string): Promise<void> {
  try {
    const response = await fetch(embedUrl, {
      headers: {
        "User-Agent": BROWSER_UA,
        Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
        Referer: "https://www.blogger.com/",
      },
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(30_000),
    });
    const html = await response.text();
    console.log(`[raw] status=${response.status} bytes=${html.length}`);
    const mp4m3u8 = [
      ...html.matchAll(/https?:\/\/[^"'\\\s<>]+\.(?:m3u8|mp4)(?:\?[^"'\\\s<>]*)?/gi),
    ].map((m) => hostOf(m[0]));
    console.log(`[raw] media-url hostnames: ${JSON.stringify([...new Set(mp4m3u8)])}`);
    const markers = {
      jwplayer: html.includes("jwplayer"),
      videojs: html.includes("videojs") || html.includes("video-js"),
      sources_array: html.includes('"sources"'),
      file_colon: /file\s*:/.test(html),
      eval_packer: html.includes("eval(function(p,a,c,k,e"),
      iframe_inline: /<iframe/i.test(html),
      captcha: /captcha|cf-challenge|just_expired/i.test(html),
      playerjs: html.includes("playerjs"),
      hls_js: html.includes("hls.js") || html.includes("hls.min.js"),
    };
    console.log(`[raw] markers:`, markers);
    console.log(`[raw] title:`, html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? "-");
  } catch (error) {
    console.log(`[raw] gagal:`, error instanceof Error ? error.message : error);
  }
}

async function main(): Promise<void> {
  const embedUrl = process.argv[2];
  if (!embedUrl) throw new Error("Pemakaian: npx tsx scripts/probe-embed.ts <embedUrl>");
  const url = new URL(embedUrl);
  console.log(`[probe] host=${url.hostname} path=${url.pathname}`);
  await inspectRaw(embedUrl);
  try {
    const media = await resolveFreshPlaybackMedia(embedUrl);
    console.log(
      `[resolver] OK server=${media.server} type=${media.mediaType} mediaHost=${hostOf(media.mediaUrl)}`,
    );
  } catch (error) {
    console.log(
      `[resolver] GAGAL:`,
      error instanceof Error ? error.message : error,
    );
  }
}

main();
