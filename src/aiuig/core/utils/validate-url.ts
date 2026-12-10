const BLOCKED_PROTOCOLS = new Set(["javascript:", "data:", "vbscript:", "file:"]);

function isPrivateIpv4(hostname: string): boolean {
  const parts = hostname.split(".").map(Number);
  if (
    parts.length !== 4 ||
    parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)
  ) {
    return false;
  }

  const [first, second] = parts;
  return (
    first === 0 ||
    first === 10 ||
    first === 127 ||
    (first === 169 && second === 254) ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168) ||
    first >= 224
  );
}

function isPrivateMappedIpv4(hostname: string): boolean {
  const dotted = hostname.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (dotted) return isPrivateIpv4(dotted[1]);

  const hexadecimal = hostname.match(/^::ffff:([\da-f]{1,4}):([\da-f]{1,4})$/i);
  if (!hexadecimal) return false;

  const high = Number.parseInt(hexadecimal[1], 16);
  const low = Number.parseInt(hexadecimal[2], 16);
  return isPrivateIpv4(
    `${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`
  );
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url || url.length > 2048) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    if (BLOCKED_PROTOCOLS.has(parsed.protocol)) {
      return false;
    }
    if (parsed.username || parsed.password) return false;

    const hostname = parsed.hostname
      .toLowerCase()
      .replace(/^\[|\]$/g, "")
      .replace(/\.$/, "");
    if (
      hostname === "localhost" ||
      hostname.endsWith(".localhost") ||
      hostname.endsWith(".local") ||
      isPrivateIpv4(hostname)
    ) {
      return false;
    }

    if (
      hostname === "::" ||
      hostname === "::1" ||
      /^f[cd][\da-f]{2}:/i.test(hostname) ||
      /^fe[89ab][\da-f]:/i.test(hostname)
    ) {
      return false;
    }

    if (isPrivateMappedIpv4(hostname)) return false;

    return true;
  } catch {
    return false;
  }
}
